import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  assertFrontDeskAccess,
  getConfiguredClasses,
  getConfiguredSessions,
  getSession,
} from '@/lib/auth';
import {
  listFeeTemplates,
  type FeeAssignmentStudentPreview,
  type FeeTemplate,
} from '@/lib/payments/templates';
import {
  loadFeeDirectory,
  loadFrontDeskFeeDirectory,
  type FeeDirectoryBalanceResult,
  type FeeDirectoryResult,
} from '@/lib/payments/offline';
import { StaffNav } from '../dashboard/StaffNav';
import { prisma } from '@/lib/db';
import { PaymentsManager } from './PaymentsManager';
import type { RefundPaymentItem } from './RefundsManager';

export const metadata: Metadata = {
  title: 'Fee Management | SchoolPass Admin',
};

export default async function PaymentsPage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/payments');
  }

  const frontDeskAccess = await assertFrontDeskAccess();

  if (!frontDeskAccess.authorized) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: 'var(--color-roles-background)',
          color: 'var(--color-roles-on-background)',
          padding: '24px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '560px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            Fee access restricted
          </h1>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            Fee management is restricted to Admin accounts. Front-desk staff may view read-only
            student balances when authorised. General staff cannot access financial records.
          </p>
          <Link
            href="/dashboard"
            style={{
              color: 'var(--color-roles-primary)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            &larr; Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isAdmin = session.role === 'admin';

  let adminDirectory: FeeDirectoryResult = { students: [] };
  let frontDeskDirectory: FeeDirectoryBalanceResult = { students: [] };
  let directoryError: string | undefined;

  try {
    if (isAdmin) {
      adminDirectory = await loadFeeDirectory();
      directoryError = adminDirectory.error;
    } else {
      frontDeskDirectory = await loadFrontDeskFeeDirectory();
      directoryError = frontDeskDirectory.error;
    }
  } catch {
    directoryError =
      'The student fee directory could not be loaded. Refresh the page or contact technical support.';
  }

  const directoryStudents = isAdmin
    ? adminDirectory.students
    : frontDeskDirectory.students;

  let templates: FeeTemplate[] = [];
  let classes: string[] = [];
  let sessions: string[] = [];
  let onlinePayments: RefundPaymentItem[] = [];
  let storageError: string | undefined;
  let dataError: string | undefined;

  if (isAdmin) {
    try {
      templates = await listFeeTemplates();
    } catch {
      storageError =
        'Fee template configuration could not be loaded. Contact technical support before making changes.';
    }

    try {
      const [cfgClasses, cfgSessions, paymentRows] = await Promise.all([
        getConfiguredClasses(),
        getConfiguredSessions(),
        prisma.payment
          .findMany({
            where: { status: { in: ['SUCCESSFUL', 'REFUNDED'] } },
            orderBy: { createdAt: 'desc' },
            take: 100,
            include: {
              student: { select: { name: true, studentNumber: true } },
              refunds: { orderBy: { createdAt: 'desc' } },
            },
          })
          .catch(() => []),
      ]);
      classes = cfgClasses;
      sessions = cfgSessions;
      onlinePayments = paymentRows.map((p) => ({
        id: p.id,
        internalReference: p.internalReference,
        flutterwaveReference: p.flutterwaveReference,
        studentName: p.student.name,
        studentNumber: p.student.studentNumber,
        amount: p.amount.toString(),
        status: p.status,
        createdAt: p.createdAt.toISOString(),
        refunds: p.refunds.map((r) => ({
          id: r.id,
          amount: r.amount.toString(),
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
      }));
    } catch {
      dataError =
        'Class or session data could not be loaded. Refresh the page before assigning fees.';
    }
  } else {
    classes = await getConfiguredClasses().catch(() => []);
  }

  const assignmentStudents = adminDirectory.students.map(
    ({ id, studentNumber, name, className }): FeeAssignmentStudentPreview => ({
      id,
      studentNumber,
      name,
      className,
    })
  );

  return (
    <div
      className="sp-pay-page"
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <style>{`
        .sp-pay-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-pay-page {
            padding: 16px 14px !important;
          }
          .sp-pay-page-inner {
            gap: 16px !important;
          }
          .sp-pay-d-only {
            display: none !important;
          }
          .sp-pay-m-only {
            display: inline !important;
          }
          .sp-pay-title {
            font-size: 21px !important;
            margin-bottom: 4px !important;
          }
          .sp-pay-subtitle {
            font-size: 13px !important;
            line-height: 1.4 !important;
          }
        }
      `}</style>
      <div
        className="sp-pay-page-inner"
        style={{
          width: '100%',
          maxWidth: '1040px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText={isAdmin ? 'Administrator' : 'Front Desk'}
          isAdmin={isAdmin}
          isFrontDesk={!isAdmin}
        />

        <div>
          <h1
            className="sp-pay-title"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 6px 0',
            }}
          >
            {isAdmin ? 'Fee Management' : 'Student Fee Directory'}
          </h1>
          <p
            className="sp-pay-subtitle"
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
              maxWidth: '820px',
              lineHeight: 1.6,
            }}
          >
            {isAdmin ? (
              <>
                <span className="sp-pay-d-only">
                  Record confirmed offline payments, signed fee adjustments, reusable fee templates, and class or individual charges. Every entry posts separately and preserves the existing fee history.
                </span>
                <span className="sp-pay-m-only">
                  Record offline payments, adjustments, templates, and charges.
                </span>
              </>
            ) : (
              <>
                <span className="sp-pay-d-only">
                  Read-only student balance lookup for front-desk operations. Payments and fee adjustments must be recorded by an Admin.
                </span>
                <span className="sp-pay-m-only">
                  Read-only student balance lookup for front-desk operations.
                </span>
              </>
            )}
          </p>
        </div>

        <PaymentsManager
          mode={isAdmin ? 'admin' : 'frontdesk'}
          initialStudents={directoryStudents}
          directoryError={directoryError}
          initialTemplates={templates}
          initialOnlinePayments={onlinePayments}
          assignmentStudents={assignmentStudents}
          classes={classes}
          sessions={sessions}
          storageError={storageError}
          dataError={dataError}
        />
      </div>
    </div>
  );
}
