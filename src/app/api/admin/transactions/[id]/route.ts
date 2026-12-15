import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import {
  issueCommissionInvoiceSchema,
  recordCommissionPaymentSchema,
  recordDepositSchema,
} from '@/lib/validation/schemas';
import {
  confirmTransactionCommissionDue,
  issueCommissionInvoiceRecord,
  recordCommissionPaymentEntry,
  recordTransactionDeposit,
  updateTransactionCompletion,
} from '@/lib/db/admin-repository';
import type { TransactionCompletionStatus } from '@/types/domain';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await verifyApiStaffRequest(['founder', 'admin']);
  if (!staff) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id: transactionId } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid transaction action payload.' }, { status: 400 });
  }

  const action = String(body.action ?? '');

  try {
    if (action === 'record_deposit') {
      const parsed = recordDepositSchema.safeParse({
        ...body,
        transaction_id: transactionId,
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid deposit receipt entry.' },
          { status: 400 }
        );
      }

      const transaction = await recordTransactionDeposit(staff, {
        transactionId,
        amountNgn: parsed.data.amount_ngn,
        receivedBySellerDate: parsed.data.received_by_seller_date,
        evidenceType: parsed.data.evidence_type,
        evidenceReference: parsed.data.evidence_reference,
        evidenceDocumentId: parsed.data.evidence_document_id,
        adminVerified: parsed.data.admin_verified,
        notes: parsed.data.notes,
      });
      return NextResponse.json({ ok: true, transaction }, { status: 201 });
    }

    if (action === 'confirm_commission_due') {
      const transaction = await confirmTransactionCommissionDue(staff, transactionId);
      return NextResponse.json({ ok: true, transaction });
    }

    if (action === 'issue_invoice') {
      const parsed = issueCommissionInvoiceSchema.safeParse({
        ...body,
        transaction_id: transactionId,
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid invoice details.' },
          { status: 400 }
        );
      }

      const transaction = await issueCommissionInvoiceRecord(staff, {
        transactionId,
        amountNgn: parsed.data.amount_ngn,
        dueDate: parsed.data.due_date,
        notes: parsed.data.notes,
      });
      return NextResponse.json({ ok: true, transaction }, { status: 201 });
    }

    if (action === 'record_payment') {
      const parsed = recordCommissionPaymentSchema.safeParse({
        ...body,
        transaction_id: transactionId,
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid commission payment entry.' },
          { status: 400 }
        );
      }

      const transaction = await recordCommissionPaymentEntry(staff, {
        transactionId,
        invoiceId: parsed.data.invoice_id,
        amountPaidNgn: parsed.data.amount_paid_ngn,
        paymentDate: parsed.data.payment_date,
        paymentReference: parsed.data.payment_reference,
        operatingExpenseAllocationNgn: parsed.data.operating_expense_allocation_ngn,
        taxProvisionAllocationNgn: parsed.data.tax_provision_allocation_ngn,
        companyReserveAllocationNgn: parsed.data.company_reserve_allocation_ngn,
        notes: parsed.data.notes,
      });
      return NextResponse.json({ ok: true, transaction }, { status: 201 });
    }

    if (action === 'update_completion') {
      const completionStatus = String(body.completion_status ?? 'in_progress') as TransactionCompletionStatus;
      await updateTransactionCompletion(staff, { transactionId, completionStatus });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unrecognised transaction action.' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Transaction operation failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
