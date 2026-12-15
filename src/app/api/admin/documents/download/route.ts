import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import {
  readLocalStoredFile,
  verifyLocalPrivateDocumentToken,
} from '@/lib/storage/service';
import { withAuthenticatedRls } from '@/lib/db/postgres';

export async function GET(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const token = request.nextUrl.searchParams.get('token') ?? '';
  const verified = verifyLocalPrivateDocumentToken(token);
  if (!verified) {
    return NextResponse.json(
      { error: 'Invalid or expired signed document token.' },
      { status: 403 }
    );
  }

  const docMeta = await withAuthenticatedRls(staff.id, async (db) => {
    const res = await db.query<{ mime_type: string; file_name: string }>(
      `SELECT mime_type, file_name FROM public.seller_documents WHERE storage_path = $1 LIMIT 1`,
      [verified.storagePath]
    );
    return res.rows[0] ?? null;
  });

  const buffer = await readLocalStoredFile({
    bucket: 'private-documents',
    storagePath: verified.storagePath,
  });

  if (!buffer) {
    return NextResponse.json({ error: 'Document file not found.' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': docMeta?.mime_type || 'application/octet-stream',
      'Content-Disposition': `inline; filename="${(docMeta?.file_name || 'document').replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
