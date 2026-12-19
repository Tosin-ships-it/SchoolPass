import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Prisma, PaymentStatus } from '@prisma/client';
import {
  verifyFlutterwaveWebhookSignature,
  generateInternalPaymentReference,
  getFlutterwaveEnvironment,
  callFlutterwaveInitiatePayment,
  callFlutterwaveVerifyTransaction,
  MIN_ONLINE_PAYMENT_AMOUNT_NGN,
} from './flutterwave.ts';
import { initiateOnlinePayment } from './api/initiate.ts';
import { verifyPaymentTransaction, handleVerifyPaymentRequest } from './api/verify.ts';
import { handleFlutterwaveWebhook } from './api/webhook.ts';

const FIXED_DATE = new Date('2026-10-15T10:00:00.000Z');

describe('SchoolPass Phase 4: Flutterwave signature and configuration', () => {
  it('validates matching webhook signatures using timing-safe comparison', () => {
    const secret = 'test_webhook_hash_secret_123';
    assert.equal(verifyFlutterwaveWebhookSignature(secret, secret), true);
  });

  it('rejects invalid or mismatched signatures safely without throwing on length differences', () => {
    const secret = 'secret_length_16';
    assert.equal(verifyFlutterwaveWebhookSignature('secret_length_15', secret), false);
    assert.equal(verifyFlutterwaveWebhookSignature('completely_wrong_secret', secret), false);
    assert.equal(verifyFlutterwaveWebhookSignature('', secret), false);
    assert.equal(verifyFlutterwaveWebhookSignature(null, secret), false);
    assert.equal(verifyFlutterwaveWebhookSignature(undefined, secret), false);
  });

  it('rejects verification when expected webhook secret is unconfigured', () => {
    assert.equal(verifyFlutterwaveWebhookSignature('some_signature', undefined), false);
    assert.equal(verifyFlutterwaveWebhookSignature('some_signature', ''), false);
  });

  it('generates internal payment references adhering to SP-PAY-YYYYMMDD-XXXXXXXX format', () => {
    const ref1 = generateInternalPaymentReference(new Date('2026-11-15T12:00:00.000Z'));
    const ref2 = generateInternalPaymentReference(new Date('2026-11-15T12:00:00.000Z'));

    assert.match(ref1, /^SP-PAY-20261115-[A-F0-9]{8}$/);
    assert.match(ref2, /^SP-PAY-20261115-[A-F0-9]{8}$/);
    assert.notEqual(ref1, ref2, 'Sequential references must have distinct entropy');
  });

  it('detects test and live environments from API key prefixes', () => {
    const origSecret = process.env.FLUTTERWAVE_SECRET_KEY;
    try {
      process.env.FLUTTERWAVE_SECRET_KEY = 'FLWSECK_TEST-123456789';
      assert.equal(getFlutterwaveEnvironment(), 'test');

      process.env.FLUTTERWAVE_SECRET_KEY = 'FLWSECK-987654321';
      assert.equal(getFlutterwaveEnvironment(), 'live');

      delete process.env.FLUTTERWAVE_SECRET_KEY;
      assert.equal(getFlutterwaveEnvironment(), 'unconfigured');
    } finally {
      if (origSecret) {
        process.env.FLUTTERWAVE_SECRET_KEY = origSecret;
      } else {
        delete process.env.FLUTTERWAVE_SECRET_KEY;
      }
    }
  });
});

describe('SchoolPass Phase 4: Flutterwave API client calls', () => {
  it('returns an error when initiating payment without secret key configured', async () => {
    const result = await callFlutterwaveInitiatePayment(
      {
        tx_ref: 'SP-PAY-001',
        amount: '5000.00',
        redirect_url: 'https://example.com/return',
        customer: { email: 'parent@example.com', name: 'Parent User' },
      },
      { secretKey: undefined }
    );

    assert.equal(result.status, 'error');
    assert.match(result.message, /secret key is not configured/i);
  });

  it('successfully calls hosted checkout with valid payload and returns link', async () => {
    const mockFetcher = async (url, options) => {
      assert.equal(url, 'https://api.flutterwave.com/v3/payments');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, 'Bearer FLWSECK_TEST-mock');
      const body = JSON.parse(options.body);
      assert.equal(body.tx_ref, 'SP-PAY-TEST-001');
      assert.equal(body.amount, '15000.00');
      assert.equal(body.currency, 'NGN');

      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'success',
          message: 'Hosted Link',
          data: { link: 'https://checkout.flutterwave.com/v3/hosted/pay/test12345' },
        }),
      };
    };

    const result = await callFlutterwaveInitiatePayment(
      {
        tx_ref: 'SP-PAY-TEST-001',
        amount: '15000.00',
        redirect_url: 'https://example.com/verify',
        customer: { email: 'parent@example.com', name: 'John Doe' },
      },
      {
        secretKey: 'FLWSECK_TEST-mock',
        fetchImpl: mockFetcher,
      }
    );

    assert.equal(result.status, 'success');
    assert.equal(result.data.link, 'https://checkout.flutterwave.com/v3/hosted/pay/test12345');
  });

  it('handles gateway timeouts gracefully during initiate', async () => {
    const mockFetcher = async () => {
      const err = new Error('The operation was aborted');
      err.name = 'TimeoutError';
      throw err;
    };

    const result = await callFlutterwaveInitiatePayment(
      {
        tx_ref: 'SP-PAY-TIMEOUT',
        amount: '10000.00',
        redirect_url: 'https://example.com/verify',
        customer: { email: 'p@test.com', name: 'P' },
      },
      {
        secretKey: 'FLWSECK_TEST-mock',
        fetchImpl: mockFetcher,
      }
    );

    assert.equal(result.status, 'error');
    assert.match(result.message, /timed out/i);
  });

  it('calls active transaction verify and parses response', async () => {
    const mockFetcher = async (url, options) => {
      assert.equal(url, 'https://api.flutterwave.com/v3/transactions/987654/verify');
      assert.equal(options.method, 'GET');
      assert.equal(options.headers.Authorization, 'Bearer FLWSECK_TEST-mock');

      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'success',
          message: 'Tx Fetched',
          data: {
            id: 987654,
            tx_ref: 'SP-PAY-20261115-ABCDEF01',
            flw_ref: 'FLW-MOCK-REF',
            amount: 25000,
            currency: 'NGN',
            status: 'successful',
          },
        }),
      };
    };

    const result = await callFlutterwaveVerifyTransaction(987654, {
      secretKey: 'FLWSECK_TEST-mock',
      fetchImpl: mockFetcher,
    });

    assert.equal(result.status, 'success');
    assert.equal(result.data.amount, 25000);
    assert.equal(result.data.status, 'successful');
    assert.equal(result.data.currency, 'NGN');
  });
});

describe('SchoolPass Phase 4: Online payment initiation & authorization', () => {
  const parentSession = {
    sessionId: 'session_parent_01',
    userId: 'cparent_001',
    role: 'parent',
    isEmailVerified: true,
    user: { id: 'cparent_001', name: 'Fatima Bello', email: 'fatima@example.com' },
  };

  const staffSession = {
    sessionId: 'session_staff_01',
    userId: 'cstaff_001',
    role: 'staff',
    user: { id: 'cstaff_001', name: 'Staff User', email: 'staff@example.com' },
  };

  function createMockPrisma(overrides = {}) {
    return {
      student: {
        findUnique: async ({ where }) => {
          if (where.id === 'cstudent_leaver') {
            return {
              id: 'cstudent_leaver',
              studentNumber: 'SP-2025-0010',
              name: 'Leaver Student',
              leftAt: new Date('2026-07-01'),
            };
          }
          if (where.id === 'cstudent_unauthorized') {
            return {
              id: 'cstudent_unauthorized',
              studentNumber: 'SP-2026-0099',
              name: 'Other Student',
              leftAt: null,
            };
          }
          return {
            id: 'cstudent_active',
            studentNumber: 'SP-2026-0001',
            name: 'Amina Bello',
            leftAt: null,
          };
        },
      },
      payment: {
        findMany: async () => [],
        findFirst: async () => null,
        create: async ({ data }) => ({
          id: 'pay_created_001',
          ...data,
        }),
      },
      ...overrides,
    };
  }

  const mockAuthChecker = async (parentId, studentId) => {
    return parentId === 'cparent_001' && studentId !== 'cstudent_unauthorized';
  };

  const mockBalanceValidator = async (studentId, amount) => {
    const num = Number(amount);
    if (num > 50000) {
      return { valid: false, error: 'Payment amount exceeds current outstanding balance.' };
    }
    return { valid: true };
  };

  it('blocks unauthenticated callers from initiating payments', async () => {
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '10000' },
      { session: null }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'UNAUTHORIZED');
  });

  it('blocks unverified parent accounts from initiating payments', async () => {
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '10000' },
      { session: { ...parentSession, isEmailVerified: false } }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'FORBIDDEN');
  });

  it('blocks staff and admin from initiating parent online checkout', async () => {
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '10000' },
      { session: staffSession }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'UNAUTHORIZED');
  });

  it('blocks parents from initiating payments for non-linked students (RULES_AUTH)', async () => {
    const prisma = createMockPrisma();
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_unauthorized', amount: '10000' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        now: FIXED_DATE,
      }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'FORBIDDEN');
  });

  it('enforces minimum online payment threshold of ₦1,000.00', async () => {
    const prisma = createMockPrisma();
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '950.00' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        now: FIXED_DATE,
      }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'MINIMUM_AMOUNT_REQUIRED');
  });

  it('blocks payment amounts that exceed the student outstanding ledger balance', async () => {
    const prisma = createMockPrisma();
    // Outstanding balance is ₦50,000; attempting ₦60,000
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '60000.00' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        now: FIXED_DATE,
      }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'AMOUNT_EXCEEDS_BALANCE');
  });

  it('blocks payments for students marked as leavers (leftAt !== null)', async () => {
    const prisma = createMockPrisma();
    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_leaver', amount: '5000.00' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        now: FIXED_DATE,
      }
    );
    assert.equal(res.success, false);
    assert.equal(res.code, 'STUDENT_INACTIVE');
  });

  it('creates PENDING record and initiates Flutterwave payment successfully', async () => {
    let createdRecord = null;
    const prisma = createMockPrisma({
      payment: {
        findMany: async () => [],
        findFirst: async () => null,
        create: async ({ data }) => {
          createdRecord = { id: 'pay_new_123', ...data };
          return createdRecord;
        },
      },
    });

    const mockInitiate = async (payload) => {
      assert.equal(payload.amount, '20000.00');
      assert.equal(payload.currency, 'NGN');
      assert.equal(payload.customer.email, 'fatima@example.com');
      return {
        status: 'success',
        message: 'Link generated',
        data: { link: 'https://checkout.flutterwave.com/v3/hosted/pay/mock_link' },
      };
    };

    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '20000.00' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        initiateCaller: mockInitiate,
        now: FIXED_DATE,
      }
    );

    assert.equal(res.success, true);
    assert.equal(res.checkoutUrl, 'https://checkout.flutterwave.com/v3/hosted/pay/mock_link');
    assert.equal(createdRecord.status, PaymentStatus.PENDING);
    assert.equal(createdRecord.amount.toString(), '20000');
    assert.match(createdRecord.internalReference, /^SP-PAY-20261015-/);
  });

  it('re-uses recent PENDING payment for identical amount within 15 minutes (RULES_PAYMENTS Rule 5)', async () => {
    const existingPayment = {
      id: 'pay_existing_pending',
      studentId: 'cstudent_active',
      parentId: 'cparent_001',
      amount: new Prisma.Decimal('15000.00'),
      internalReference: 'SP-PAY-20261015-EXISTING',
      status: PaymentStatus.PENDING,
      createdAt: new Date('2026-10-15T09:50:00.000Z'), // 10 minutes ago
    };

    let createCalled = false;
    const prisma = createMockPrisma({
      payment: {
        findMany: async () => [],
        findFirst: async () => existingPayment,
        create: async () => {
          createCalled = true;
          throw new Error('Should not create new record');
        },
      },
    });

    const mockInitiate = async (payload) => {
      assert.equal(payload.tx_ref, 'SP-PAY-20261015-EXISTING');
      return {
        status: 'success',
        message: 'Reused link',
        data: { link: 'https://checkout.flutterwave.com/reused' },
      };
    };

    const res = await initiateOnlinePayment(
      { studentId: 'cstudent_active', amount: '15000.00' },
      {
        session: parentSession,
        prismaClient: prisma,
        checkAuthorization: mockAuthChecker,
        validateAmount: mockBalanceValidator,
        initiateCaller: mockInitiate,
        now: FIXED_DATE,
      }
    );

    assert.equal(res.success, true);
    assert.equal(createCalled, false, 'Did not create a duplicate Payment record');
    assert.equal(res.internalReference, 'SP-PAY-20261015-EXISTING');
    assert.equal(res.paymentId, 'pay_existing_pending');
  });
});

describe('SchoolPass Phase 4: Server-side active verification & invariants', () => {
  function createVerifyPrisma(paymentRecord) {
    let currentPayment = paymentRecord ? { ...paymentRecord } : null;
    let updateManyCalls = [];

    return {
      prisma: {
        payment: {
          findUnique: async ({ where }) => {
            if (currentPayment && where.internalReference === currentPayment.internalReference) {
              return currentPayment;
            }
            return null;
          },
          updateMany: async ({ where, data }) => {
            updateManyCalls.push({ where, data });
            if (currentPayment && currentPayment.id === where.id && currentPayment.status === where.status) {
              currentPayment.status = data.status;
              if (data.flutterwaveReference) {
                currentPayment.flutterwaveReference = data.flutterwaveReference;
              }
              if (data.verifiedAt) {
                currentPayment.verifiedAt = data.verifiedAt;
              }
              return { count: 1 };
            }
            return { count: 0 };
          },
        },
      },
      getCurrentPayment: () => currentPayment,
      getUpdateManyCalls: () => updateManyCalls,
    };
  }

  it('idempotently returns success when payment is already SUCCESSFUL', async () => {
    const existing = {
      id: 'pay_success_1',
      internalReference: 'SP-PAY-DONE-001',
      amount: new Prisma.Decimal('30000.00'),
      status: PaymentStatus.SUCCESSFUL,
    };

    const { prisma } = createVerifyPrisma(existing);

    const mockVerify = async () => ({
      status: 'success',
      message: 'Verified',
      data: {
        id: 111,
        tx_ref: 'SP-PAY-DONE-001',
        flw_ref: 'FLW-111',
        amount: 30000,
        currency: 'NGN',
        status: 'successful',
      },
    });

    const res = await verifyPaymentTransaction(111, 'SP-PAY-DONE-001', {
      prismaClient: prisma,
      verifyCaller: mockVerify,
    });

    assert.equal(res.success, true);
    assert.equal(res.alreadyProcessed, true);
    assert.equal(res.status, PaymentStatus.SUCCESSFUL);
  });

  it('marks payment FAILED if gateway transaction status is not successful', async () => {
    const pending = {
      id: 'pay_pend_fail',
      internalReference: 'SP-PAY-FAIL-001',
      amount: new Prisma.Decimal('10000.00'),
      status: PaymentStatus.PENDING,
    };

    const { prisma, getCurrentPayment } = createVerifyPrisma(pending);

    const mockVerify = async () => ({
      status: 'success',
      message: 'Fetched',
      data: {
        id: 222,
        tx_ref: 'SP-PAY-FAIL-001',
        flw_ref: 'FLW-222',
        amount: 10000,
        currency: 'NGN',
        status: 'failed', // Failed at card gateway
      },
    });

    const res = await verifyPaymentTransaction(222, 'SP-PAY-FAIL-001', {
      prismaClient: prisma,
      verifyCaller: mockVerify,
    });

    assert.equal(res.success, false);
    assert.equal(res.code, 'TRANSACTION_NOT_SUCCESSFUL');
    assert.equal(getCurrentPayment().status, PaymentStatus.FAILED);
  });

  it('marks payment FAILED on currency mismatch (RULES_PAYMENTS Rule 11)', async () => {
    const pending = {
      id: 'pay_curr_mis',
      internalReference: 'SP-PAY-USD-001',
      amount: new Prisma.Decimal('25000.00'),
      status: PaymentStatus.PENDING,
    };

    const { prisma, getCurrentPayment } = createVerifyPrisma(pending);

    const mockVerify = async () => ({
      status: 'success',
      message: 'Fetched',
      data: {
        id: 333,
        tx_ref: 'SP-PAY-USD-001',
        flw_ref: 'FLW-333',
        amount: 25000,
        currency: 'USD', // Currency mismatch!
        status: 'successful',
      },
    });

    const res = await verifyPaymentTransaction(333, 'SP-PAY-USD-001', {
      prismaClient: prisma,
      verifyCaller: mockVerify,
    });

    assert.equal(res.success, false);
    assert.equal(res.code, 'CURRENCY_MISMATCH');
    assert.equal(getCurrentPayment().status, PaymentStatus.FAILED);
  });

  it('marks payment FAILED on underpayment (amount mismatch)', async () => {
    const pending = {
      id: 'pay_amt_mis',
      internalReference: 'SP-PAY-AMT-001',
      amount: new Prisma.Decimal('40000.00'),
      status: PaymentStatus.PENDING,
    };

    const { prisma, getCurrentPayment } = createVerifyPrisma(pending);

    const mockVerify = async () => ({
      status: 'success',
      message: 'Fetched',
      data: {
        id: 444,
        tx_ref: 'SP-PAY-AMT-001',
        flw_ref: 'FLW-444',
        amount: 20000, // Underpayment: expected 40,000
        currency: 'NGN',
        status: 'successful',
      },
    });

    const res = await verifyPaymentTransaction(444, 'SP-PAY-AMT-001', {
      prismaClient: prisma,
      verifyCaller: mockVerify,
    });

    assert.equal(res.success, false);
    assert.equal(res.code, 'AMOUNT_MISMATCH');
    assert.equal(getCurrentPayment().status, PaymentStatus.FAILED);
  });

  it('atomically transitions PENDING to SUCCESSFUL when all invariants hold', async () => {
    const pending = {
      id: 'pay_valid_001',
      internalReference: 'SP-PAY-OK-001',
      amount: new Prisma.Decimal('35000.00'),
      status: PaymentStatus.PENDING,
    };

    const { prisma, getCurrentPayment } = createVerifyPrisma(pending);

    const mockVerify = async () => ({
      status: 'success',
      message: 'Verified',
      data: {
        id: 555,
        tx_ref: 'SP-PAY-OK-001',
        flw_ref: 'FLW-555',
        amount: 35000,
        currency: 'NGN',
        status: 'successful',
      },
    });

    const res = await verifyPaymentTransaction(555, 'SP-PAY-OK-001', {
      prismaClient: prisma,
      verifyCaller: mockVerify,
      now: FIXED_DATE,
    });

    assert.equal(res.success, true);
    assert.equal(res.status, PaymentStatus.SUCCESSFUL);
    const updated = getCurrentPayment();
    assert.equal(updated.status, PaymentStatus.SUCCESSFUL);
    assert.equal(updated.flutterwaveReference, '555');
    assert.equal(updated.verifiedAt, FIXED_DATE);
  });
});

describe('SchoolPass Phase 4: Webhook handler & security', () => {
  const SECRET = 'secret_webhook_test_hash_2026';

  function createMockRequest(headers, body) {
    const headerMap = new Map(Object.entries(headers));
    return {
      headers: {
        get: (key) => headerMap.get(key.toLowerCase()) || headerMap.get(key) || null,
      },
      json: async () => body,
    };
  }

  it('returns HTTP 401 when verif-hash header does not match secret', async () => {
    const req = createMockRequest(
      { 'verif-hash': 'invalid_signature_hash' },
      { event: 'charge.completed' }
    );

    const res = await handleFlutterwaveWebhook(req, {
      webhookSecret: SECRET,
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.match(body.error, /invalid signature/i);
  });

  it('returns HTTP 401 when verif-hash header is completely missing', async () => {
    const req = createMockRequest({}, { event: 'charge.completed' });

    const res = await handleFlutterwaveWebhook(req, {
      webhookSecret: SECRET,
    });

    assert.equal(res.status, 401);
  });

  it('handles duplicate webhook delivery idempotently with HTTP 200 without double-crediting', async () => {
    const req = createMockRequest(
      { 'verif-hash': SECRET },
      {
        event: 'charge.completed',
        data: {
          id: 777,
          tx_ref: 'SP-PAY-DUPLICATE-001',
          status: 'successful',
        },
      }
    );

    let verifyCallCount = 0;
    const mockVerify = async (txId, txRef) => {
      verifyCallCount++;
      return {
        success: true,
        paymentId: 'pay_dup_001',
        internalReference: txRef,
        alreadyProcessed: true,
      };
    };

    const res = await handleFlutterwaveWebhook(req, {
      webhookSecret: SECRET,
      verifyFn: mockVerify,
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'success');
    assert.equal(body.alreadyProcessed, true);
    assert.equal(verifyCallCount, 1);
  });

  it('processes valid charge.completed webhook and confirms payment', async () => {
    const req = createMockRequest(
      { 'verif-hash': SECRET },
      {
        event: 'charge.completed',
        data: {
          id: 888,
          tx_ref: 'SP-PAY-WEBHOOK-001',
          status: 'successful',
        },
      }
    );

    let passedTxId = null;
    let passedRef = null;

    const mockVerify = async (txId, txRef) => {
      passedTxId = txId;
      passedRef = txRef;
      return {
        success: true,
        paymentId: 'pay_web_001',
        internalReference: txRef,
        alreadyProcessed: false,
      };
    };

    const res = await handleFlutterwaveWebhook(req, {
      webhookSecret: SECRET,
      verifyFn: mockVerify,
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'success');
    assert.equal(body.alreadyProcessed, false);
    assert.equal(passedTxId, 888);
    assert.equal(passedRef, 'SP-PAY-WEBHOOK-001');
  });
});

describe('SchoolPass P0-2: Payment Verification Hardening', () => {
  const parentA = {
    sessionId: 'sess_parent_a',
    userId: 'cparent_a',
    role: 'parent',
    isEmailVerified: true,
    user: { id: 'cparent_a', name: 'Parent A', email: 'a@example.com' },
  };

  const parentB = {
    sessionId: 'sess_parent_b',
    userId: 'cparent_b',
    role: 'parent',
    isEmailVerified: true,
    user: { id: 'cparent_b', name: 'Parent B', email: 'b@example.com' },
  };

  const adminSession = {
    sessionId: 'sess_admin_1',
    userId: 'cadmin_1',
    role: 'admin',
    isEmailVerified: true,
    user: { id: 'cadmin_1', name: 'Admin', email: 'admin@school.ng' },
  };

  const teachingStaffSession = {
    sessionId: 'sess_staff_1',
    userId: 'cstaff_1',
    role: 'staff',
    isEmailVerified: true,
    user: { id: 'cstaff_1', name: 'Teacher', email: 'teacher@school.ng' },
  };

  function makeVerifyRequest(body) {
    return new Request('http://localhost/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  function makeVerifyPrisma(paymentRecord, onUpdate) {
    return {
      payment: {
        findUnique: async ({ where }) =>
          where?.internalReference === paymentRecord?.internalReference ? paymentRecord : null,
        updateMany: async (args) => {
          if (onUpdate) onUpdate(args);
          if (args.where.status === paymentRecord.status) {
            paymentRecord.status = args.data.status;
            return { count: 1 };
          }
          return { count: 0 };
        },
      },
      schoolSetting: {
        findUnique: async () => null,
      },
    };
  }

  it('rejects unauthenticated callers on POST /api/payments/verify with 401', async () => {
    const res = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: '12345', tx_ref: 'SP-PAY-1' }),
      { session: null }
    );
    assert.equal(res.status, 401);
  });

  it('rejects general teaching staff (non-front-desk) with 403', async () => {
    const res = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: '12345', tx_ref: 'SP-PAY-1' }),
      {
        session: teachingStaffSession,
        checkFrontDeskFn: async () => ({ authorized: false }),
      }
    );
    assert.equal(res.status, 403);
  });

  it('rejects non-numeric transactionId (e.g. txRef passed as transactionId) via Zod with 400', async () => {
    const res = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: 'SP-PAY-20261015-ABCD1234', tx_ref: 'SP-PAY-20261015-ABCD1234' }),
      { session: parentA }
    );
    assert.equal(res.status, 400);
  });

  it('blocks a parent from verifying another parent payment (403) before calling Flutterwave', async () => {
    let gatewayCalled = false;
    const payment = {
      id: 'pay_owned_by_a',
      amount: new Prisma.Decimal('25000.00'),
      internalReference: 'SP-PAY-OWN-A',
      status: PaymentStatus.PENDING,
      studentId: 'student_1',
      parentId: 'cparent_a',
    };

    const res = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: '999001', tx_ref: 'SP-PAY-OWN-A' }),
      {
        session: parentB,
        prismaClient: makeVerifyPrisma(payment),
        checkParentAuthFn: async () => true,
        verifyCaller: async () => {
          gatewayCalled = true;
          return { status: 'error', message: 'should not be called' };
        },
      }
    );

    assert.equal(res.status, 403);
    assert.equal(gatewayCalled, false);
  });

  it('allows owning parent with active link and admin to verify successfully', async () => {
    const payment = {
      id: 'pay_own_ok',
      amount: new Prisma.Decimal('25000.00'),
      internalReference: 'SP-PAY-OWN-OK',
      status: PaymentStatus.PENDING,
      studentId: 'student_1',
      parentId: 'cparent_a',
    };

    const resParent = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: '999002', tx_ref: 'SP-PAY-OWN-OK' }),
      {
        session: parentA,
        prismaClient: makeVerifyPrisma(payment),
        checkParentAuthFn: async () => true,
        verifyCaller: async () => ({
          status: 'success',
          data: {
            id: 999002,
            tx_ref: 'SP-PAY-OWN-OK',
            amount: 25000,
            currency: 'NGN',
            status: 'successful',
          },
        }),
      }
    );
    assert.equal(resParent.status, 200);
    assert.equal(payment.status, PaymentStatus.SUCCESSFUL);

    const resAdmin = await handleVerifyPaymentRequest(
      makeVerifyRequest({ transactionId: '999002', tx_ref: 'SP-PAY-OWN-OK' }),
      {
        session: adminSession,
        prismaClient: makeVerifyPrisma(payment),
        verifyCaller: async () => ({
          status: 'success',
          data: {
            id: 999002,
            tx_ref: 'SP-PAY-OWN-OK',
            amount: 25000,
            currency: 'NGN',
            status: 'successful',
          },
        }),
      }
    );
    assert.equal(resAdmin.status, 200);
    const adminBody = await resAdmin.json();
    assert.equal(adminBody.alreadyProcessed, true);
  });

  it('keeps payment PENDING when gateway returns pending so a later webhook can complete it', async () => {
    const payment = {
      id: 'pay_pend_01',
      amount: new Prisma.Decimal('25000.00'),
      internalReference: 'SP-PAY-PEND-01',
      status: PaymentStatus.PENDING,
      studentId: 'student_1',
      parentId: 'cparent_a',
    };

    const prisma = makeVerifyPrisma(payment);
    const pendingRes = await verifyPaymentTransaction(999003, 'SP-PAY-PEND-01', {
      prismaClient: prisma,
      verifyCaller: async () => ({
        status: 'success',
        data: {
          id: 999003,
          tx_ref: 'SP-PAY-PEND-01',
          amount: 25000,
          currency: 'NGN',
          status: 'pending',
        },
      }),
    });

    assert.equal(pendingRes.success, false);
    assert.equal(pendingRes.code, 'TRANSACTION_PENDING');
    assert.equal(pendingRes.status, PaymentStatus.PENDING);
    assert.equal(payment.status, PaymentStatus.PENDING);

    const webhookRes = await verifyPaymentTransaction(999003, 'SP-PAY-PEND-01', {
      prismaClient: prisma,
      verifyCaller: async () => ({
        status: 'success',
        data: {
          id: 999003,
          tx_ref: 'SP-PAY-PEND-01',
          amount: 25000,
          currency: 'NGN',
          status: 'successful',
        },
      }),
    });

    assert.equal(webhookRes.success, true);
    assert.equal(payment.status, PaymentStatus.SUCCESSFUL);
  });

  it('rejects non-finite amounts and overpayments when allowOverpayment is disabled', async () => {
    const paymentNaN = {
      id: 'pay_nan_01',
      amount: new Prisma.Decimal('25000.00'),
      internalReference: 'SP-PAY-NAN-01',
      status: PaymentStatus.PENDING,
      studentId: 'student_1',
      parentId: 'cparent_a',
    };

    const nanRes = await verifyPaymentTransaction(999004, 'SP-PAY-NAN-01', {
      prismaClient: makeVerifyPrisma(paymentNaN),
      verifyCaller: async () => ({
        status: 'success',
        data: {
          id: 999004,
          tx_ref: 'SP-PAY-NAN-01',
          amount: Number.NaN,
          currency: 'NGN',
          status: 'successful',
        },
      }),
    });
    assert.equal(nanRes.success, false);
    assert.equal(nanRes.code, 'AMOUNT_MISMATCH');
    assert.equal(paymentNaN.status, PaymentStatus.FAILED);

    const paymentOver = {
      id: 'pay_over_01',
      amount: new Prisma.Decimal('25000.00'),
      internalReference: 'SP-PAY-OVER-01',
      status: PaymentStatus.PENDING,
      studentId: 'student_1',
      parentId: 'cparent_a',
    };

    const overRes = await verifyPaymentTransaction(999005, 'SP-PAY-OVER-01', {
      prismaClient: makeVerifyPrisma(paymentOver),
      allowOverpayment: false,
      verifyCaller: async () => ({
        status: 'success',
        data: {
          id: 999005,
          tx_ref: 'SP-PAY-OVER-01',
          amount: 30000,
          currency: 'NGN',
          status: 'successful',
        },
      }),
    });
    assert.equal(overRes.success, false);
    assert.equal(overRes.code, 'AMOUNT_MISMATCH');
    assert.equal(paymentOver.status, PaymentStatus.FAILED);
  });

  it('blocks FLWSECK_TEST- secret keys when NODE_ENV is production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    let fetchCalled = false;
    try {
      process.env.NODE_ENV = 'production';

      const initRes = await callFlutterwaveInitiatePayment(
        {
          tx_ref: 'SP-PAY-TESTKEY-01',
          amount: '15000.00',
          redirect_url: 'https://schoolpass.ng/pay/verify',
          customer: { email: 'parent@example.com', name: 'Parent' },
        },
        {
          secretKey: 'FLWSECK_TEST-abc123',
          fetchImpl: async () => {
            fetchCalled = true;
            throw new Error('fetch should not be called');
          },
        }
      );
      assert.equal(initRes.status, 'error');
      assert.match(initRes.message, /test secret keys cannot be used in production/i);

      const verifyRes = await callFlutterwaveVerifyTransaction(12345, {
        secretKey: 'FLWSECK_TEST-abc123',
        fetchImpl: async () => {
          fetchCalled = true;
          throw new Error('fetch should not be called');
        },
      });
      assert.equal(verifyRes.status, 'error');
      assert.match(verifyRes.message, /test secret keys cannot be used in production/i);
      assert.equal(fetchCalled, false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('requires NEXT_PUBLIC_APP_URL in production and rejects off-origin redirectUrl', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;

    const mockPrisma = {
      student: {
        findUnique: async () => ({
          id: 'student_1',
          name: 'Student One',
          studentNumber: 'SP-2026-0001',
          leftAt: null,
        }),
      },
      payment: {
        findFirst: async () => null,
        create: async ({ data }) => ({ id: 'pay_created', ...data }),
      },
    };

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.NEXT_PUBLIC_APP_URL;

      const missingUrlRes = await initiateOnlinePayment(
        { studentId: 'student_1', amount: '15000' },
        {
          session: parentA,
          prismaClient: mockPrisma,
          checkAuthorization: async () => true,
          validateAmount: async () => ({ valid: true }),
        }
      );
      assert.equal(missingUrlRes.success, false);
      assert.equal(missingUrlRes.code, 'CONFIGURATION_ERROR');

      process.env.NEXT_PUBLIC_APP_URL = 'https://portal.schoolpass.ng';
      const offOriginRes = await initiateOnlinePayment(
        {
          studentId: 'student_1',
          amount: '15000',
          redirectUrl: 'https://evil.example/phish',
        },
        {
          session: parentA,
          prismaClient: mockPrisma,
          checkAuthorization: async () => true,
          validateAmount: async () => ({ valid: true }),
        }
      );
      assert.equal(offOriginRes.success, false);
      assert.equal(offOriginRes.code, 'INVALID_REDIRECT_URL');

      let capturedRedirect = '';
      const validOriginRes = await initiateOnlinePayment(
        {
          studentId: 'student_1',
          amount: '15000',
          redirectUrl: 'https://portal.schoolpass.ng/pay/verify?custom=1',
        },
        {
          session: parentA,
          prismaClient: mockPrisma,
          checkAuthorization: async () => true,
          validateAmount: async () => ({ valid: true }),
          initiateCaller: async (payload) => {
            capturedRedirect = payload.redirect_url;
            return { status: 'success', data: { link: 'https://checkout.flutterwave.com/pay/xyz' } };
          },
        }
      );
      assert.equal(validOriginRes.success, true);
      assert.equal(capturedRedirect, 'https://portal.schoolpass.ng/pay/verify?custom=1');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
      else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
    }
  });
});
