'use client';

import { useRef, useState } from 'react';
import { Calendar, CheckCircle2, X } from 'lucide-react';

export function InspectionRequestModal({
  propertyId,
  propertyTitle,
  propertyReference,
}: {
  propertyId: string;
  propertyTitle: string;
  propertyReference: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [referenceCode, setReferenceCode] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    const fd = new FormData(event.currentTarget);
    const payload = {
      property_id: propertyId,
      client_name: String(fd.get('client_name') ?? ''),
      client_email: String(fd.get('client_email') ?? ''),
      client_phone: String(fd.get('client_phone') ?? ''),
      preferred_date: String(fd.get('preferred_date') ?? ''),
      notes: String(fd.get('notes') ?? ''),
      privacy_consent: fd.get('privacy_consent') === 'on',
      honeypot: String(fd.get('website_url') ?? ''),
    };

    try {
      const res = await fetch('/api/public/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error ?? 'Unable to submit inspection request.');
      } else {
        setReferenceCode(data.referenceCode ?? 'CONFIRMED');
      }
    } catch {
      setErrorMessage('Network connection interrupted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMessage('');
          dialogRef.current?.showModal();
        }}
        className="w-full inline-flex items-center justify-center gap-3 min-h-[52px] px-6 py-3.5 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
      >
        <Calendar className="w-4 h-4" aria-hidden="true" />
        <span>Request Private Inspection</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="inspection-modal-title"
        className="w-[min(580px,94dvw)] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark mb-1">
                PRIVATE VIEWING · {propertyReference}
              </p>
              <h1 id="inspection-modal-title" className="font-editorial text-3xl leading-tight">
                Schedule Inspection
              </h1>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close inspection dialog"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] border border-stone text-charcoal hover:border-charcoal cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {referenceCode ? (
            <div className="py-8 space-y-4" role="status" aria-live="polite">
              <CheckCircle2 className="w-10 h-10 text-champagne-dark" aria-hidden="true" />
              <h2 className="font-editorial text-3xl">Inspection Request Logged</h2>
              <p className="text-sm text-body-muted leading-relaxed">
                Your private viewing request for <strong>{propertyTitle}</strong> has been recorded
                under reference <strong className="text-charcoal">{referenceCode}</strong>. An Astra
                Homes advisor will confirm the appointment schedule directly with you.
              </p>
              <button
                type="button"
                onClick={() => {
                  setReferenceCode('');
                  dialogRef.current?.close();
                }}
                className="inline-flex items-center justify-center min-h-[48px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="visually-hidden" aria-hidden="true">
                <label htmlFor="insp-website-hp">Leave blank</label>
                <input
                  id="insp-website-hp"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div>
                <label htmlFor="insp-name" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                  Full Name *
                </label>
                <input
                  id="insp-name"
                  name="client_name"
                  type="text"
                  required
                  autoFocus
                  autoComplete="name"
                  className="w-full min-h-[48px] px-3.5 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="insp-email" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="insp-email"
                    name="client_email"
                    type="email"
                    required
                    autoComplete="email"
                    className="w-full min-h-[48px] px-3.5 bg-ivory/60 border border-stone text-charcoal"
                  />
                </div>
                <div>
                  <label htmlFor="insp-phone" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                    Nigerian Telephone *
                  </label>
                  <input
                    id="insp-phone"
                    name="client_phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="+234..."
                    className="w-full min-h-[48px] px-3.5 bg-ivory/60 border border-stone text-charcoal"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="insp-date" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                  Preferred Viewing Date & Time *
                </label>
                <input
                  id="insp-date"
                  name="preferred_date"
                  type="datetime-local"
                  required
                  className="w-full min-h-[48px] px-3.5 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>

              <div>
                <label htmlFor="insp-notes" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                  Viewing Notes (Optional)
                </label>
                <textarea
                  id="insp-notes"
                  name="notes"
                  rows={3}
                  placeholder="Any specific questions or preferred time window..."
                  className="w-full p-3.5 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>

              <div className="flex items-start gap-3 pt-1">
                <input
                  id="insp-consent"
                  name="privacy_consent"
                  type="checkbox"
                  required
                  className="mt-1 w-4 h-4 accent-charcoal"
                />
                <label htmlFor="insp-consent" className="text-xs text-body-muted leading-relaxed">
                  I consent to Astra Homes contacting me to arrange this private viewing in
                  accordance with the Privacy Notice. *
                </label>
              </div>

              {errorMessage && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                  {errorMessage}
                </p>
              )}

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="min-h-[48px] px-5 border border-stone text-xs font-semibold tracking-[0.14em] uppercase text-body-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[48px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Viewing Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
