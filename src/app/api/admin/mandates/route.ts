import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import { upsertSellerMandate } from '@/lib/db/admin-repository';
import type { MandateStatus } from '@/types/domain';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin', 'advisor']);
  if (!staff) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid mandate payload.' }, { status: 400 });
  }

  const sellerId = String(body.seller_id ?? '');
  if (!sellerId) {
    return NextResponse.json({ error: 'Select a property owner / seller.' }, { status: 400 });
  }

  try {
    const mandate = await upsertSellerMandate(staff, {
      mandateId: body.mandate_id ? String(body.mandate_id) : undefined,
      sellerId,
      propertyId: body.property_id ? String(body.property_id) : null,
      mandateStatus: (String(body.mandate_status ?? 'pending') || 'pending') as MandateStatus,
      agreedCommissionPercentage: Number(body.agreed_commission_percentage ?? 10),
      depositTriggerPercentage: Number(body.deposit_trigger_percentage ?? 30),
      mandateStartDate: body.mandate_start_date ? String(body.mandate_start_date) : null,
      mandateExpiryDate: body.mandate_expiry_date ? String(body.mandate_expiry_date) : null,
      legalReviewCompleted: Boolean(body.legal_review_completed),
      signedDate: body.signed_date ? String(body.signed_date) : null,
      notes: sanitizePlainText(String(body.notes ?? '')).slice(0, 1500),
    });

    return NextResponse.json({ ok: true, mandate }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save seller mandate.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
