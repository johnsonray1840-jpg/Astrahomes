import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { adminPropertySchema } from '@/lib/validation/schemas';
import { upsertAdminProperty } from '@/lib/db/admin-repository';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid property payload.' }, { status: 400 });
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
    const created = await upsertAdminProperty(staff, parsed.data);
    return NextResponse.json({ ok: true, property: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save property.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
