import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import { upsertInspection } from '@/lib/db/admin-repository';
import type { AttendanceStatus, InspectionStatus } from '@/types/domain';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid inspection payload.' }, { status: 400 });
  }

  const propertyId = String(body.property_id ?? '');
  const clientName = sanitizePlainText(String(body.client_name ?? ''));
  const clientEmail = String(body.client_email ?? '').trim().toLowerCase();
  const clientPhone = sanitizePlainText(String(body.client_phone ?? ''));
  const rawDate = String(body.scheduled_at ?? '');

  if (!propertyId || !clientName || !clientEmail || !clientPhone || !rawDate) {
    return NextResponse.json(
      { error: 'Property, buyer contact details, and scheduled date/time are required.' },
      { status: 400 }
    );
  }

  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: 'Invalid scheduled date/time.' }, { status: 400 });
  }

  try {
    const inspection = await upsertInspection(staff, {
      inspectionId: body.inspection_id ? String(body.inspection_id) : undefined,
      propertyId,
      buyerEnquiryId: body.buyer_enquiry_id ? String(body.buyer_enquiry_id) : null,
      clientName,
      clientEmail,
      clientPhone,
      scheduledAt: parsedDate.toISOString(),
      assignedTo: body.assigned_to ? String(body.assigned_to) : null,
      status: (String(body.status ?? 'scheduled') || 'scheduled') as InspectionStatus,
      attendanceStatus: (String(body.attendance_status ?? 'pending') ||
        'pending') as AttendanceStatus,
      inspectionNotes: sanitizePlainText(String(body.inspection_notes ?? '')).slice(0, 1500),
      nextSteps: sanitizePlainText(String(body.next_steps ?? '')).slice(0, 1500),
    });

    return NextResponse.json({ ok: true, inspection }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save inspection.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
