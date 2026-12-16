'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, MessageSquare, Trash2, X } from 'lucide-react';
import {
  BUYER_PIPELINE_STAGES,
  BUYER_TIMELINE_LABELS,
} from '@/lib/domain/constants';
import { formatDateDisplay, formatNaira } from '@/lib/domain/format';
import type {
  BuyerEnquiryRecord,
  BuyerPipelineStage,
  Profile,
} from '@/types/domain';
import { CrmNotesModal } from './CrmNotesModal';

export function BuyersCrmWorkspace({
  enquiries,
  staffList,
  canEraseData,
}: {
  enquiries: BuyerEnquiryRecord[];
  staffList: Profile[];
  canEraseData: boolean;
}) {
  const router = useRouter();
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [stageFilter, setStageFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [activeCrmTarget, setActiveCrmTarget] = useState<BuyerEnquiryRecord | null>(null);
  const [editTarget, setEditTarget] = useState<BuyerEnquiryRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  function openCorrectionModal(enquiry: BuyerEnquiryRecord) {
    setEditTarget(enquiry);
    setEditName(enquiry.full_name);
    setEditEmail(enquiry.email);
    setEditPhone(enquiry.phone);
    setEditError('');
    editDialogRef.current?.showModal();
  }

  async function handleSaveCorrection(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');
    setEditSaving(true);
    try {
      const res = await fetch(`/api/admin/buyers/${editTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'correct_personal_data',
          full_name: editName,
          email: editEmail,
          phone: editPhone,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setEditError(data.error ?? 'Unable to save correction.');
        return;
      }
      editDialogRef.current?.close();
      router.refresh();
    } catch {
      setEditError('Network error.');
    } finally {
      setEditSaving(false);
    }
  }

  async function handlePipelineChange(
    enquiry: BuyerEnquiryRecord,
    nextStage: BuyerPipelineStage,
    nextAssignee: string | null
  ) {
    const res = await fetch(`/api/admin/buyers/${enquiry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pipeline_stage: nextStage,
        assigned_to: nextAssignee,
      }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  async function handleErase(enquiry: BuyerEnquiryRecord) {
    if (
      !window.confirm(
        `Execute NDPA personal data deletion for ${enquiry.full_name} (${enquiry.reference_code})? This permanently erases the buyer record and notes.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/buyers/${enquiry.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.refresh();
    }
  }

  const filtered = enquiries.filter((item) => {
    const matchStage = stageFilter === 'all' || item.pipeline_stage === stageFilter;
    const matchSearch =
      !search.trim() ||
      `${item.full_name} ${item.reference_code} ${item.email} ${item.preferred_locations.join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase().trim());
    return matchStage && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone">
        <p className="eyebrow-label text-champagne-dark mb-1">CLIENT RELATIONS / BUYER CRM</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
          Private Buyer Enquiries & Sales Pipeline
        </h1>
        <p className="mt-1 text-xs text-body-muted">
          Track qualified buyer briefs from first enquiry through matching, inspection, offer, and
          negotiation.
        </p>
      </div>

      <div className="bg-offwhite border border-stone p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by buyer name, reference, email, or location..."
          aria-label="Search buyer enquiries"
          className="flex-1 min-h-[44px] px-3.5 bg-ivory/60 border border-stone text-sm"
        />
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          aria-label="Filter buyer pipeline stage"
          className="min-h-[44px] px-3.5 bg-ivory/60 border border-stone text-sm"
        >
          <option value="all">All Pipeline Stages ({enquiries.length})</option>
          {BUYER_PIPELINE_STAGES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
          <h2 className="font-editorial text-3xl text-charcoal">No buyer enquiries found</h2>
          <p className="text-xs text-body-muted">
            Submissions from the public Private Property Brief appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article key={item.id} className="bg-offwhite border border-stone p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-stone/70">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.14em] text-champagne-dark font-semibold mb-1">
                    <span>{item.reference_code}</span>
                    <span>·</span>
                    <span>Received {formatDateDisplay(item.created_at)}</span>
                    <span>·</span>
                    <span>Prefers {item.preferred_contact_method}</span>
                  </div>
                  <h2 className="font-editorial text-3xl text-charcoal">{item.full_name}</h2>
                  <p className="text-xs text-body-muted mt-0.5">
                    {item.email} · {item.phone}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label
                      htmlFor={`stage-${item.id}`}
                      className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                    >
                      Sales Pipeline Stage
                    </label>
                    <select
                      id={`stage-${item.id}`}
                      value={item.pipeline_stage}
                      onChange={(e) =>
                        handlePipelineChange(
                          item,
                          e.target.value as BuyerPipelineStage,
                          item.assigned_to
                        )
                      }
                      className="min-h-[40px] px-3 bg-ivory border border-stone text-xs font-medium"
                    >
                      {BUYER_PIPELINE_STAGES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`assign-${item.id}`}
                      className="block text-[0.62rem] uppercase tracking-[0.12em] text-muted mb-1"
                    >
                      Assigned Advisor
                    </label>
                    <select
                      id={`assign-${item.id}`}
                      value={item.assigned_to ?? ''}
                      onChange={(e) =>
                        handlePipelineChange(
                          item,
                          item.pipeline_stage,
                          e.target.value || null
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
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-ivory/55 border border-stone/70">
                  <span className="text-muted block uppercase text-[0.62rem]">Category</span>
                  <strong className="text-charcoal">{item.property_category}</strong>
                </div>
                <div className="p-3 bg-ivory/55 border border-stone/70">
                  <span className="text-muted block uppercase text-[0.62rem]">Budget Range</span>
                  <strong className="text-charcoal">
                    {item.min_budget_ngn || item.max_budget_ngn
                      ? `${item.min_budget_ngn ? formatNaira(item.min_budget_ngn) : 'Any'} – ${
                          item.max_budget_ngn ? formatNaira(item.max_budget_ngn) : 'Open'
                        }`
                      : 'Private discussion'}
                  </strong>
                </div>
                <div className="p-3 bg-ivory/55 border border-stone/70">
                  <span className="text-muted block uppercase text-[0.62rem]">Timeline</span>
                  <strong className="text-charcoal">
                    {BUYER_TIMELINE_LABELS[item.timeline] ?? item.timeline}
                  </strong>
                </div>
                <div className="p-3 bg-ivory/55 border border-stone/70">
                  <span className="text-muted block uppercase text-[0.62rem]">Specs</span>
                  <strong className="text-charcoal">
                    {item.bedrooms ? `${item.bedrooms} Bed ` : ''}
                    {item.bathrooms ? `· ${item.bathrooms} Bath ` : ''}
                    {item.land_size_sqm ? `· ${item.land_size_sqm} sqm` : ''}
                    {!item.bedrooms && !item.bathrooms && !item.land_size_sqm ? 'Flexible' : ''}
                  </strong>
                </div>
              </div>

              <div className="text-xs text-body-muted space-y-1.5">
                <p>
                  <strong className="text-charcoal">Preferred Locations:</strong>{' '}
                  {item.preferred_locations.join(', ')}
                </p>
                {item.preferred_amenities.length > 0 && (
                  <p>
                    <strong className="text-charcoal">Desired Amenities:</strong>{' '}
                    {item.preferred_amenities.join(', ')}
                  </p>
                )}
                {item.architectural_preferences && (
                  <p>
                    <strong className="text-charcoal">Architectural Style:</strong>{' '}
                    {item.architectural_preferences}
                  </p>
                )}
                {item.ideal_property_brief && (
                  <p className="p-3 bg-ivory/50 border-l-2 border-champagne text-charcoal">
                    {item.ideal_property_brief}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-stone/70 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveCrmTarget(item)}
                  className="inline-flex items-center gap-2 min-h-[38px] px-4 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Internal Notes & Follow-Ups</span>
                </button>

                {canEraseData && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openCorrectionModal(item)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 border border-stone text-charcoal text-xs uppercase tracking-[0.1em] hover:border-charcoal cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Correct Contact</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleErase(item)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 border border-red-200 text-red-700 text-xs uppercase tracking-[0.1em] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Erase Personal Data</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {activeCrmTarget && (
        <CrmNotesModal
          entityType="buyer_enquiry"
          entityId={activeCrmTarget.id}
          entityLabel={`${activeCrmTarget.full_name} (${activeCrmTarget.reference_code})`}
          onClose={() => setActiveCrmTarget(null)}
        />
      )}

      <dialog
        ref={editDialogRef}
        aria-labelledby="buyer-correct-title"
        className="w-[min(500px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleSaveCorrection} className="p-6 sm:p-8 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">
                NDPA DATA CORRECTION · {editTarget?.reference_code}
              </p>
              <h1 id="buyer-correct-title" className="font-editorial text-2xl">
                Correct Buyer Contact Details
              </h1>
            </div>
            <button
              type="button"
              onClick={() => editDialogRef.current?.close()}
              aria-label="Close correction dialog"
              className="min-h-[38px] min-w-[38px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div>
            <label htmlFor="bc-name" className="block font-semibold uppercase mb-1">
              Full Name *
            </label>
            <input
              id="bc-name"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div>
            <label htmlFor="bc-email" className="block font-semibold uppercase mb-1">
              Email Address *
            </label>
            <input
              id="bc-email"
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div>
            <label htmlFor="bc-phone" className="block font-semibold uppercase mb-1">
              Telephone *
            </label>
            <input
              id="bc-phone"
              required
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          {editError && <p className="text-red-700">{editError}</p>}
          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => editDialogRef.current?.close()}
              className="min-h-[42px] px-4 border border-stone uppercase font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="min-h-[42px] px-5 bg-charcoal text-offwhite uppercase font-semibold cursor-pointer"
            >
              {editSaving ? 'Saving...' : 'Save Correction'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
