'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageSquarePlus, X } from 'lucide-react';
import { formatDateTimeDisplay } from '@/lib/domain/format';
import type { CrmActivityRecord, CrmNoteRecord } from '@/types/domain';

export function CrmNotesModal({
  entityType,
  entityId,
  entityLabel,
  onClose,
}: {
  entityType: 'buyer_enquiry' | 'seller_enquiry';
  entityId: string;
  entityLabel: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [notes, setNotes] = useState<CrmNoteRecord[]>([]);
  const [activities, setActivities] = useState<CrmActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState('');
  const [activityText, setActivityText] = useState('');
  const [activityDue, setActivityDue] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadHistory() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/crm?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`
      );
      const data = (await res.json()) as {
        notes?: CrmNoteRecord[];
        activities?: CrmActivityRecord[];
      };
      setNotes(data.notes ?? []);
      setActivities(data.activities ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSaving(true);
    await fetch('/api/admin/crm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'note',
        entity_type: entityType,
        entity_id: entityId,
        note: noteText,
      }),
    });
    setNoteText('');
    setSaving(false);
    await loadHistory();
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!activityText.trim()) return;
    setSaving(true);
    await fetch('/api/admin/crm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'activity',
        entity_type: entityType,
        entity_id: entityId,
        activity_type: 'follow_up',
        summary: activityText,
        due_at: activityDue || null,
      }),
    });
    setActivityText('');
    setActivityDue('');
    setSaving(false);
    await loadHistory();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="crm-modal-title"
      onClose={onClose}
      className="w-[min(740px,95dvw)] max-h-[90dvh] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
    >
      <div className="p-6 sm:p-8 max-h-[90dvh] overflow-y-auto space-y-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone">
          <div>
            <p className="eyebrow-label text-champagne-dark">
              STRICTLY INTERNAL CRM NOTES & FOLLOW-UPS
            </p>
            <h1 id="crm-modal-title" className="font-editorial text-3xl">
              {entityLabel}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close CRM timeline"
            className="min-h-[42px] min-w-[42px] inline-grid place-items-center border border-stone cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={handleAddNote} className="p-4 bg-ivory border border-stone space-y-3">
            <label htmlFor="crm-note-input" className="block text-xs font-semibold uppercase tracking-[0.08em]">
              Add Private Internal Note
            </label>
            <textarea
              id="crm-note-input"
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Confidential qualification note (never exposed publicly)..."
              className="w-full p-3 bg-offwhite border border-stone text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Note</span>
            </button>
          </form>

          <form onSubmit={handleAddActivity} className="p-4 bg-ivory border border-stone space-y-3">
            <label htmlFor="crm-act-input" className="block text-xs font-semibold uppercase tracking-[0.08em]">
              Record Follow-Up / Call Activity
            </label>
            <input
              id="crm-act-input"
              value={activityText}
              onChange={(e) => setActivityText(e.target.value)}
              placeholder="e.g. Spoke via WhatsApp; sent Ikoyi shortlist"
              className="w-full min-h-[40px] px-3 bg-offwhite border border-stone text-xs"
            />
            <input
              type="datetime-local"
              value={activityDue}
              onChange={(e) => setActivityDue(e.target.value)}
              aria-label="Next follow-up date"
              className="w-full min-h-[40px] px-3 bg-offwhite border border-stone text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[38px] px-4 border border-charcoal text-charcoal text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              Log Activity
            </button>
          </form>
        </div>

        {loading ? (
          <p className="text-xs text-muted">Loading CRM history...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-2.5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-muted">
                Internal Notes ({notes.length})
              </h2>
              {notes.length === 0 ? (
                <p className="p-4 bg-ivory/50 text-muted">No internal notes recorded yet.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="p-3.5 bg-ivory/65 border border-stone space-y-1">
                    <p className="text-charcoal leading-relaxed">{n.note}</p>
                    <p className="text-[0.68rem] text-muted">
                      {n.author_name} · {formatDateTimeDisplay(n.created_at)}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-muted">
                Activity & Pipeline Log ({activities.length})
              </h2>
              {activities.length === 0 ? (
                <p className="p-4 bg-ivory/50 text-muted">No follow-up events yet.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="p-3.5 bg-ivory/65 border border-stone space-y-1">
                    <p className="text-charcoal font-medium">{a.summary}</p>
                    {a.due_at && (
                      <p className="text-champagne-dark">
                        Next follow-up: {formatDateTimeDisplay(a.due_at)}
                      </p>
                    )}
                    <p className="text-[0.68rem] text-muted">
                      {a.actor_name} · {formatDateTimeDisplay(a.created_at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
