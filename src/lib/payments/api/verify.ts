import 'server-only';
import { Prisma, PaymentStatus } from '@prisma/client';
import { z } from 'zod';
import {
  assertFrontDeskAccess,
  checkParentStudentAuthorization,
  getSession,
  type AuthSession,
} from '@/lib/auth';
import { validateJsonBody } from '@/lib/auth/validation';
import { logEvent } from '@/lib/logging';
import {
  callFlutterwaveVerifyTransaction,
  type FlutterwaveVerifyApiResponse,
} from '../flutterwave';

export const verifyPaymentBodySchema = z.object({
  transactionId: z.union([
    z.number().int().positive(),
    z
      .string()
      .trim()
      .regex(/^\d+$/, 'Transaction ID must be a numeric Flutterwave transaction ID.'),
  ]),
  tx_ref: z.string().trim().min(1).max(128).optional(),
});

export interface VerifyPaymentOptions {
  prismaClient?: import('@prisma/client').PrismaClient;
  verifyCaller?: typeof callFlutterwaveVerifyTransaction;
  now?: Date;
  allowOverpayment?: boolean;
  authorizePayment?: (payment: {
    id: string;
    parentId: string;
    studentId: string;
  }) => Promise<boolean>;
}

export interface VerifyPaymentResult {
  success: boolean;
  paymentId?: string;
  internalReference?: string;
  alreadyProcessed?: boolean;
  status?: PaymentStatus;
  error?: string;
  code?: string;
}

/**
 * Actively verifies a Flutterwave transaction and conditionally transitions
 * payment status from PENDING to SUCCESSFUL or FAILED.
 * Enforces RULES_PAYMENTS Rules 3, 6, 9, and 11.
 */
export async function verifyPaymentTransaction(
  transactionId: string | number,
  expectedReference?: string,
  options?: VerifyPaymentOptions
): Promise<VerifyPaymentResult> {
  const cleanTransactionId = String(transactionId).trim();
  if (!cleanTransactionId) {
    return {
      success: false,
      error: 'Transaction ID is required for verification.',
      code: 'INVALID_TRANSACTION_ID',
    };
  }

  const prisma = options?.prismaClient ?? (await import('@/lib/db')).prisma;

  // 1. Call Flutterwave active verify endpoint (RULES_PAYMENTS Rule 6)
  const verifyCaller = options?.verifyCaller ?? callFlutterwaveVerifyTransaction;
  const fwRes: FlutterwaveVerifyApiResponse = await verifyCaller(cleanTransactionId);

  if (fwRes.status !== 'success' || !fwRes.data) {
    return {
      success: false,
      error: fwRes.message || 'Failed to verify transaction with Flutterwave.',
      code: 'GATEWAY_VERIFICATION_FAILED',
    };
  }

  const txData = fwRes.data;
  const internalReference = expectedReference || txData.tx_ref;

  if (!internalReference) {
    return {
      success: false,
      error: 'Transaction reference is missing from gateway verification response.',
      code: 'MISSING_TX_REF',
    };
  }

  // 2. Fetch the existing Payment record
  const payment = await prisma.payment.findUnique({
    where: { internalReference },
    select: {
      id: true,
      amount: true,
      internalReference: true,
      status: true,
      studentId: true,
      parentId: true,
    },
  });

  if (!payment) {
    logEvent({
      level: 'warn',
      event: 'payment_verify_unknown_reference',
      actorType: 'system',
      outcome: 'failure',
      details: {
        internalReference,
      },
    });
    return {
      success: false,
      error: 'Payment record not found for this reference.',
      code: 'PAYMENT_NOT_FOUND',
    };
  }

  if (options?.authorizePayment) {
    const authorized = await options.authorizePayment({
      id: payment.id,
      parentId: payment.parentId,
      studentId: payment.studentId,
    });
    if (!authorized) {
      return {
        success: false,
        error: 'Access denied: You are not authorized to verify this payment.',
        code: 'FORBIDDEN',
      };
    }
  }

  // 3. Idempotency gate: If already SUCCESSFUL, return immediately (RULES_PAYMENTS Rule 8)
  if (payment.status === PaymentStatus.SUCCESSFUL) {
    return {
      success: true,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: payment.status,
      alreadyProcessed: true,
    };
  }

  // 4. Closed state machine check: terminal states cannot transition (RULES_PAYMENTS Rule 3)
  if (payment.status === PaymentStatus.FAILED || payment.status === PaymentStatus.REFUNDED) {
    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: payment.status,
      error: `Payment is already marked as ${payment.status}.`,
      code: 'PAYMENT_TERMINAL_STATE',
    };
  }

  // 5. Invariant Checks (RULES_PAYMENTS Rule 11)

  // Invariant A: Gateway transaction status
  const gatewayStatus = String(txData.status || '').trim().toLowerCase();
  if (gatewayStatus === 'pending') {
    logEvent({
      level: 'info',
      event: 'payment_verification_pending',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'pending',
      details: {
        internalReference: payment.internalReference,
        gatewayStatus,
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.PENDING,
      error: 'Payment is still pending confirmation from the gateway.',
      code: 'TRANSACTION_PENDING',
    };
  }

  if (gatewayStatus !== 'successful') {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'warn',
      event: 'payment_verification_gateway_failed',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
        gatewayStatus: txData.status,
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: `Payment status from gateway was '${txData.status}'.`,
      code: 'TRANSACTION_NOT_SUCCESSFUL',
    };
  }

  // Invariant B: Currency check (RULES_PAYMENTS Rule 1: NGN only)
  if (txData.currency !== 'NGN') {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'error',
      event: 'payment_currency_mismatch',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
        gatewayCurrency: txData.currency,
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: 'Currency mismatch: only NGN transactions are accepted.',
      code: 'CURRENCY_MISMATCH',
    };
  }

  // Invariant C: Amount check (finite positive number; no underpayment; overpayment gated by Admin setting)
  const rawAmount = txData.amount as unknown;
  const numericAmount =
    typeof rawAmount === 'number'
      ? rawAmount
      : typeof rawAmount === 'string' && rawAmount.trim().length > 0
        ? Number(rawAmount)
        : Number.NaN;

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'error',
      event: 'payment_amount_mismatch',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
        reason: 'invalid_amount',
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: 'Invalid payment amount returned by gateway.',
      code: 'AMOUNT_MISMATCH',
    };
  }

  const paidDecimal = new Prisma.Decimal(numericAmount);
  if (paidDecimal.lessThan(payment.amount)) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'error',
      event: 'payment_amount_mismatch',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
        reason: 'underpayment',
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: 'Payment amount mismatch: paid amount is less than expected amount.',
      code: 'AMOUNT_MISMATCH',
    };
  }

  let allowOverpayment = options?.allowOverpayment;
  if (allowOverpayment === undefined) {
    try {
      const settingRow = await prisma.schoolSetting?.findUnique?.({
        where: { key: 'operational_settings' },
      });
      if (settingRow?.value) {
        const parsed = JSON.parse(settingRow.value) as { allowOverpayment?: unknown };
        allowOverpayment = parsed.allowOverpayment === true;
      } else {
        allowOverpayment = false;
      }
    } catch {
      allowOverpayment = false;
    }
  }

  if (!allowOverpayment && paidDecimal.greaterThan(payment.amount)) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'error',
      event: 'payment_amount_mismatch',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
        reason: 'overpayment',
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: 'Payment amount mismatch: paid amount exceeds expected amount.',
      code: 'AMOUNT_MISMATCH',
    };
  }

  // Invariant D: tx_ref matching
  if (txData.tx_ref !== payment.internalReference) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });

    logEvent({
      level: 'error',
      event: 'payment_reference_mismatch',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'failure',
      details: {
        internalReference: payment.internalReference,
      },
    });

    return {
      success: false,
      paymentId: payment.id,
      internalReference: payment.internalReference,
      status: PaymentStatus.FAILED,
      error: 'Payment reference mismatch between gateway and internal record.',
      code: 'REFERENCE_MISMATCH',
    };
  }

  // 6. Atomic conditional update (Pending -> Successful)
  const verifiedAt = options?.now ?? new Date();
  const updateResult = await prisma.payment.updateMany({
    where: {
      id: payment.id,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.SUCCESSFUL,
      flutterwaveReference: String(txData.id),
      verifiedAt,
    },
  });

  // If update count is 0, another concurrent process already finalized it
  if (updateResult.count > 0) {
    logEvent({
      level: 'info',
      event: 'payment_verified_successful',
      actorType: 'system',
      entityType: 'payment',
      entityId: payment.id,
      outcome: 'success',
      details: {
        internalReference: payment.internalReference,
        flutterwaveId: String(txData.id),
      },
    });
  }

  return {
    success: true,
    paymentId: payment.id,
    internalReference: payment.internalReference,
    status: PaymentStatus.SUCCESSFUL,
    alreadyProcessed: updateResult.count === 0,
  };
}

export interface HandleVerifyPaymentRequestOptions extends VerifyPaymentOptions {
  session?: AuthSession | null;
  checkParentAuthFn?: typeof checkParentStudentAuthorization;
  checkFrontDeskFn?: typeof assertFrontDeskAccess;
}

/**
 * Authenticated HTTP handler for POST /api/payments/verify.
 * Enforces session, role, payment ownership, and Zod body validation.
 */
export async function handleVerifyPaymentRequest(
  request: Request,
  options?: HandleVerifyPaymentRequestOptions
): Promise<Response> {
  const session = options?.session !== undefined ? options.session : await getSession();
  if (!session) {
    return Response.json(
      { success: false, error: 'Authentication required.', code: 'UNAUTHORIZED' },
      { status: 401 }
    );
  }

  let isAuthorizedStaff = false;
  if (session.role === 'admin') {
    isAuthorizedStaff = true;
  } else if (session.role === 'staff') {
    const frontDesk = options?.checkFrontDeskFn
      ? await options.checkFrontDeskFn()
      : await assertFrontDeskAccess();
    isAuthorizedStaff = frontDesk.authorized;
  }

  if (session.role !== 'parent' && !isAuthorizedStaff) {
    logEvent({
      level: 'warn',
      event: 'payment_verify_unauthorized_role',
      actorType: session.role === 'staff' ? 'staff' : 'anonymous',
      actorId: session.userId,
      outcome: 'failure',
    });
    return Response.json(
      { success: false, error: 'Access denied.', code: 'FORBIDDEN' },
      { status: 403 }
    );
  }

  const validation = await validateJsonBody(request, verifyPaymentBodySchema);
  if (!validation.success) {
    return validation.response;
  }

  const { transactionId, tx_ref } = validation.data;
  const prisma = options?.prismaClient ?? (await import('@/lib/db')).prisma;
  const checkParentAuth = options?.checkParentAuthFn ?? checkParentStudentAuthorization;

  const authorizePayment = async (payment: {
    id: string;
    parentId: string;
    studentId: string;
  }): Promise<boolean> => {
    if (isAuthorizedStaff) {
      return true;
    }

    if (payment.parentId !== session.userId) {
      logEvent({
        level: 'warn',
        event: 'payment_verify_ownership_denied',
        actorType: 'parent',
        actorId: session.userId,
        entityType: 'payment',
        entityId: payment.id,
        outcome: 'failure',
      });
      return false;
    }

    const hasActiveLink = await checkParentAuth(session.userId, payment.studentId);
    if (!hasActiveLink) {
      logEvent({
        level: 'warn',
        event: 'payment_verify_student_link_denied',
        actorType: 'parent',
        actorId: session.userId,
        entityType: 'payment',
        entityId: payment.id,
        outcome: 'failure',
      });
      return false;
    }

    return true;
  };

  if (tx_ref) {
    const preflightPayment = await prisma.payment.findUnique({
      where: { internalReference: tx_ref },
      select: { id: true, parentId: true, studentId: true },
    });
    if (preflightPayment) {
      const allowed = await authorizePayment(preflightPayment);
      if (!allowed) {
        return Response.json(
          {
            success: false,
            error: 'Access denied: You are not authorized to verify this payment.',
            code: 'FORBIDDEN',
          },
          { status: 403 }
        );
      }
    }
  }

  const result = await verifyPaymentTransaction(transactionId, tx_ref, {
    ...options,
    prismaClient: prisma,
    authorizePayment,
  });

  const status = result.success ? 200 : result.code === 'FORBIDDEN' ? 403 : 400;
  return Response.json(result, { status });
}

