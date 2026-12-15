import { NextResponse, type NextRequest } from 'next/server';
import { buyerEnquirySchema } from '@/lib/validation/schemas';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { verifyPublicFormSpamProtection } from '@/lib/security/spam';
import { submitBuyerEnquiry } from '@/lib/db/public-repository';

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : '127.0.0.1';

  const rate = checkRateLimit({
    key: `buyer-enquiry:${ip}`,
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions from this connection. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const parsed = buyerEnquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? 'Please review your form entries and try again.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const spamCheck = await verifyPublicFormSpamProtection({
    honeypot: parsed.data.honeypot,
    turnstileToken: parsed.data.turnstile_token,
    remoteIp: ip,
  });
  if (!spamCheck.passed) {
    return NextResponse.json(
      { error: spamCheck.reason ?? 'Submission rejected by spam filter.' },
      { status: 400 }
    );
  }

  try {
    const outcome = await submitBuyerEnquiry(parsed.data, ip);
    return NextResponse.json(
      {
        ok: true,
        referenceCode: outcome.referenceCode,
        message:
          'Your private property brief has been securely recorded. An Astra Homes advisor will review your requirements with discretion.',
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save private enquiry.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
