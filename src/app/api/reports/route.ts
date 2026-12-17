import { getSession } from '@/lib/auth';
import { handleCreateAnswerReport } from '@/lib/ai/api/reports';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    return Response.json(
      {
        success: false,
        error: 'Authentication required. Active parent session required.',
        code: 'UNAUTHORIZED',
      },
      { status: 401 }
    );
  }

  return handleCreateAnswerReport(req, { parentId: session.userId });
}
