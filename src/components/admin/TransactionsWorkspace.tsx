'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  FileText,
  Plus,
  Receipt,
  X,
} from 'lucide-react';
import {
  COMMISSION_DUE_STATUS_LABELS,
  COMMISSION_PAYMENT_STATUS_LABELS,
  DEPOSIT_EVIDENCE_LABELS,
  TRANSACTION_COMPLETION_LABELS,
} from '@/lib/domain/constants';
import { calculateNetCompanyCommissionAccounting } from '@/lib/domain/commission';
import { formatDateDisplay, formatNaira } from '@/lib/domain/format';
import type {
  BuyerEnquiryRecord,
  DepositEvidenceType,
  InternalBusinessSettings,
  PropertyRecord,
  SellerRecord,
  TransactionCompletionStatus,
  TransactionRecord,
} from '@/types/domain';

export function TransactionsWorkspace({
  transactions,
  properties,
  sellers,
  buyers,
  internalSettings,
}: {
  transactions: TransactionRecord[];
  properties: PropertyRecord[];
  sellers: SellerRecord[];
  buyers: BuyerEnquiryRecord[];
  internalSettings: InternalBusinessSettings;
}) {
  const router = useRouter();
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const depositDialogRef = useRef<HTMLDialogElement>(null);
  const invoiceDialogRef = useRef<HTMLDialogElement>(null);
  const paymentDialogRef = useRef<HTMLDialogElement>(null);

  const [activeTxn, setActiveTxn] = useState<TransactionRecord | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Create transaction state
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? '');
  const [sellerId, setSellerId] = useState('');
  const [buyerEnquiryId, setBuyerEnquiryId] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [offerDate, setOfferDate] = useState('');
  const [agreementDate, setAgreementDate] = useState('');
  const [commPct, setCommPct] = useState(String(internalSettings.default_commission_percentage));
  const [threshPct, setThreshPct] = useState(String(internalSettings.deposit_trigger_percentage));
  const [txnNotes, setTxnNotes] = useState('');

  // Record deposit state
  const [depAmount, setDepAmount] = useState('');
  const [depDate, setDepDate] = useState('');
  const [depEvidenceType, setDepEvidenceType] =
    useState<DepositEvidenceType>('seller_written_confirmation');
  const [depEvidenceRef, setDepEvidenceRef] = useState('');
  const [depVerified, setDepVerified] = useState(true);
  const [depNotes, setDepNotes] = useState('');

  // Issue invoice state
  const [invAmount, setInvAmount] = useState('');
  const [invDueDate, setInvDueDate] = useState('');
  const [invNotes, setInvNotes] = useState('');

  // Record commission payment state
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payExpenseAlloc, setPayExpenseAlloc] = useState('0');
  const [payTaxAlloc, setPayTaxAlloc] = useState('0');
  const [payReserveAlloc, setPayReserveAlloc] = useState('0');
  const [payNotes, setPayNotes] = useState('');

  // Live preview of 10% commission and 30% deposit threshold in Create Dialog
  const previewAgreed = Number(agreedPrice) || 0;
  const previewCommission = Math.round((previewAgreed * (Number(commPct) || 10)) / 100);
  const previewThreshold = Math.round((previewAgreed * (Number(threshPct) || 30)) / 100);

  async function handleCreateTransaction(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property_id: propertyId,
          seller_id: sellerId || null,
          buyer_enquiry_id: buyerEnquiryId || null,
          seller_name: sellerName,
          buyer_name: buyerName,
          agreed_price_ngn: agreedPrice,
          offer_date: offerDate || null,
          agreement_date: agreementDate || null,
          commission_percentage: Number(commPct),
          deposit_threshold_percentage: Number(threshPct),
          notes: txnNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to create transaction.');
        return;
      }
      createDialogRef.current?.close();
      router.refresh();
    } catch {
      setError('Network error.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRecordDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTxn) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${activeTxn.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_deposit',
          amount_ngn: depAmount,
          received_by_seller_date: depDate,
          evidence_type: depEvidenceType,
          evidence_reference: depEvidenceRef,
          admin_verified: depVerified,
          notes: depNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to record deposit.');
        return;
      }
      depositDialogRef.current?.close();
      router.refresh();
    } catch {
      setError('Network error.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmCommissionDue(txn: TransactionRecord) {
    const res = await fetch(`/api/admin/transactions/${txn.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm_commission_due' }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      window.alert(data.error ?? 'Unable to confirm commission due.');
      return;
    }
    router.refresh();
  }

  async function handleIssueInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTxn) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${activeTxn.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'issue_invoice',
          amount_ngn: invAmount,
          due_date: invDueDate || null,
          notes: invNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to issue invoice.');
        return;
      }
      invoiceDialogRef.current?.close();
      router.refresh();
    } catch {
      setError('Network error.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTxn) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/${activeTxn.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_payment',
          invoice_id: activeTxn.invoices[0]?.id ?? null,
          amount_paid_ngn: payAmount,
          payment_date: payDate,
          payment_reference: payRef,
          operating_expense_allocation_ngn: Number(payExpenseAlloc) || 0,
          tax_provision_allocation_ngn: Number(payTaxAlloc) || 0,
          company_reserve_allocation_ngn: Number(payReserveAlloc) || 0,
          notes: payNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to record commission payment.');
        return;
      }
      paymentDialogRef.current?.close();
      router.refresh();
    } catch {
      setError('Network error.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCompletionChange(
    txn: TransactionRecord,
    completionStatus: TransactionCompletionStatus
  ) {
    const res = await fetch(`/api/admin/transactions/${txn.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_completion',
        completion_status: completionStatus,
      }),
    });
    if (res.ok) router.refresh();
  }

  // Aggregate Commission Accounting Summary across all transactions
  let totalExpectedFees = 0;
  let totalConfirmedDueOutstanding = 0;
  let totalCollectedFees = 0;
  let totalExpensesAllocated = 0;
  let totalTaxAllocated = 0;
  let totalReservesAllocated = 0;

  for (const t of transactions) {
    totalExpectedFees += t.calculated_commission_ngn;
    totalCollectedFees += t.commission_paid_ngn;
    if (t.commission_due_status === 'due') {
      totalConfirmedDueOutstanding += t.outstanding_commission_ngn;
    }
    for (const p of t.payments) {
      totalExpensesAllocated += p.operating_expense_allocation_ngn;
      totalTaxAllocated += p.tax_provision_allocation_ngn;
      totalReservesAllocated += p.company_reserve_allocation_ngn;
    }
  }

  const accountingSummary = calculateNetCompanyCommissionAccounting({
    grossCollectedCommissionNgn: totalCollectedFees,
    operatingExpensesNgn: totalExpensesAllocated,
    taxProvisionNgn: totalTaxAllocated,
    companyReservesNgn: totalReservesAllocated,
  });

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">
            COMMERCIAL LEDGER / SALES & COMMISSIONS
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Transactions & 10% Commission Engine
          </h1>
          <p className="mt-1 text-xs text-body-muted">
            10% commission calculated on final agreed property sale price, triggered upon verified
            seller receipt of &ge; 30% buyer deposit.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPropertyId(properties[0]?.id ?? '');
            setSellerName('');
            setBuyerName('');
            setAgreedPrice('');
            setError('');
            createDialogRef.current?.showModal();
          }}
          disabled={properties.length === 0}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.15em] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Transaction</span>
        </button>
      </div>

      {/* Corporate Commission Accounting Summary (Separating Gross Revenue from Founder Split) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-offwhite border border-stone p-5">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.15em] text-muted block">
            Pipeline Contracted Fees
          </span>
          <strong className="font-editorial text-3xl text-charcoal block my-1.5">
            {formatNaira(totalExpectedFees)}
          </strong>
          <small className="text-xs text-body-muted">10% across active deals</small>
        </div>
        <div className="bg-offwhite border border-stone p-5">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.15em] text-muted block">
            Confirmed Due & Outstanding
          </span>
          <strong className="font-editorial text-3xl text-amber-900 block my-1.5">
            {formatNaira(totalConfirmedDueOutstanding)}
          </strong>
          <small className="text-xs text-body-muted">&ge;30% deposit verified & confirmed</small>
        </div>
        <div className="bg-offwhite border border-stone p-5">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.15em] text-muted block">
            Gross Collected Commission
          </span>
          <strong className="font-editorial text-3xl text-emerald-900 block my-1.5">
            {formatNaira(totalCollectedFees)}
          </strong>
          <small className="text-xs text-body-muted">Actual seller fee payments received</small>
        </div>
        <div className="bg-ivory-deep border border-stone p-5">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.15em] text-champagne-dark block">
            Net Corporate Surplus Pool
          </span>
          <strong className="font-editorial text-3xl text-charcoal block my-1.5">
            {formatNaira(accountingSummary.netDistributablePoolNgn)}
          </strong>
          <small className="text-xs text-body-muted">
            After expenses, tax & reserves (separate from 50/50 equity)
          </small>
        </div>
      </section>

      {transactions.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
          <h2 className="font-editorial text-3xl text-charcoal">No transactions recorded yet</h2>
          <p className="text-xs text-body-muted max-w-lg mx-auto">
            Create a transaction record once an offer is agreed between seller and buyer to monitor
            verified seller deposit receipts, 30% trigger threshold, commission invoicing, and fee
            settlement.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {transactions.map((txn) => {
            const progressPct =
              txn.deposit_threshold_ngn > 0
                ? Math.min(
                    100,
                    Math.round((txn.verified_deposit_received_ngn / txn.deposit_threshold_ngn) * 100)
                  )
                : 0;

            return (
              <article key={txn.id} className="bg-offwhite border border-stone p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-stone">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-champagne-dark mb-1">
                      <span>{txn.reference_code}</span>
                      <span>·</span>
                      <span>Property: {txn.property_reference}</span>
                      {txn.commission_invoice_reference && (
                        <>
                          <span>·</span>
                          <span>Invoice: {txn.commission_invoice_reference}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-editorial text-3xl text-charcoal">
                      {txn.property_title}
                    </h2>
                    <p className="text-xs text-body-muted mt-0.5">
                      Seller: <strong className="text-charcoal">{txn.seller_name}</strong> · Buyer:{' '}
                      <strong className="text-charcoal">{txn.buyer_name}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <label
                        htmlFor={`comp-${txn.id}`}
                        className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                      >
                        Deal Completion Stage
                      </label>
                      <select
                        id={`comp-${txn.id}`}
                        value={txn.completion_status}
                        onChange={(e) =>
                          handleCompletionChange(
                            txn,
                            e.target.value as TransactionCompletionStatus
                          )
                        }
                        className="min-h-[38px] px-3 bg-ivory border border-stone text-xs font-semibold"
                      >
                        {Object.entries(TRANSACTION_COMPLETION_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Financial Breakdown Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-4 bg-ivory/60 border border-stone">
                    <span className="text-muted uppercase text-[0.62rem] block">
                      Agreed Sale Price
                    </span>
                    <strong className="font-editorial text-2xl text-charcoal block mt-1">
                      {formatNaira(txn.agreed_price_ngn)}
                    </strong>
                  </div>

                  <div className="p-4 bg-ivory/60 border border-stone">
                    <span className="text-muted uppercase text-[0.62rem] block">
                      {txn.deposit_threshold_percentage}% Seller Deposit Trigger
                    </span>
                    <strong className="font-editorial text-2xl text-charcoal block mt-1">
                      {formatNaira(txn.deposit_threshold_ngn)}
                    </strong>
                    <span className="text-[0.68rem] text-body-muted">
                      Verified received: {formatNaira(txn.verified_deposit_received_ngn)} (
                      {progressPct}%)
                    </span>
                  </div>

                  <div className="p-4 bg-ivory/60 border border-stone">
                    <span className="text-muted uppercase text-[0.62rem] block">
                      {txn.commission_percentage}% Company Commission
                    </span>
                    <strong className="font-editorial text-2xl text-charcoal block mt-1">
                      {formatNaira(txn.calculated_commission_ngn)}
                    </strong>
                    <span className="text-[0.68rem] text-champagne-dark font-semibold">
                      {COMMISSION_DUE_STATUS_LABELS[txn.commission_due_status]}
                    </span>
                  </div>

                  <div className="p-4 bg-ivory/60 border border-stone">
                    <span className="text-muted uppercase text-[0.62rem] block">
                      Commission Settlement (Independent)
                    </span>
                    <strong className="font-editorial text-2xl text-charcoal block mt-1">
                      {COMMISSION_PAYMENT_STATUS_LABELS[txn.commission_payment_status]}
                    </strong>
                    <span className="text-[0.68rem] text-body-muted">
                      Paid: {formatNaira(txn.commission_paid_ngn)} · Balance:{' '}
                      {formatNaira(txn.outstanding_commission_ngn)}
                    </span>
                  </div>
                </div>

                {/* 30% Deposit Threshold Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-charcoal">
                      30% Seller Deposit Receipt Threshold Progress
                    </span>
                    <span className="text-body-muted">
                      {txn.deposit_threshold_met
                        ? `Threshold reached on ${formatDateDisplay(txn.threshold_reached_date)}`
                        : `${formatNaira(
                            Math.max(0, txn.deposit_threshold_ngn - txn.verified_deposit_received_ngn)
                          )} remaining to reach trigger`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-stone/60 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        txn.deposit_threshold_met ? 'bg-emerald-700' : 'bg-champagne-dark'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Deposit Receipts Ledger */}
                {txn.deposits.length > 0 && (
                  <div className="p-4 bg-ivory/50 border border-stone/80 space-y-2 text-xs">
                    <p className="font-semibold uppercase tracking-[0.1em] text-charcoal">
                      Seller Deposit Receipts ({txn.deposits.length})
                    </p>
                    <div className="divide-y divide-stone/60">
                      {txn.deposits.map((d) => (
                        <div key={d.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <strong className="text-charcoal">{formatNaira(d.amount_ngn)}</strong>{' '}
                            received by seller on {formatDateDisplay(d.received_by_seller_date)} ·{' '}
                            {DEPOSIT_EVIDENCE_LABELS[d.evidence_type]} (Ref: {d.evidence_reference})
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[0.65rem] uppercase font-semibold ${
                              d.admin_verified
                                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                                : 'bg-amber-50 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {d.admin_verified ? 'Verified Receipt' : 'Unverified (Excluded)'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="pt-3 border-t border-stone/70 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTxn(txn);
                      setDepAmount('');
                      setDepDate(new Date().toISOString().slice(0, 10));
                      setDepEvidenceRef('');
                      setDepVerified(true);
                      setDepNotes('');
                      setError('');
                      depositDialogRef.current?.showModal();
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Record Seller Deposit Receipt</span>
                  </button>

                  {txn.deposit_threshold_met && txn.commission_due_status !== 'due' && (
                    <button
                      type="button"
                      onClick={() => handleConfirmCommissionDue(txn)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 bg-amber-800 text-offwhite text-xs font-semibold uppercase tracking-[0.12em] hover:bg-amber-900 cursor-pointer"
                    >
                      <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Confirm 10% Commission Due</span>
                    </button>
                  )}

                  {txn.commission_due_status === 'due' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Confirmed Due
                        {txn.commission_due_confirmed_by_name
                          ? ` by ${txn.commission_due_confirmed_by_name}`
                          : ''}
                      </span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTxn(txn);
                      setInvAmount(String(txn.calculated_commission_ngn));
                      setInvDueDate('');
                      setInvNotes('');
                      setError('');
                      invoiceDialogRef.current?.showModal();
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 border border-charcoal text-charcoal text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Issue Commission Invoice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTxn(txn);
                      setPayAmount(String(txn.outstanding_commission_ngn || txn.calculated_commission_ngn));
                      setPayDate(new Date().toISOString().slice(0, 10));
                      setPayRef('');
                      setPayExpenseAlloc('0');
                      setPayTaxAlloc('0');
                      setPayReserveAlloc('0');
                      setPayNotes('');
                      setError('');
                      paymentDialogRef.current?.showModal();
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 border border-stone bg-ivory hover:border-charcoal text-charcoal text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <Banknote className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Record Commission Payment</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 1. CREATE TRANSACTION DIALOG */}
      <dialog
        ref={createDialogRef}
        aria-labelledby="txn-create-title"
        className="w-[min(680px,94dvw)] max-h-[92dvh] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleCreateTransaction} className="p-6 sm:p-8 max-h-[92dvh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">NEW SALE TRANSACTION</p>
              <h1 id="txn-create-title" className="font-editorial text-3xl">
                Create Property Sale Record
              </h1>
            </div>
            <button
              type="button"
              onClick={() => createDialogRef.current?.close()}
              aria-label="Close dialog"
              className="min-h-[40px] min-w-[40px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label htmlFor="tx-prop" className="block font-semibold uppercase mb-1">
                Property *
              </label>
              <select
                id="tx-prop"
                required
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.reference_code} — {p.title} ({formatNaira(p.asking_price_ngn)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-sel-link" className="block font-semibold uppercase mb-1">
                Link Seller CRM (Optional)
              </label>
              <select
                id="tx-sel-link"
                value={sellerId}
                onChange={(e) => {
                  setSellerId(e.target.value);
                  const s = sellers.find((x) => x.id === e.target.value);
                  if (s) setSellerName(s.full_name);
                }}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="">— Manual Seller Name —</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-buy-link" className="block font-semibold uppercase mb-1">
                Link Buyer CRM (Optional)
              </label>
              <select
                id="tx-buy-link"
                value={buyerEnquiryId}
                onChange={(e) => {
                  setBuyerEnquiryId(e.target.value);
                  const b = buyers.find((x) => x.id === e.target.value);
                  if (b) setBuyerName(b.full_name);
                }}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="">— Manual Buyer Name —</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.reference_code} — {b.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-sname" className="block font-semibold uppercase mb-1">
                Seller Legal Name *
              </label>
              <input
                id="tx-sname"
                required
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="tx-bname" className="block font-semibold uppercase mb-1">
                Buyer Legal Name *
              </label>
              <input
                id="tx-bname"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="tx-price" className="block font-semibold uppercase mb-1">
                Final Agreed Property Sale Price (₦ NGN) *
              </label>
              <input
                id="tx-price"
                type="number"
                required
                min="1"
                value={agreedPrice}
                onChange={(e) => setAgreedPrice(e.target.value)}
                placeholder="e.g. 140000000"
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="tx-comm" className="block font-semibold uppercase mb-1">
                Seller Commission (%)
              </label>
              <input
                id="tx-comm"
                type="number"
                step="0.5"
                value={commPct}
                onChange={(e) => setCommPct(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="tx-thresh" className="block font-semibold uppercase mb-1">
                Deposit Payment Trigger (%)
              </label>
              <input
                id="tx-thresh"
                type="number"
                step="1"
                value={threshPct}
                onChange={(e) => setThreshPct(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="tx-odate" className="block font-semibold uppercase mb-1">
                Offer Date
              </label>
              <input
                id="tx-odate"
                type="date"
                value={offerDate}
                onChange={(e) => setOfferDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="tx-adate" className="block font-semibold uppercase mb-1">
                Agreement Date
              </label>
              <input
                id="tx-adate"
                type="date"
                value={agreementDate}
                onChange={(e) => setAgreementDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="tx-notes" className="block font-semibold uppercase mb-1">
                Transaction Notes
              </label>
              <textarea
                id="tx-notes"
                rows={2}
                value={txnNotes}
                onChange={(e) => setTxnNotes(e.target.value)}
                className="w-full p-3 bg-ivory/60 border border-stone"
              />
            </div>
          </div>

          {previewAgreed > 0 && (
            <div className="p-4 bg-ivory border border-champagne text-xs grid grid-cols-2 gap-3">
              <div>
                <span className="text-muted block">30% Deposit Threshold</span>
                <strong className="text-base text-charcoal">{formatNaira(previewThreshold)}</strong>
              </div>
              <div>
                <span className="text-muted block">10% Total Company Commission</span>
                <strong className="text-base text-charcoal">{formatNaira(previewCommission)}</strong>
              </div>
            </div>
          )}

          {error && <p className="text-xs text-red-700">{error}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => createDialogRef.current?.close()}
              className="min-h-[44px] px-5 border border-stone text-xs font-semibold uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 bg-charcoal text-offwhite text-xs font-semibold uppercase cursor-pointer"
            >
              {busy ? 'Creating...' : 'Create Transaction'}
            </button>
          </div>
        </form>
      </dialog>

      {/* 2. RECORD SELLER DEPOSIT RECEIPT DIALOG */}
      <dialog
        ref={depositDialogRef}
        aria-labelledby="dep-dlg-title"
        className="w-[min(560px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleRecordDeposit} className="p-6 sm:p-8 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">
                SELLER DEPOSIT RECEIPT · {activeTxn?.reference_code}
              </p>
              <h1 id="dep-dlg-title" className="font-editorial text-2xl">
                Record Buyer Deposit Received by Seller
              </h1>
            </div>
            <button
              type="button"
              onClick={() => depositDialogRef.current?.close()}
              aria-label="Close deposit dialog"
              className="min-h-[38px] min-w-[38px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-body-muted leading-relaxed">
            Do not treat a buyer’s unfulfilled promise to pay as a verified seller receipt. Require
            documented confirmation before marking verified.
          </p>

          <div>
            <label htmlFor="dp-amt" className="block font-semibold uppercase mb-1">
              Amount Actually Received by Seller (₦ NGN) *
            </label>
            <input
              id="dp-amt"
              type="number"
              required
              min="1"
              value={depAmount}
              onChange={(e) => setDepAmount(e.target.value)}
              placeholder="e.g. 42000000"
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="dp-date" className="block font-semibold uppercase mb-1">
              Date Received by Seller *
            </label>
            <input
              id="dp-date"
              type="date"
              required
              value={depDate}
              onChange={(e) => setDepDate(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="dp-evtype" className="block font-semibold uppercase mb-1">
              Evidence Type *
            </label>
            <select
              id="dp-evtype"
              value={depEvidenceType}
              onChange={(e) => setDepEvidenceType(e.target.value as DepositEvidenceType)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            >
              {Object.entries(DEPOSIT_EVIDENCE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dp-evref" className="block font-semibold uppercase mb-1">
              Documented Confirmation / Receipt Reference *
            </label>
            <input
              id="dp-evref"
              required
              value={depEvidenceRef}
              onChange={(e) => setDepEvidenceRef(e.target.value)}
              placeholder="e.g. Bank Session ID / Seller Solicitor Confirmation Letter Ref"
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <label className="flex items-center gap-2 py-1 cursor-pointer">
            <input
              type="checkbox"
              checked={depVerified}
              onChange={(e) => setDepVerified(e.target.checked)}
              className="w-4 h-4 accent-charcoal"
            />
            <span className="font-medium text-charcoal">
              I have verified documented evidence that the seller received these funds
            </span>
          </label>

          <div>
            <label htmlFor="dp-notes" className="block font-semibold uppercase mb-1">
              Notes
            </label>
            <input
              id="dp-notes"
              value={depNotes}
              onChange={(e) => setDepNotes(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          {error && <p className="text-red-700">{error}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => depositDialogRef.current?.close()}
              className="min-h-[42px] px-4 border border-stone uppercase font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-6 bg-charcoal text-offwhite uppercase font-semibold cursor-pointer"
            >
              {busy ? 'Recording...' : 'Save Deposit Receipt'}
            </button>
          </div>
        </form>
      </dialog>

      {/* 3. ISSUE COMMISSION INVOICE DIALOG */}
      <dialog
        ref={invoiceDialogRef}
        aria-labelledby="inv-dlg-title"
        className="w-[min(520px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleIssueInvoice} className="p-6 sm:p-8 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">COMMISSION BILLING</p>
              <h1 id="inv-dlg-title" className="font-editorial text-2xl">
                Issue Commission Invoice
              </h1>
            </div>
            <button
              type="button"
              onClick={() => invoiceDialogRef.current?.close()}
              aria-label="Close invoice dialog"
              className="min-h-[38px] min-w-[38px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label htmlFor="inv-amt" className="block font-semibold uppercase mb-1">
              Invoice Amount (₦ NGN) *
            </label>
            <input
              id="inv-amt"
              type="number"
              required
              value={invAmount}
              onChange={(e) => setInvAmount(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="inv-due" className="block font-semibold uppercase mb-1">
              Due Date
            </label>
            <input
              id="inv-due"
              type="date"
              value={invDueDate}
              onChange={(e) => setInvDueDate(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="inv-notes" className="block font-semibold uppercase mb-1">
              Invoice Notes
            </label>
            <textarea
              id="inv-notes"
              rows={2}
              value={invNotes}
              onChange={(e) => setInvNotes(e.target.value)}
              className="w-full p-3 bg-ivory/60 border border-stone"
            />
          </div>

          {error && <p className="text-red-700">{error}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => invoiceDialogRef.current?.close()}
              className="min-h-[42px] px-4 border border-stone uppercase font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-6 bg-charcoal text-offwhite uppercase font-semibold cursor-pointer"
            >
              {busy ? 'Issuing...' : 'Issue Invoice'}
            </button>
          </div>
        </form>
      </dialog>

      {/* 4. RECORD COMMISSION PAYMENT & CORPORATE ALLOCATIONS DIALOG */}
      <dialog
        ref={paymentDialogRef}
        aria-labelledby="pay-dlg-title"
        className="w-[min(580px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleRecordPayment} className="p-6 sm:p-8 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">COMMISSION SETTLEMENT</p>
              <h1 id="pay-dlg-title" className="font-editorial text-2xl">
                Record Seller Commission Payment
              </h1>
            </div>
            <button
              type="button"
              onClick={() => paymentDialogRef.current?.close()}
              aria-label="Close payment dialog"
              className="min-h-[38px] min-w-[38px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="py-amt" className="block font-semibold uppercase mb-1">
                Commission Paid to Company (₦) *
              </label>
              <input
                id="py-amt"
                type="number"
                required
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="py-date" className="block font-semibold uppercase mb-1">
                Payment Date *
              </label>
              <input
                id="py-date"
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="py-ref" className="block font-semibold uppercase mb-1">
                Corporate Bank Receipt Reference *
              </label>
              <input
                id="py-ref"
                required
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Corporate bank credit reference (no escrow / payment gateway)"
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="py-exp" className="block font-semibold uppercase mb-1">
                Operating Expense Allocation (₦)
              </label>
              <input
                id="py-exp"
                type="number"
                min="0"
                value={payExpenseAlloc}
                onChange={(e) => setPayExpenseAlloc(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="py-tax" className="block font-semibold uppercase mb-1">
                Tax Provision Allocation (₦)
              </label>
              <input
                id="py-tax"
                type="number"
                min="0"
                value={payTaxAlloc}
                onChange={(e) => setPayTaxAlloc(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="py-res" className="block font-semibold uppercase mb-1">
                Company Reserve Allocation (₦)
              </label>
              <input
                id="py-res"
                type="number"
                min="0"
                value={payReserveAlloc}
                onChange={(e) => setPayReserveAlloc(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="py-notes" className="block font-semibold uppercase mb-1">
                Accounting Notes
              </label>
              <input
                id="py-notes"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
              />
            </div>
          </div>

          {error && <p className="text-red-700">{error}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => paymentDialogRef.current?.close()}
              className="min-h-[42px] px-4 border border-stone uppercase font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-6 bg-charcoal text-offwhite uppercase font-semibold cursor-pointer"
            >
              {busy ? 'Recording...' : 'Record Commission Payment'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
