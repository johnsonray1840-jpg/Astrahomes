'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileKey2,
  FilePlus2,
  MessageSquare,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MANDATE_STATUS_LABELS,
  SELLER_DOCUMENT_TYPE_LABELS,
  SELLER_PIPELINE_STAGES,
} from '@/lib/domain/constants';
import { formatDateDisplay, formatNaira } from '@/lib/domain/format';
import type {
  MandateStatus,
  Profile,
  PropertyRecord,
  SellerDocumentType,
  SellerEnquiryRecord,
  SellerMandateRecord,
  SellerPipelineStage,
  SellerRecord,
} from '@/types/domain';
import { CrmNotesModal } from './CrmNotesModal';

export function SellersAndMandatesWorkspace({
  sellerEnquiries,
  sellers,
  mandates,
  properties,
  staffList,
  canEraseData,
}: {
  sellerEnquiries: SellerEnquiryRecord[];
  sellers: SellerRecord[];
  mandates: SellerMandateRecord[];
  properties: PropertyRecord[];
  staffList: Profile[];
  canEraseData: boolean;
}) {
  const router = useRouter();
  const mandateDialogRef = useRef<HTMLDialogElement>(null);
  const docDialogRef = useRef<HTMLDialogElement>(null);

  const [activeTab, setActiveTab] = useState<'submissions' | 'mandates'>('submissions');
  const [crmTarget, setCrmTarget] = useState<SellerEnquiryRecord | null>(null);

  // Mandate dialog state
  const [mSellerId, setMSellerId] = useState(sellers[0]?.id ?? '');
  const [mPropertyId, setMPropertyId] = useState('');
  const [mStatus, setMStatus] = useState<MandateStatus>('pending');
  const [mCommPct, setMCommPct] = useState('10');
  const [mTriggerPct, setMTriggerPct] = useState('30');
  const [mStartDate, setMStartDate] = useState('');
  const [mExpiryDate, setMExpiryDate] = useState('');
  const [mSignedDate, setMSignedDate] = useState('');
  const [mLegalReviewed, setMLegalReviewed] = useState(false);
  const [mNotes, setMNotes] = useState('');
  const [mError, setMError] = useState('');
  const [mSaving, setMSaving] = useState(false);

  // Confidential document upload dialog state
  const [docSellerEnquiry, setDocSellerEnquiry] = useState<SellerEnquiryRecord | null>(null);
  const [docType, setDocType] = useState<SellerDocumentType>('ownership_title');
  const [docError, setDocError] = useState('');
  const [docUploading, setDocUploading] = useState(false);
  const docFileRef = useRef<HTMLInputElement>(null);

  async function handlePipelineChange(
    enq: SellerEnquiryRecord,
    nextStage: SellerPipelineStage,
    nextAssignee: string | null,
    nextPropertyId: string | null
  ) {
    const res = await fetch(`/api/admin/sellers/${enq.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pipeline_stage: nextStage,
        assigned_to: nextAssignee,
        related_property_id: nextPropertyId,
      }),
    });
    if (res.ok) router.refresh();
  }

  async function handleToggleSellerIdentity(seller: SellerRecord) {
    const res = await fetch(`/api/admin/sellers/${seller.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_identity',
        verified: !seller.identity_verified,
        verification_notes: !seller.identity_verified
          ? 'Identity confirmed by administrator'
          : '',
      }),
    });
    if (res.ok) router.refresh();
  }

  async function handleOpenPrivateDocument(docId: string) {
    const res = await fetch(`/api/admin/documents?id=${encodeURIComponent(docId)}`);
    const data = (await res.json()) as { ok?: boolean; signedUrl?: string; error?: string };
    if (res.ok && data.signedUrl) {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.alert(data.error ?? 'Unable to generate signed URL.');
    }
  }

  async function handleSaveMandate(e: React.FormEvent) {
    e.preventDefault();
    setMError('');
    setMSaving(true);
    try {
      const res = await fetch('/api/admin/mandates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: mSellerId,
          property_id: mPropertyId || null,
          mandate_status: mStatus,
          agreed_commission_percentage: Number(mCommPct),
          deposit_trigger_percentage: Number(mTriggerPct),
          mandate_start_date: mStartDate || null,
          mandate_expiry_date: mExpiryDate || null,
          signed_date: mSignedDate || null,
          legal_review_completed: mLegalReviewed,
          notes: mNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setMError(data.error ?? 'Unable to save mandate.');
        return;
      }
      mandateDialogRef.current?.close();
      router.refresh();
    } catch {
      setMError('Network error.');
    } finally {
      setMSaving(false);
    }
  }

  async function handleUploadConfidentialDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!docSellerEnquiry) return;
    const file = docFileRef.current?.files?.[0];
    if (!file) {
      setDocError('Select a PDF or image file.');
      return;
    }

    setDocError('');
    setDocUploading(true);
    const fd = new FormData();
    fd.set('file', file);
    fd.set('document_type', docType);
    fd.set('seller_enquiry_id', docSellerEnquiry.id);
    if (docSellerEnquiry.seller_id) {
      fd.set('seller_id', docSellerEnquiry.seller_id);
    }
    if (docSellerEnquiry.related_property_id) {
      fd.set('property_id', docSellerEnquiry.related_property_id);
    }

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setDocError(data.error ?? 'Upload failed.');
        return;
      }
      if (docFileRef.current) docFileRef.current.value = '';
      docDialogRef.current?.close();
      router.refresh();
    } catch {
      setDocError('Network error.');
    } finally {
      setDocUploading(false);
    }
  }

  async function handleEraseSellerSubmission(enq: SellerEnquiryRecord) {
    if (
      !window.confirm(
        `Execute NDPA personal data erasure for seller submission ${enq.reference_code} (${enq.full_name})?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/sellers/${enq.id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
  }

  const sellersById = new Map(sellers.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">
            PROPERTY SOURCING / SELLER CRM & MANDATES
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Property Owners, Due Diligence & Mandates
          </h1>
          <p className="mt-1 text-xs text-body-muted">
            Seller submissions never automatically publish. Verify ownership, complete due
            diligence, and record a signed mandate first.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMSellerId(sellers[0]?.id ?? '');
            setMError('');
            mandateDialogRef.current?.showModal();
          }}
          disabled={sellers.length === 0}
          className="inline-flex items-center gap-2 min-h-[46px] px-5 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          <span>Record Written Mandate</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone">
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] border-b-2 cursor-pointer ${
            activeTab === 'submissions'
              ? 'border-charcoal text-charcoal'
              : 'border-transparent text-muted hover:text-charcoal'
          }`}
        >
          Owner Submissions ({sellerEnquiries.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mandates')}
          className={`px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] border-b-2 cursor-pointer ${
            activeTab === 'mandates'
              ? 'border-charcoal text-charcoal'
              : 'border-transparent text-muted hover:text-charcoal'
          }`}
        >
          Written Seller Mandates ({mandates.length})
        </button>
      </div>

      {activeTab === 'submissions' ? (
        sellerEnquiries.length === 0 ? (
          <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
            <h2 className="font-editorial text-3xl text-charcoal">No seller submissions yet</h2>
            <p className="text-xs text-body-muted">
              Owner enquiries submitted through Sell With Us appear here for confidential review.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sellerEnquiries.map((enq) => {
              const linkedSeller = enq.seller_id ? sellersById.get(enq.seller_id) : undefined;
              return (
                <article key={enq.id} className="bg-offwhite border border-stone p-6 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-stone/70">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.14em] text-champagne-dark font-semibold mb-1">
                        <span>{enq.reference_code}</span>
                        <span>·</span>
                        <span>{enq.ownership_status.replace(/_/g, ' ')}</span>
                        <span>·</span>
                        <span>Received {formatDateDisplay(enq.created_at)}</span>
                      </div>
                      <h2 className="font-editorial text-3xl text-charcoal">{enq.full_name}</h2>
                      <p className="text-xs text-body-muted">
                        {enq.email} · {enq.phone} (Prefers {enq.preferred_contact_method})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label
                          htmlFor={`sel-stage-${enq.id}`}
                          className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                        >
                          10-Stage Acquisition Pipeline
                        </label>
                        <select
                          id={`sel-stage-${enq.id}`}
                          value={enq.pipeline_stage}
                          onChange={(e) =>
                            handlePipelineChange(
                              enq,
                              e.target.value as SellerPipelineStage,
                              enq.assigned_to,
                              enq.related_property_id
                            )
                          }
                          className="min-h-[40px] px-3 bg-ivory border border-stone text-xs font-medium"
                        >
                          {SELLER_PIPELINE_STAGES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`sel-assign-${enq.id}`}
                          className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                        >
                          Assigned Principal
                        </label>
                        <select
                          id={`sel-assign-${enq.id}`}
                          value={enq.assigned_to ?? ''}
                          onChange={(e) =>
                            handlePipelineChange(
                              enq,
                              enq.pipeline_stage,
                              e.target.value || null,
                              enq.related_property_id
                            )
                          }
                          className="min-h-[40px] px-3 bg-ivory border border-stone text-xs"
                        >
                          <option value="">Unassigned</option>
                          {staffList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.full_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`sel-prop-${enq.id}`}
                          className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                        >
                          Linked Property Record
                        </label>
                        <select
                          id={`sel-prop-${enq.id}`}
                          value={enq.related_property_id ?? ''}
                          onChange={(e) =>
                            handlePipelineChange(
                              enq,
                              enq.pipeline_stage,
                              enq.assigned_to,
                              e.target.value || null
                            )
                          }
                          className="min-h-[40px] px-3 bg-ivory border border-stone text-xs"
                        >
                          <option value="">Not Linked Yet</option>
                          {properties.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.reference_code} — {p.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-ivory/55 border border-stone/70">
                      <span className="text-muted block uppercase text-[0.62rem]">Property</span>
                      <strong className="text-charcoal">
                        {enq.property_category} · {enq.property_location}
                      </strong>
                    </div>
                    <div className="p-3 bg-ivory/55 border border-stone/70">
                      <span className="text-muted block uppercase text-[0.62rem]">
                        Indicative Asking Price
                      </span>
                      <strong className="text-charcoal">
                        {enq.asking_price_ngn ? formatNaira(enq.asking_price_ngn) : 'To discuss'}
                      </strong>
                    </div>
                    <div className="p-3 bg-ivory/55 border border-stone/70">
                      <span className="text-muted block uppercase text-[0.62rem]">
                        Confidential Address
                      </span>
                      <strong className="text-charcoal">{enq.approximate_address}</strong>
                    </div>
                  </div>

                  <div className="text-xs text-body-muted space-y-1.5">
                    <p>{enq.property_description}</p>
                    {enq.supporting_information && (
                      <p>
                        <strong className="text-charcoal">Title / Supporting Info:</strong>{' '}
                        {enq.supporting_information}
                      </p>
                    )}
                  </div>

                  {/* Confidential Vault Attachments */}
                  <div className="p-4 bg-ivory/65 border border-stone space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-charcoal">
                        Confidential Vault Documents ({enq.documents?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDocSellerEnquiry(enq);
                          setDocError('');
                          docDialogRef.current?.showModal();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-offwhite border border-stone text-[0.68rem] font-semibold uppercase cursor-pointer"
                      >
                        <Upload className="w-3 h-3" aria-hidden="true" />
                        <span>Attach Private Document</span>
                      </button>
                    </div>

                    {enq.documents && enq.documents.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {enq.documents.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => handleOpenPrivateDocument(doc.id)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-offwhite border border-champagne/60 text-xs text-charcoal hover:border-charcoal cursor-pointer"
                          >
                            <FileKey2 className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
                            <span>
                              {doc.file_name} ({SELLER_DOCUMENT_TYPE_LABELS[doc.document_type]}) —
                              Open Signed URL
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted">
                        No confidential ownership or mandate documents uploaded yet.
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone/70 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCrmTarget(enq)}
                        className="inline-flex items-center gap-2 min-h-[38px] px-4 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Notes & Contact History</span>
                      </button>

                      {linkedSeller && (
                        <button
                          type="button"
                          onClick={() => handleToggleSellerIdentity(linkedSeller)}
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 border text-xs font-semibold uppercase cursor-pointer ${
                            linkedSeller.identity_verified
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : 'bg-offwhite border-stone text-body-muted'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {linkedSeller.identity_verified
                              ? 'Identity Confirmed'
                              : 'Confirm Owner Identity'}
                          </span>
                        </button>
                      )}
                    </div>

                    {canEraseData && (
                      <button
                        type="button"
                        onClick={() => handleEraseSellerSubmission(enq)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 border border-red-200 text-red-700 text-xs uppercase cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Erase Personal Data</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : mandates.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
          <h2 className="font-editorial text-3xl text-charcoal">No written seller mandates logged</h2>
          <p className="text-xs text-body-muted">
            Record a written seller mandate once due diligence and commercial terms are agreed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mandates.map((m) => (
            <article key={m.id} className="bg-offwhite border border-stone p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone/70">
                <div>
                  <span className="text-[0.68rem] uppercase tracking-[0.14em] text-champagne-dark font-semibold">
                    {m.reference_code}
                  </span>
                  <h2 className="font-editorial text-2xl text-charcoal">
                    {m.seller_name || 'Seller'} — {m.property_title || 'Unlinked Property'}
                  </h2>
                </div>
                <span className="px-3 py-1 bg-ivory border border-stone text-xs font-semibold uppercase">
                  {MANDATE_STATUS_LABELS[m.mandate_status]}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-ivory/50 border border-stone/70">
                  <span className="text-muted block">Agreed Seller Fee</span>
                  <strong className="text-charcoal">{m.agreed_commission_percentage}%</strong>
                </div>
                <div className="p-3 bg-ivory/50 border border-stone/70">
                  <span className="text-muted block">Deposit Trigger</span>
                  <strong className="text-charcoal">
                    &ge; {m.deposit_trigger_percentage}% Received
                  </strong>
                </div>
                <div className="p-3 bg-ivory/50 border border-stone/70">
                  <span className="text-muted block">Mandate Period</span>
                  <strong className="text-charcoal">
                    {m.mandate_start_date || '—'} → {m.mandate_expiry_date || 'Open'}
                  </strong>
                </div>
                <div className="p-3 bg-ivory/50 border border-stone/70">
                  <span className="text-muted block">Legal Review</span>
                  <strong className={m.legal_review_completed ? 'text-emerald-800' : 'text-amber-800'}>
                    {m.legal_review_completed
                      ? 'Legal Wording Reviewed'
                      : 'Pending Legal Counsel Review'}
                  </strong>
                </div>
              </div>
              {m.notes && <p className="text-xs text-body-muted">{m.notes}</p>}
            </article>
          ))}
        </div>
      )}

      {/* RECORD WRITTEN SELLER MANDATE DIALOG */}
      <dialog
        ref={mandateDialogRef}
        aria-labelledby="mandate-dlg-title"
        className="w-[min(640px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleSaveMandate} className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">WRITTEN AUTHORITY</p>
              <h1 id="mandate-dlg-title" className="font-editorial text-3xl">
                Record Seller Mandate
              </h1>
            </div>
            <button
              type="button"
              onClick={() => mandateDialogRef.current?.close()}
              aria-label="Close mandate dialog"
              className="min-h-[40px] min-w-[40px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-300 text-xs text-amber-950">
            <strong>Legal & Regulatory Review Notice:</strong> Have all written seller mandate
            wording and the 10% commission / 30% deposit trigger clause reviewed by Lagos real
            estate legal counsel before commercial execution.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label htmlFor="m-seller" className="block font-semibold uppercase mb-1">
                Seller / Property Owner *
              </label>
              <select
                id="m-seller"
                required
                value={mSellerId}
                onChange={(e) => setMSellerId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="m-prop" className="block font-semibold uppercase mb-1">
                Related Property Listing (Optional)
              </label>
              <select
                id="m-prop"
                value={mPropertyId}
                onChange={(e) => setMPropertyId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="">— Select Property —</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.reference_code} — {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="m-status" className="block font-semibold uppercase mb-1">
                Mandate Status
              </label>
              <select
                id="m-status"
                value={mStatus}
                onChange={(e) => setMStatus(e.target.value as MandateStatus)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                {Object.entries(MANDATE_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="m-signed" className="block font-semibold uppercase mb-1">
                Signed Date
              </label>
              <input
                id="m-signed"
                type="date"
                value={mSignedDate}
                onChange={(e) => setMSignedDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="m-comm" className="block font-semibold uppercase mb-1">
                Agreed Seller Commission (%)
              </label>
              <input
                id="m-comm"
                type="number"
                step="0.5"
                value={mCommPct}
                onChange={(e) => setMCommPct(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="m-trig" className="block font-semibold uppercase mb-1">
                Deposit Payment Trigger (%)
              </label>
              <input
                id="m-trig"
                type="number"
                step="1"
                value={mTriggerPct}
                onChange={(e) => setMTriggerPct(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="m-start" className="block font-semibold uppercase mb-1">
                Mandate Start Date
              </label>
              <input
                id="m-start"
                type="date"
                value={mStartDate}
                onChange={(e) => setMStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="m-exp" className="block font-semibold uppercase mb-1">
                Mandate Expiry Date
              </label>
              <input
                id="m-exp"
                type="date"
                value={mExpiryDate}
                onChange={(e) => setMExpiryDate(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={mLegalReviewed}
                  onChange={(e) => setMLegalReviewed(e.target.checked)}
                  className="w-4 h-4 accent-charcoal"
                />
                <span>Legal counsel has reviewed and approved this mandate wording</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="m-notes" className="block font-semibold uppercase mb-1">
                Mandate Terms & Internal Notes
              </label>
              <textarea
                id="m-notes"
                rows={3}
                value={mNotes}
                onChange={(e) => setMNotes(e.target.value)}
                className="w-full p-3 bg-ivory/60 border border-stone"
              />
            </div>
          </div>

          {mError && <p className="text-xs text-red-700">{mError}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => mandateDialogRef.current?.close()}
              className="min-h-[44px] px-5 border border-stone text-xs font-semibold uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mSaving}
              className="min-h-[44px] px-6 bg-charcoal text-offwhite text-xs font-semibold uppercase cursor-pointer"
            >
              {mSaving ? 'Saving...' : 'Save Mandate'}
            </button>
          </div>
        </form>
      </dialog>

      {/* CONFIDENTIAL PRIVATE VAULT UPLOAD DIALOG */}
      <dialog
        ref={docDialogRef}
        aria-labelledby="doc-vault-title"
        className="w-[min(520px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleUploadConfidentialDoc} className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">PRIVATE VAULT STORAGE</p>
              <h1 id="doc-vault-title" className="font-editorial text-2xl">
                Attach Confidential Seller Document
              </h1>
            </div>
            <button
              type="button"
              onClick={() => docDialogRef.current?.close()}
              aria-label="Close document dialog"
              className="min-h-[40px] min-w-[40px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label htmlFor="dv-type" className="block text-xs font-semibold uppercase mb-1">
              Document Category
            </label>
            <select
              id="dv-type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as SellerDocumentType)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone text-xs"
            >
              {Object.entries(SELLER_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dv-file" className="block text-xs font-semibold uppercase mb-1">
              Select File (PDF, JPEG, PNG, WebP — max 15 MB)
            </label>
            <input
              ref={docFileRef}
              id="dv-file"
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="text-xs file:mr-3 file:py-2 file:px-4 file:border-0 file:bg-charcoal file:text-offwhite file:text-xs file:uppercase file:font-semibold file:cursor-pointer"
            />
          </div>

          {docError && <p className="text-xs text-red-700">{docError}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => docDialogRef.current?.close()}
              className="min-h-[42px] px-4 border border-stone text-xs uppercase font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={docUploading}
              className="min-h-[42px] px-6 bg-charcoal text-offwhite text-xs uppercase font-semibold cursor-pointer"
            >
              {docUploading ? 'Encrypting & Storing...' : 'Upload to Private Vault'}
            </button>
          </div>
        </form>
      </dialog>

      {crmTarget && (
        <CrmNotesModal
          entityType="seller_enquiry"
          entityId={crmTarget.id}
          entityLabel={`${crmTarget.full_name} (${crmTarget.reference_code})`}
          onClose={() => setCrmTarget(null)}
        />
      )}
    </div>
  );
}
