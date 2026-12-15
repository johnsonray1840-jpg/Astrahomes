import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { createTransactionSchema } from '@/lib/validation/schemas';
import { createTransactionRecord } from '@/lib/db/admin-repository';

export async function POST(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin']);
  if (!staff) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid transaction payload.' }, { status: 400 });
  }

  const parsed = createTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid transaction fields.' },
      { status: 400 }
    );
  }

  try {
    const transaction = await createTransactionRecord(staff, {
      propertyId: parsed.data.property_id,
      sellerId: parsed.data.seller_id,
      buyerEnquiryId: parsed.data.buyer_enquiry_id,
      sellerName: parsed.data.seller_name,
      buyerName: parsed.data.buyer_name,
      agreedPriceNgn: parsed.data.agreed_price_ngn,
      offerDate: parsed.data.offer_date,
      agreementDate: parsed.data.agreement_date,
      commissionPercentage: parsed.data.commission_percentage,
      depositThresholdPercentage: parsed.data.deposit_threshold_percentage,
      notes: parsed.data.notes,
    });
    return NextResponse.json({ ok: true, transaction }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to create transaction.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
