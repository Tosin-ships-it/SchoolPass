import { getSession, type AuthSession } from '@/lib/auth';
import { getParentStudentLinks, getParentRequests, determineDashboardLinkState } from '@/lib/auth';
import { computeStudentBalance } from '@/lib/payments/ledger';
import { prisma as defaultPrisma } from '@/lib/db';

export interface ChildDashboardOverview {
  studentId: string;
  studentName: string;
  studentNumber: string;
  className: string;
  enrollmentStatus: 'Active';
  attendance: {
    hasRecords: boolean;
    totalDays: number;
    presentDays: number;
    percentage: number | null;
    text: string;
    periodLabel?: string;
  };
  feeBalance: {
    isConfigured: boolean;
    hasCharges: boolean;
    totalOutstanding: string;
    formattedAmount: string;
    isCleared: boolean;
    text: string;
    note: string | null;
    termName?: string | null;
    settlementStatus?: 'FULL_SETTLED' | 'NO_FEES_ASSIGNED' | 'OUTSTANDING' | 'PENDING_CONFIG';
  };
}

export interface RecentActivityItem {
  id: string;
  type: 'PAYMENT' | 'ARRIVAL';
  title: string;
  description: string;
  date: string;
  amount?: string;
  status?: string;
  statusLabel?: string;
  reference?: string;
  method?: string;
  methodLabel?: string;
  checkinTime?: string;
  studentName?: string;
}

export interface ParentDashboardData {
  success: boolean;
  linkState: ReturnType<typeof determineDashboardLinkState>;
  children: ChildDashboardOverview[];
  pendingRequests: Array<{
    id: string;
    studentName: string;
    studentNumber: string;
    studentClass: string;
    status: string;
    createdAt: string;
  }>;
  recentActivity: RecentActivityItem[];
  isEmailVerified?: boolean;
  error?: string;
}

export interface DashboardRouteOptions {
  session?: AuthSession | null;
  prismaClient?: typeof defaultPrisma;
  getLinksFn?: typeof getParentStudentLinks;
  getRequestsFn?: typeof getParentRequests;
  computeBalanceFn?: typeof computeStudentBalance;
}

export async function handleGetParentDashboard(
  options?: DashboardRouteOptions
): Promise<Response> {
  try {
    const session = options?.session !== undefined ? options.session : await getSession();

    if (!session || session.role !== 'parent') {
      return Response.json(
        {
          success: false,
          error: 'Authentication required. Parent access only.',
          code: 'UNAUTHORIZED',
        },
        { status: 401 }
      );
    }

    const prisma = options?.prismaClient ?? defaultPrisma;
    const getLinks = options?.getLinksFn ?? getParentStudentLinks;
    const getRequests = options?.getRequestsFn ?? getParentRequests;
    const computeBalance = options?.computeBalanceFn ?? computeStudentBalance;

    const [activeLinks, initialRequests] = await Promise.all([
      getLinks(session.userId),
      getRequests(session.userId),
    ]);
    let requests = initialRequests;

    // Resiliency: If a verified parent has no active links and no requests, check if an intending student
    // was registered with their guardian email and initialize the pending link request
    if (session.isEmailVerified && activeLinks.length === 0 && requests.length === 0 && session.user?.email) {
      try {
        if (prisma.intendingStudent) {
          const normalizedEmail = session.user.email.trim().toLowerCase();
          const intending = await prisma.intendingStudent.findFirst({
            where: {
              guardianEmail: {
                equals: normalizedEmail,
                mode: 'insensitive',
              },
            },
          });
          if (intending) {
            const student = await prisma.student.upsert({
              where: { studentNumber: intending.studentNumber },
              update: {},
              create: {
                studentNumber: intending.studentNumber,
                name: intending.name,
                className: intending.intendedClass,
              },
            });
            await prisma.studentLinkRequest.create({
              data: {
                parentId: session.userId,
                studentId: student.id,
                status: 'PENDING',
              },
            });
            requests = await getRequests(session.userId);
          }
        }
      } catch {
        // Continue gracefully without breaking dashboard render
      }
    }

    const linkState = determineDashboardLinkState(activeLinks.length > 0, requests);

    // 1. Compute per-child overview for actively linked children
    const children: ChildDashboardOverview[] = await Promise.all(
      activeLinks.map(async (link) => {
        // Attendance figures (staff-recorded attendance is the source of truth)
        let attendance: ChildDashboardOverview['attendance'] = {
          hasRecords: false,
          totalDays: 0,
          presentDays: 0,
          percentage: null as number | null,
          text: 'No attendance recorded yet for current term',
          periodLabel: 'Current Term',
        };

        try {
          const [totalDays, presentDays] = await Promise.all([
            prisma.attendanceRecord.count({
              where: { studentId: link.studentId },
            }),
            prisma.attendanceRecord.count({
              where: { studentId: link.studentId, status: 'PRESENT' },
            }),
          ]);

          if (totalDays > 0) {
            const percentage = Math.round((presentDays / totalDays) * 100);
            attendance = {
              hasRecords: true,
              totalDays,
              presentDays,
              percentage,
              text: `${presentDays} of ${totalDays} days present (${percentage}%)`,
              periodLabel: 'Current Term',
            };
          }
        } catch {
          // Gracefully fallback if attendance table read encounters temporary error
        }

        // Outstanding Fee Balance
        let feeBalance: ChildDashboardOverview['feeBalance'] = {
          isConfigured: false,
          hasCharges: false,
          totalOutstanding: '0.00',
          formattedAmount: 'Pending',
          isCleared: false,
          text: 'Fee schedule pending term configuration',
          note: 'Official term dates must be configured in School Settings before fee balances are active.',
          termName: null,
          settlementStatus: 'PENDING_CONFIG',
        };

        try {
          const summary = await computeBalance(link.studentId);
          const totalOutstandingNum = summary.totalOutstanding.toNumber();
          const totalChargesNum = summary.totalCharges.toNumber();

          // Extract current term name if available in calendar breakdown
          let currentTermName: string | null = null;
          if (Array.isArray(summary.termBreakdown)) {
            const currentTerm = summary.termBreakdown.find(
              (t: { isCurrentTerm?: boolean; termId?: string; termName?: string | null }) =>
                t.isCurrentTerm || t.termId === summary.currentTermId
            );
            if (currentTerm?.termName) {
              currentTermName = currentTerm.termName;
            }
          }

          if (totalChargesNum === 0) {
            feeBalance = {
              isConfigured: true,
              hasCharges: false,
              totalOutstanding: '0.00',
              formattedAmount: '₦0.00',
              isCleared: true,
              text: 'No fees assigned yet for current term',
              note: null,
              termName: currentTermName,
              settlementStatus: 'NO_FEES_ASSIGNED',
            };
          } else if (totalOutstandingNum <= 0) {
            feeBalance = {
              isConfigured: true,
              hasCharges: true,
              totalOutstanding: '0.00',
              formattedAmount: '₦0.00',
              isCleared: true,
              text: '₦0.00 (Fees cleared)',
              note: 'All assigned fees have been settled.',
              termName: currentTermName,
              settlementStatus: 'FULL_SETTLED',
            };
          } else {
            feeBalance = {
              isConfigured: true,
              hasCharges: true,
              totalOutstanding: totalOutstandingNum.toFixed(2),
              formattedAmount: `₦${totalOutstandingNum.toLocaleString('en-NG', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
              isCleared: false,
              text: `₦${totalOutstandingNum.toLocaleString('en-NG', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} outstanding`,
              note:
                summary.earlierTermsArrears.toNumber() > 0
                  ? 'Includes earlier term arrears'
                  : null,
              termName: currentTermName,
              settlementStatus: 'OUTSTANDING',
            };
          }
        } catch {
          // If calendar is incomplete or unconfigured, keep the honest pending notice
        }

        // Attach term/period label to attendance figures
        attendance.periodLabel = feeBalance.termName || 'Current Term';

        return {
          studentId: link.studentId,
          studentName: link.studentName,
          studentNumber: link.studentNumber ?? '',
          className: link.className ?? '',
          enrollmentStatus: 'Active' as const,
          attendance,
          feeBalance,
        };
      })
    );

    // 2. Format pending link requests
    const pendingRequests = requests
      .filter((r) => r.status === 'PENDING')
      .map((r) => ({
        id: r.id,
        studentName: r.studentName,
        studentNumber: r.studentNumber,
        studentClass: r.studentClass,
        status: r.status,
        createdAt: new Date(r.createdAt).toISOString(),
      }));

    // 3. Meaningful Recent Activity (Only real, verified data. Empty if none exist)
    const recentActivity: RecentActivityItem[] = [];
    const studentIds = activeLinks.map((l) => l.studentId);

    try {
      const [recentPayments, recentArrivals] = await Promise.all([
        prisma.payment.findMany({
          where: { parentId: session.userId },
          orderBy: { createdAt: 'desc' },
          take: 15,
          select: {
            id: true,
            amount: true,
            internalReference: true,
            status: true,
            createdAt: true,
            student: { select: { name: true } },
          },
        }),
        studentIds.length > 0
          ? prisma.arrivalConfirmation.findMany({
            where: { studentId: { in: studentIds } },
            orderBy: { createdAt: 'desc' },
            take: 15,
            select: {
              id: true,
              method: true,
              status: true,
              time: true,
              date: true,
              createdAt: true,
              student: { select: { name: true } },
            },
          })
          : Promise.resolve([]),
      ]);

      for (const p of recentPayments) {
        const amt = Number(p.amount);
        const formattedAmount = isNaN(amt)
          ? `₦${p.amount}`
          : `₦${amt.toLocaleString('en-NG', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`;
        const status = p.status || 'SUCCESSFUL';
        const statusLabel =
          status === 'SUCCESSFUL'
            ? 'Paid'
            : status === 'PENDING'
              ? 'Pending'
              : status === 'FAILED'
                ? 'Failed'
                : status === 'REFUNDED'
                  ? 'Refunded'
                  : String(status);

        recentActivity.push({
          id: p.id,
          type: 'PAYMENT',
          title: 'Fee Payment',
          amount: formattedAmount,
          status,
          statusLabel,
          reference: p.internalReference,
          studentName: p.student?.name,
          description: `${formattedAmount} ${status === 'SUCCESSFUL' ? 'confirmed' : status.toLowerCase()
            } for ${p.student?.name || 'child'} (Ref: ${p.internalReference})`,
          date: new Date(p.createdAt).toISOString(),
        });
      }

      for (const a of recentArrivals) {
        // Use actual checkin timestamp recorded at gate (time field or createdAt fallback), never gate pass generation time
        const checkinTimestamp = a.time
          ? new Date(a.time)
          : a.createdAt
            ? new Date(a.createdAt)
            : a.date
              ? new Date(a.date)
              : null;

        const rawMethod: string | null | undefined = a.method;
        let methodLabel: string | undefined = undefined;
        if (rawMethod === 'QR') {
          methodLabel = 'QR Pass';
        } else if (rawMethod === 'MANUAL_CODE' || rawMethod === 'MANUAL') {
          methodLabel = 'Manual Code';
        } else if (typeof rawMethod === 'string' && rawMethod.trim().length > 0) {
          methodLabel = rawMethod;
        }

        const arrivalStatus = a.status || 'CONFIRMED';
        const arrivalStatusLabel = arrivalStatus === 'CONFIRMED' ? 'Confirmed' : String(arrivalStatus);

        recentActivity.push({
          id: a.id,
          type: 'ARRIVAL',
          title: 'Morning Arrival',
          status: arrivalStatus,
          statusLabel: arrivalStatusLabel,
          method: a.method || undefined,
          methodLabel,
          checkinTime: checkinTimestamp
            ? checkinTimestamp.toLocaleTimeString('en-NG', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })
            : undefined,
          studentName: a.student?.name,
          description: `Gate arrival confirmed for ${a.student?.name || 'child'} via ${a.method === 'QR' ? 'QR Code' : 'Manual Code'
            }`,
          date: checkinTimestamp
            ? checkinTimestamp.toISOString()
            : new Date(a.date || a.createdAt).toISOString(),
        });
      }

      // Sort recent activity newest first
      recentActivity.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    } catch {
      // If activity query fails, keep recentActivity empty rather than failing the whole dashboard
    }

    const responseData: ParentDashboardData = {
      success: true,
      linkState,
      children,
      pendingRequests,
      recentActivity: recentActivity.slice(0, 30),
      isEmailVerified: Boolean(session.isEmailVerified),
    };

    return Response.json(responseData);
  } catch (err: unknown) {
    return Response.json(
      {
        success: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : 'Something went wrong. Please try again.',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
