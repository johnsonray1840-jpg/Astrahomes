import { NextResponse, type NextRequest } from 'next/server';
import {
  completeLocalPasswordRecovery,
  initiatePasswordRecovery,
} from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const rate = checkRateLimit({
    key: `admin-recover:${ip}`,
    maxRequests: 8,
    windowMs: 10 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many recovery attempts.' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const action = String(body.action ?? 'request');

  if (action === 'complete') {
    const email = String(body.email ?? '');
    const recoveryToken = String(body.recoveryToken ?? '');
    const newPassword = String(body.newPassword ?? '');
    const res = await completeLocalPasswordRecovery({ email, recoveryToken, newPassword });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      message: 'Password updated successfully. You may now sign in.',
    });
  }

  const email = String(body.email ?? '');
  if (!email.includes('@')) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  const outcome = await initiatePasswordRecovery(email);
  return NextResponse.json(outcome);
}
