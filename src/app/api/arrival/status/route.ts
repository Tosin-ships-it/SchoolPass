import { handleGetArrivalStatus } from '@/lib/arrival/api';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handleGetArrivalStatus(req);
}
