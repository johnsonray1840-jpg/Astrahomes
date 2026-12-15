'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';

export function ContactConsultationForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [referenceCode, setReferenceCode] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const fd = new FormData(e.currentTarget);
    const payload = {
      full_name: String(fd.get('full_name') ?? ''),
      email: String(fd.get('email') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      enquiry_topic: String(fd.get('enquiry_topic') ?? 'private_acquisition_consultation'),
      preferred_contact_method: String(fd.get('preferred_contact_method') ?? 'whatsapp'),
      message: String(fd.get('message') ?? ''),
      privacy_consent: fd.get('privacy_consent') === 'on',
      honeypot: String(fd.get('office_fax') ?? ''),
    };

    try {
      const res = await fetch('/api/public/contact', {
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
        setError(data.error ?? 'Unable to submit consultation message.');
      } else {
        setReferenceCode(data.referenceCode ?? 'AH-RECORDED');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (referenceCode) {
    return (
      <div role="status" aria-live="polite" className="bg-offwhite border border-stone p-8 sm:p-10 space-y-5">
        <CheckCircle2 className="w-9 h-9 text-champagne-dark" aria-hidden="true" />
        <h2 className="font-editorial text-3xl sm:text-4xl">Consultation Request Received</h2>
        <p className="text-sm text-body-muted leading-relaxed">
          Your enquiry has been logged under reference{' '}
          <strong className="text-charcoal">{referenceCode}</strong>. A founder or property advisor
          will respond via your preferred channel.
        </p>
        <button
          type="button"
          onClick={() => setReferenceCode('')}
          className="min-h-[48px] px-6 border border-stone text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-offwhite border border-stone p-6 sm:p-10 space-y-5">
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="contact-hp">Office Fax</label>
        <input id="contact-hp" name="office_fax" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Full Name *
          </label>
          <input
            id="contact-name"
            name="full_name"
            type="text"
            required
            autoComplete="name"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Email Address *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Nigerian Telephone *
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="+234..."
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
          />
        </div>
        <div>
          <label htmlFor="contact-topic" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Consultation Topic *
          </label>
          <select
            id="contact-topic"
            name="enquiry_topic"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
          >
            <option value="private_acquisition_consultation">Private Acquisition Consultation</option>
            <option value="property_owner_representation">Property Owner Representation</option>
            <option value="commercial_advisory">Commercial Property Advisory</option>
            <option value="general_enquiry">General Brokerage Enquiry</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="contact-pref" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
          Preferred Contact Channel
        </label>
        <select
          id="contact-pref"
          name="preferred_contact_method"
          className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
        >
          <option value="whatsapp">WhatsApp</option>
          <option value="phone">Telephone Call</option>
          <option value="email">Email</option>
        </select>
      </div>

      <div>
        <label htmlFor="contact-msg" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
          Message / Consultation Brief *
        </label>
        <textarea
          id="contact-msg"
          name="message"
          rows={4}
          required
          minLength={10}
          placeholder="How may our advisory team assist you?"
          className="w-full p-4 bg-ivory/55 border border-stone text-charcoal"
        />
      </div>

      <div className="flex items-start gap-3">
        <input
          id="contact-consent"
          name="privacy_consent"
          type="checkbox"
          required
          className="mt-1 w-4 h-4 accent-charcoal"
        />
        <label htmlFor="contact-consent" className="text-xs text-body-muted leading-relaxed">
          I consent to Astra Homes responding to this enquiry in accordance with the{' '}
          <Link href="/privacy" className="underline text-charcoal">
            Privacy Notice
          </Link>
          . *
        </label>
      </div>

      {error && (
        <p role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center gap-3 min-h-[50px] px-8 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors disabled:opacity-60 cursor-pointer"
      >
        <span>{submitting ? 'Sending...' : 'Request Consultation'}</span>
        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </form>
  );
}
