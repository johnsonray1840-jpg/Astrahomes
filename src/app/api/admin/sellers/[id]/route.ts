import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import {
  deletePersonalDataSubjectRecord,
  updateSellerEnquiryPersonalData,
  updateSellerEnquiryPipeline,
  updateSellerIdentityVerification,
} from '@/lib/db/admin-repository';
import type { SellerPipelineStage } from '@/types/domain';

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

  try {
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
      await updateSellerEnquiryPersonalData(staff, {
        sellerEnquiryId: id,
        fullName,
        email,
        phone,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'verify_identity') {
      await updateSellerIdentityVerification(staff, {
        sellerId: id,
        verified: Boolean(body.verified),
        verificationNotes: String(body.verification_notes ?? ''),
      });
      return NextResponse.json({ ok: true });
    }

    await updateSellerEnquiryPipeline(staff, {
      sellerEnquiryId: id,
      pipelineStage: String(body.pipeline_stage) as SellerPipelineStage,
      assignedTo: body.assigned_to ? String(body.assigned_to) : null,
      relatedPropertyId: body.related_property_id ? String(body.related_property_id) : null,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update seller record.';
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
      entityType: 'seller_enquiry',
      entityId: id,
      reason,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to erase seller enquiry.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
