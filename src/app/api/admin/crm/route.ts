import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import {
  addEntityCrmNote,
  addEntityFollowUpActivity,
  getEntityCrmHistory,
} from '@/lib/db/admin-repository';

type AllowedEntityType =
  | 'buyer_enquiry'
  | 'seller_enquiry'
  | 'seller'
  | 'property'
  | 'inspection'
  | 'transaction';

export async function GET(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const entityType = request.nextUrl.searchParams.get('entityType') ?? '';
  const entityId = request.nextUrl.searchParams.get('entityId') ?? '';
  if (!entityType || !entityId) {
    return NextResponse.json({ error: 'entityType and entityId are required.' }, { status: 400 });
  }

  const history = await getEntityCrmHistory(staff, entityType, entityId);
  return NextResponse.json({ ok: true, ...history });
}

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid CRM request.' }, { status: 400 });
  }

  const kind = String(body.kind ?? 'note');
  const entityType = String(body.entity_type ?? '') as AllowedEntityType;
  const entityId = String(body.entity_id ?? '');

  if (!entityType || !entityId) {
    return NextResponse.json({ error: 'Entity reference is required.' }, { status: 400 });
  }

  try {
    if (kind === 'activity') {
      const summary = sanitizePlainText(String(body.summary ?? '')).slice(0, 1000);
      if (!summary) {
        return NextResponse.json({ error: 'Follow-up summary is required.' }, { status: 400 });
      }
      const activity = await addEntityFollowUpActivity(staff, {
        entityType,
        entityId,
        activityType: sanitizePlainText(String(body.activity_type ?? 'follow_up')) || 'follow_up',
        summary,
        dueAt: body.due_at ? new Date(String(body.due_at)).toISOString() : null,
      });
      return NextResponse.json({ ok: true, activity }, { status: 201 });
    }

    const noteText = sanitizePlainText(String(body.note ?? '')).slice(0, 2000);
    if (!noteText) {
      return NextResponse.json({ error: 'Internal note text is required.' }, { status: 400 });
    }
    const note = await addEntityCrmNote(staff, {
      entityType,
      entityId,
      note: noteText,
    });
    return NextResponse.json({ ok: true, note }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save CRM entry.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
