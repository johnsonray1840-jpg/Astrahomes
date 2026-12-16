import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import {
  deletePersonalDataSubjectRecord,
  updateBuyerEnquiryPipeline,
  updateBuyerPersonalData,
} from '@/lib/db/admin-repository';
import type { BuyerPipelineStage } from '@/types/domain';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: {
    action?: string;
    full_name?: string;
    email?: string;
    phone?: string;
    pipeline_stage?: BuyerPipelineStage;
    assigned_to?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  if (body.action === 'correct_personal_data') {
    const fullName = sanitizePlainText(String(body.full_name ?? ''));
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = sanitizePlainText(String(body.phone ?? ''));
    if (!fullName || !email.includes('@') || phone.length < 7) {
      return NextResponse.json(
        { error: 'Valid full name, email address, and telephone are required.' },
        { status: 400 }
      );
    }
    try {
      await updateBuyerPersonalData(staff, { enquiryId: id, fullName, email, phone });
      return NextResponse.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update contact details.';
      return NextResponse.json({ error: msg }, { status: 403 });
    }
  }

  if (!body.pipeline_stage) {
    return NextResponse.json({ error: 'pipeline_stage is required.' }, { status: 400 });
  }

  try {
    await updateBuyerEnquiryPipeline(staff, {
      enquiryId: id,
      pipelineStage: body.pipeline_stage,
      assignedTo: body.assigned_to ?? null,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update buyer enquiry.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin']);
  if (!staff) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const reason = request.nextUrl.searchParams.get('reason') || 'Data subject erasure / retention compliance';

  try {
    await deletePersonalDataSubjectRecord(staff, {
      entityType: 'buyer_enquiry',
      entityId: id,
      reason,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to erase personal data.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
