import { handleGetDailyArrivalCode, handleRegenerateDailyArrivalCode } from '@/lib/arrival/api';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handleGetDailyArrivalCode(req);
}

export async function POST(req: Request) {
  return handleRegenerateDailyArrivalCode(req);
}
