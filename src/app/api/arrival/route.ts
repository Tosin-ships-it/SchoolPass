import { handleConfirmArrival, handleGetArrivalStatus } from '@/lib/arrival/api';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return handleConfirmArrival(req);
}

export async function GET(req: Request) {
  return handleGetArrivalStatus(req);
}
