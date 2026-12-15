import { NextResponse, type NextRequest } from 'next/server';
import { readLocalStoredFile } from '@/lib/storage/service';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { withAnonRls, withSystemDb } from '@/lib/db/postgres';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const decodedPath = segments.map((s) => decodeURIComponent(s)).join('/');

  const staff = await verifyApiStaffRequest();

  let mimeType = 'application/octet-stream';

  if (staff) {
    const row = await withSystemDb(async (db) => {
      const res = await db.query<{ mime_type: string }>(
        `SELECT mime_type FROM public.property_media WHERE storage_path = $1 LIMIT 1`,
        [decodedPath]
      );
      return res.rows[0] ?? null;
    });
    if (!row) {
      return NextResponse.json({ error: 'Media not found' }, { status: 404 });
    }
    mimeType = row.mime_type;
  } else {
    // Public visitors can ONLY load media attached to a currently PUBLISHED property (RLS-verified)
    const row = await withAnonRls(async (db) => {
      const res = await db.query<{ mime_type: string }>(
        `SELECT mime_type FROM public.property_media WHERE storage_path = $1 LIMIT 1`,
        [decodedPath]
      );
      return res.rows[0] ?? null;
    });
    if (!row) {
      return NextResponse.json({ error: 'Not found or unpublished' }, { status: 404 });
    }
    mimeType = row.mime_type;
  }

  const fileBuf = await readLocalStoredFile({
    bucket: 'property-media',
    storagePath: decodedPath,
  });
  if (!fileBuf) {
    return NextResponse.json({ error: 'Asset unavailable' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(fileBuf), {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': staff ? 'private, no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
