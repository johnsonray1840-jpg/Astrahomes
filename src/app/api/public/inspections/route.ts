import { NextResponse, type NextRequest } from 'next/server';
import { publicInspectionRequestSchema } from '@/lib/validation/schemas';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { verifyPublicFormSpamProtection } from '@/lib/security/spam';
import { submitPublicInspectionRequest } from '@/lib/db/public-repository';

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : '127.0.0.1';

  const rate = checkRateLimit({
    key: `inspection-req:${ip}`,
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a few minutes before retrying.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const parsed = publicInspectionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please verify your inspection details.' },
      { status: 400 }
    );
  }

  const spamCheck = await verifyPublicFormSpamProtection({
    honeypot: parsed.data.honeypot,
    remoteIp: ip,
  });
  if (!spamCheck.passed) {
    return NextResponse.json({ error: 'Request blocked.' }, { status: 400 });
  }

  const parsedDate = new Date(parsed.data.preferred_date);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: 'Select a valid inspection date and time.' }, { status: 400 });
  }

  try {
    const outcome = await submitPublicInspectionRequest(
      {
        propertyId: parsed.data.property_id,
        clientName: parsed.data.client_name,
        clientEmail: parsed.data.client_email,
        clientPhone: parsed.data.client_phone,
        preferredDateIso: parsedDate.toISOString(),
        notes: parsed.data.notes,
      },
      ip
    );

    return NextResponse.json(
      {
        ok: true,
        referenceCode: outcome.referenceCode,
        message:
          'Your private inspection request has been logged. Our client advisory desk will contact you to confirm scheduling.',
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to schedule inspection request.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
