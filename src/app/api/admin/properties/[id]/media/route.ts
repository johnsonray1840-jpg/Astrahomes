import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText, validateUploadedFile } from '@/lib/validation/schemas';
import { deleteFromStorage, uploadToStorage } from '@/lib/storage/service';
import {
  addPropertyMediaRecord,
  deletePropertyMediaRecord,
  updatePropertyMediaGallery,
} from '@/lib/db/admin-repository';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const { id: propertyId } = await context.params;
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart upload.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Select an image or video file to upload.' }, { status: 400 });
  }

  const check = validateUploadedFile({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    purpose: 'property_media',
  });
  if (!check.valid || check.mediaKind === 'document') {
    return NextResponse.json(
      { error: check.valid ? 'Invalid media type.' : check.error },
      { status: 400 }
    );
  }

  const caption = sanitizePlainText(String(formData.get('caption') ?? '')).slice(0, 200);
  const altText = sanitizePlainText(String(formData.get('alt_text') ?? '')).slice(0, 200);
  const setAsCover = formData.get('set_as_cover') === 'true';

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const stored = await uploadToStorage({
      bucket: 'property-media',
      folder: `properties/${propertyId}`,
      fileName: file.name,
      mimeType: file.type,
      buffer: buf,
    });

    const record = await addPropertyMediaRecord(staff, {
      propertyId,
      mediaType: check.mediaKind,
      storagePath: stored.storagePath,
      publicUrl: stored.publicUrl,
      fileName: file.name,
      mimeType: file.type,
      fileSizeBytes: file.size,
      caption,
      altText,
      setAsCover,
    });

    return NextResponse.json({ ok: true, media: record }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Media upload failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const { id: propertyId } = await context.params;
  let body: {
    coverMediaId?: string;
    orderedMediaIds?: string[];
    captionUpdates?: Array<{ mediaId: string; caption: string; altText: string }>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid gallery update payload.' }, { status: 400 });
  }

  try {
    await updatePropertyMediaGallery(staff, {
      propertyId,
      coverMediaId: body.coverMediaId,
      orderedMediaIds: body.orderedMediaIds,
      captionUpdates: body.captionUpdates,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update gallery.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const mediaId = request.nextUrl.searchParams.get('mediaId');
  if (!mediaId) {
    return NextResponse.json({ error: 'mediaId is required.' }, { status: 400 });
  }

  try {
    const deleted = await deletePropertyMediaRecord(staff, mediaId);
    if (deleted?.storagePath) {
      await deleteFromStorage({
        bucket: 'property-media',
        storagePath: deleted.storagePath,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to remove media.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
