import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { signInStaffAccount } from '@/lib/auth/session';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid administrator email address.'),
  password: z.string().min(1, 'Password is required.'),
  totpCode: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : '127.0.0.1';

  const rate = checkRateLimit({
    key: `admin-login:${ip}`,
    maxRequests: 12,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait before trying again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid credentials.' },
      { status: 400 }
    );
  }

  const outcome = await signInStaffAccount(parsed.data);
  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 401 });
  }

  if (outcome.mfaRequired) {
    return NextResponse.json({ ok: true, mfaRequired: true }, { status: 200 });
  }

  return NextResponse.json({
    ok: true,
    mfaRequired: false,
    profile: {
      id: outcome.profile.id,
      email: outcome.profile.email,
      full_name: outcome.profile.full_name,
      role: outcome.profile.role,
    },
  });
}
