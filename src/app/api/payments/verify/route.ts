import { NextRequest } from 'next/server';
import { handleVerifyPaymentRequest } from '@/lib/payments/api/verify';

export async function POST(request: NextRequest): Promise<Response> {
  try {
    return await handleVerifyPaymentRequest(request);
  } catch {
    return Response.json(
      { success: false, error: 'Internal server error verifying transaction.' },
      { status: 500 }
    );
  }
}

