'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Edit3, X } from 'lucide-react';
import { INSPECTION_STATUS_LABELS } from '@/lib/domain/constants';
import { formatDateTimeDisplay } from '@/lib/domain/format';
import type {
  AttendanceStatus,
  BuyerEnquiryRecord,
  InspectionRecord,
  InspectionStatus,
  Profile,
  PropertyRecord,
} from '@/types/domain';

export function InspectionsWorkspace({
  inspections,
  properties,
  buyers,
  staffList,
}: {
  inspections: InspectionRecord[];
  properties: PropertyRecord[];
  buyers: BuyerEnquiryRecord[];
  staffList: Profile[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? '');
  const [buyerEnquiryId, setBuyerEnquiryId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [status, setStatus] = useState<InspectionStatus>('scheduled');
  const [attendance, setAttendance] = useState<AttendanceStatus>('pending');
  const [notes, setNotes] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditingId(undefined);
    setPropertyId(properties[0]?.id ?? '');
    setBuyerEnquiryId('');
    setClientName('');
    setClientEmail('');
    setClientPhone('');
    setScheduledAt('');
    setAssignedTo('');
    setStatus('scheduled');
    setAttendance('pending');
    setNotes('');
    setNextSteps('');
    setError('');
    dialogRef.current?.showModal();
  }

  function openEdit(insp: InspectionRecord) {
    setEditingId(insp.id);
    setPropertyId(insp.property_id);
    setBuyerEnquiryId(insp.buyer_enquiry_id ?? '');
    setClientName(insp.client_name);
    setClientEmail(insp.client_email);
    setClientPhone(insp.client_phone);
    setScheduledAt(insp.scheduled_at.slice(0, 16));
    setAssignedTo(insp.assigned_to ?? '');
    setStatus(insp.status);
    setAttendance(insp.attendance_status);
    setNotes(insp.inspection_notes);
    setNextSteps(insp.next_steps);
    setError('');
    dialogRef.current?.showModal();
  }

  function handleBuyerPrefill(selectedBuyerId: string) {
    setBuyerEnquiryId(selectedBuyerId);
    const found = buyers.find((b) => b.id === selectedBuyerId);
    if (found) {
      setClientName(found.full_name);
      setClientEmail(found.email);
      setClientPhone(found.phone);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inspection_id: editingId,
          property_id: propertyId,
          buyer_enquiry_id: buyerEnquiryId || null,
          client_name: clientName,
          client_email: clientEmail,
          client_phone: clientPhone,
          scheduled_at: scheduledAt,
          assigned_to: assignedTo || null,
          status,
          attendance_status: attendance,
          inspection_notes: notes,
          next_steps: nextSteps,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to save inspection.');
        return;
      }
      dialogRef.current?.close();
      router.refresh();
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">FIELD ADVISORY / INSPECTIONS</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Property Inspection Schedule
          </h1>
          <p className="mt-1 text-xs text-body-muted">
            Coordinate private accompanied tours, confirm attendance, and log negotiation next
            steps.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          disabled={properties.length === 0}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.15em] disabled:opacity-50 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Schedule Inspection</span>
        </button>
      </div>

      {properties.length === 0 && (
        <div className="p-4 bg-ivory-deep border border-stone text-xs text-body-muted">
          Create a property record in <strong>Properties</strong> first before scheduling an
          accompanied viewing.
        </div>
      )}

      {inspections.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
          <h2 className="font-editorial text-3xl text-charcoal">No inspections recorded yet</h2>
          <p className="text-xs text-body-muted">
            Public inspection requests and administrator-scheduled tours appear here.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Scheduled property inspections"
          className="astra-table-region bg-offwhite border border-stone"
        >
          <table className="astra-data-table stack-mobile text-left text-xs">
            <caption className="visually-hidden">Property inspections schedule</caption>
            <thead className="bg-ivory-deep border-b border-stone text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th scope="col" className="p-4">Date & Reference</th>
                <th scope="col" className="p-4">Property</th>
                <th scope="col" className="p-4">Prospective Buyer</th>
                <th scope="col" className="p-4">Assigned Team</th>
                <th scope="col" className="p-4">Status & Attendance</th>
                <th scope="col" className="p-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone/70">
              {inspections.map((insp) => (
                <tr key={insp.id} className="hover:bg-ivory/40">
                  <td data-label="Date & Reference" className="p-4">
                    <p className="font-semibold text-charcoal">
                      {formatDateTimeDisplay(insp.scheduled_at)}
                    </p>
                    <p className="text-[0.68rem] text-muted">{insp.reference_code}</p>
                  </td>
                  <td data-label="Property" className="p-4">
                    <p className="font-medium text-charcoal">{insp.property_title}</p>
                    <p className="text-muted">{insp.property_reference}</p>
                  </td>
                  <td data-label="Prospective Buyer" className="p-4">
                    <p className="font-medium text-charcoal">{insp.client_name}</p>
                    <p className="text-muted">
                      {insp.client_phone} · {insp.client_email}
                    </p>
                  </td>
                  <td data-label="Assigned Team" className="p-4 text-charcoal">
                    {insp.assigned_to_name || 'Unassigned'}
                  </td>
                  <td data-label="Status & Attendance" className="p-4">
                    <span className="inline-block px-2 py-0.5 bg-ivory border border-stone uppercase text-[0.65rem] font-semibold">
                      {INSPECTION_STATUS_LABELS[insp.status]}
                    </span>
                    <span className="block text-[0.68rem] text-muted mt-1">
                      Attendance: {insp.attendance_status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td data-label="Manage" className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(insp)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-stone hover:border-charcoal text-charcoal cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Update</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SCHEDULE / EDIT INSPECTION DIALOG */}
      <dialog
        ref={dialogRef}
        aria-labelledby="insp-dlg-title"
        className="w-[min(640px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleSave} className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">PRIVATE VIEWING COORDINATION</p>
              <h1 id="insp-dlg-title" className="font-editorial text-3xl">
                {editingId ? 'Update Inspection Record' : 'Schedule Property Inspection'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close inspection dialog"
              className="min-h-[40px] min-w-[40px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label htmlFor="i-prop" className="block font-semibold uppercase mb-1">
                Property *
              </label>
              <select
                id="i-prop"
                required
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.reference_code} — {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="i-buyer" className="block font-semibold uppercase mb-1">
                Link to Buyer CRM Record (Optional)
              </label>
              <select
                id="i-buyer"
                value={buyerEnquiryId}
                onChange={(e) => handleBuyerPrefill(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="">— Manual / Unlinked Buyer —</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.reference_code} — {b.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="i-cname" className="block font-semibold uppercase mb-1">
                Buyer Name *
              </label>
              <input
                id="i-cname"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="i-cphone" className="block font-semibold uppercase mb-1">
                Buyer Telephone *
              </label>
              <input
                id="i-cphone"
                required
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="i-cemail" className="block font-semibold uppercase mb-1">
                Buyer Email *
              </label>
              <input
                id="i-cemail"
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="i-dt" className="block font-semibold uppercase mb-1">
                Date & Time *
              </label>
              <input
                id="i-dt"
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="i-staff" className="block font-semibold uppercase mb-1">
                Assigned Team Member
              </label>
              <select
                id="i-staff"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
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
              <label htmlFor="i-status" className="block font-semibold uppercase mb-1">
                Inspection Status
              </label>
              <select
                id="i-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as InspectionStatus)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                {Object.entries(INSPECTION_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="i-att" className="block font-semibold uppercase mb-1">
                Attendance Outcome
              </label>
              <select
                id="i-att"
                value={attendance}
                onChange={(e) => setAttendance(e.target.value as AttendanceStatus)}
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="pending">Pending</option>
                <option value="attended">Attended</option>
                <option value="did_not_attend">Did Not Attend</option>
                <option value="rescheduled">Rescheduled</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="i-notes" className="block font-semibold uppercase mb-1">
                Inspection Notes
              </label>
              <textarea
                id="i-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="i-next" className="block font-semibold uppercase mb-1">
                Agreed Next Steps
              </label>
              <input
                id="i-next"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="e.g. Send draft offer letter / arrange second viewing with spouse"
                className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-700">{error}</p>}

          <div className="pt-3 border-t border-stone flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-[44px] px-5 border border-stone text-xs font-semibold uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 bg-charcoal text-offwhite text-xs font-semibold uppercase cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Inspection'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
