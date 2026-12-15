import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { validateUploadedFile } from '@/lib/validation/schemas';
import {
  createPrivateDocumentSignedUrl,
  uploadToStorage,
} from '@/lib/storage/service';
import {
  attachAdminPrivateDocument,
  getPrivateDocumentById,
} from '@/lib/db/admin-repository';
import type { SellerDocumentType } from '@/types/domain';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid upload request.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Select a document file to upload.' }, { status: 400 });
  }

  const check = validateUploadedFile({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    purpose: 'private_document',
  });
  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const documentType = (String(formData.get('document_type') ?? 'supporting_document') ||
    'supporting_document') as SellerDocumentType;

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await uploadToStorage({
      bucket: 'private-documents',
      folder: 'confidential-vault',
      fileName: file.name,
      mimeType: file.type,
      buffer,
    });

    const record = await attachAdminPrivateDocument(staff, {
      sellerId: String(formData.get('seller_id') ?? '') || null,
      sellerEnquiryId: String(formData.get('seller_enquiry_id') ?? '') || null,
      sellerMandateId: String(formData.get('seller_mandate_id') ?? '') || null,
      propertyId: String(formData.get('property_id') ?? '') || null,
      documentType,
      fileName: file.name,
      storagePath: stored.storagePath,
      mimeType: file.type,
      fileSizeBytes: file.size,
    });

    return NextResponse.json({ ok: true, document: record }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to upload confidential document.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const docId = request.nextUrl.searchParams.get('id');
  if (!docId) {
    return NextResponse.json({ error: 'Document id is required.' }, { status: 400 });
  }

  const doc = await getPrivateDocumentById(staff, docId);
  if (!doc) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const signedUrl = await createPrivateDocumentSignedUrl({
    storagePath: doc.storage_path,
    actorId: staff.id,
    expiresInSeconds: 300,
  });

  return NextResponse.json({ ok: true, signedUrl, expiresInSeconds: 300 });
}
