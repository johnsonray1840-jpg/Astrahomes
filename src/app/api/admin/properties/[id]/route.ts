import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { adminPropertySchema } from '@/lib/validation/schemas';
import {
  archivePropertyRecord,
  upsertAdminProperty,
} from '@/lib/db/admin-repository';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  if (body.action === 'archive') {
    if (!['founder', 'admin'].includes(staff.role)) {
      return NextResponse.json(
        { error: 'Only a Founder or Administrator may archive a property.' },
        { status: 403 }
      );
    }
    try {
      await archivePropertyRecord(staff, id);
      return NextResponse.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to archive property.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  const parsed = adminPropertySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid property fields.' },
      { status: 400 }
    );
  }

  if (parsed.data.status === 'published' && !['founder', 'admin'].includes(staff.role)) {
    return NextResponse.json(
      { error: 'Only a Founder or Administrator may publish a property.' },
      { status: 403 }
    );
  }

  try {
    const updated = await upsertAdminProperty(staff, parsed.data, id);
    return NextResponse.json({ ok: true, property: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update property.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
