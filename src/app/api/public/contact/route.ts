import { NextResponse, type NextRequest } from 'next/server';
import { contactEnquirySchema } from '@/lib/validation/schemas';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { verifyPublicFormSpamProtection } from '@/lib/security/spam';
import { submitBuyerEnquiry } from '@/lib/db/public-repository';

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : '127.0.0.1';

  const rate = checkRateLimit({
    key: `contact-req:${ip}`,
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many messages sent recently. Please try again shortly.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const parsed = contactEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Please review your consultation request.' },
      { status: 400 }
    );
  }

  const spamCheck = await verifyPublicFormSpamProtection({
    honeypot: parsed.data.honeypot,
    remoteIp: ip,
  });
  if (!spamCheck.passed) {
    return NextResponse.json({ error: 'Request rejected.' }, { status: 400 });
  }

  try {
    const outcome = await submitBuyerEnquiry(
      {
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        preferred_contact_method: parsed.data.preferred_contact_method,
        property_category: `Consultation (${parsed.data.enquiry_topic.replace(/_/g, ' ')})`,
        preferred_locations: ['Lagos — Advisory Consultation'],
        min_budget_ngn: null,
        max_budget_ngn: null,
        bedrooms: null,
        bathrooms: null,
        land_size_sqm: null,
        building_size_sqm: null,
        preferred_amenities: [],
        architectural_preferences: '',
        additional_requirements: '',
        timeline: 'still_exploring',
        ideal_property_brief: parsed.data.message,
        privacy_consent: true,
        source_property_id: null,
        honeypot: '',
        turnstile_token: '',
      },
      ip
    );

    return NextResponse.json(
      {
        ok: true,
        referenceCode: outcome.referenceCode,
        message:
          'Thank you. Your consultation request has been received by the Astra Homes advisory desk.',
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to send consultation enquiry.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
