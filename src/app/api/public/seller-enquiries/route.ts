import { NextResponse, type NextRequest } from 'next/server';
import {
  sellerEnquirySchema,
  validateUploadedFile,
} from '@/lib/validation/schemas';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { verifyPublicFormSpamProtection } from '@/lib/security/spam';
import { uploadToStorage } from '@/lib/storage/service';
import { submitSellerEnquiry } from '@/lib/db/public-repository';

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : '127.0.0.1';

  const rate = checkRateLimit({
    key: `seller-enquiry:${ip}`,
    maxRequests: 8,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions from this connection. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const contentType = request.headers.get('content-type') || '';
  let formPayload: Record<string, unknown> = {};
  const filesToUpload: File[] = [];

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      formPayload = {
        full_name: String(formData.get('full_name') ?? ''),
        email: String(formData.get('email') ?? ''),
        phone: String(formData.get('phone') ?? ''),
        property_category: String(formData.get('property_category') ?? ''),
        property_location: String(formData.get('property_location') ?? ''),
        approximate_address: String(formData.get('approximate_address') ?? ''),
        asking_price_ngn: formData.get('asking_price_ngn') ?? '',
        property_description: String(formData.get('property_description') ?? ''),
        ownership_status: String(formData.get('ownership_status') ?? 'owner'),
        preferred_contact_method: String(formData.get('preferred_contact_method') ?? 'phone'),
        supporting_information: String(formData.get('supporting_information') ?? ''),
        consent_to_contact: formData.get('consent_to_contact') === 'true',
        honeypot: String(formData.get('honeypot') ?? ''),
        turnstile_token: String(formData.get('turnstile_token') ?? ''),
      };

      const rawDocs = formData.getAll('documents');
      for (const item of rawDocs) {
        if (item instanceof File && item.size > 0) {
          filesToUpload.push(item);
        }
      }
    } else {
      formPayload = (await request.json()) as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: 'Invalid submission payload.' }, { status: 400 });
  }

  if (filesToUpload.length > 3) {
    return NextResponse.json(
      { error: 'You may attach up to 3 supporting documents on initial submission.' },
      { status: 400 }
    );
  }

  for (const file of filesToUpload) {
    const fileValidation = validateUploadedFile({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      purpose: 'private_document',
    });
    if (!fileValidation.valid) {
      return NextResponse.json({ error: fileValidation.error }, { status: 400 });
    }
  }

  const parsed = sellerEnquirySchema.safeParse(formPayload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? 'Please review the property owner form fields.',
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
    const storedDocs: Array<{
      fileName: string;
      storagePath: string;
      mimeType: string;
      fileSizeBytes: number;
    }> = [];

    for (const file of filesToUpload) {
      const arrayBuf = await file.arrayBuffer();
      const uploaded = await uploadToStorage({
        bucket: 'private-documents',
        folder: 'seller-submissions',
        fileName: file.name,
        mimeType: file.type,
        buffer: Buffer.from(arrayBuf),
      });
      storedDocs.push({
        fileName: file.name,
        storagePath: uploaded.storagePath,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });
    }

    const outcome = await submitSellerEnquiry(parsed.data, storedDocs, ip);
    return NextResponse.json(
      {
        ok: true,
        referenceCode: outcome.referenceCode,
        message:
          'Your property details have been received for confidential review. Formal marketing begins only after identity verification, due diligence, and a signed seller mandate.',
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save property submission.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
