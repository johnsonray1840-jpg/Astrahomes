'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpRight, CheckCircle2, Lock, Upload } from 'lucide-react';
import {
  sellerEnquirySchema,
  type SellerEnquiryInput,
} from '@/lib/validation/schemas';
import { PROPERTY_SUBCATEGORIES } from '@/lib/domain/constants';
import type { LocationRecord } from '@/types/domain';

export function SellerRepresentationForm({ locations }: { locations: LocationRecord[] }) {
  const [serverError, setServerError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SellerEnquiryInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(sellerEnquirySchema) as any,
    mode: 'onBlur',
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      property_category: 'Detached Duplex',
      property_location: locations[0]?.name ?? 'Old Ikoyi',
      approximate_address: '',
      asking_price_ngn: null,
      property_description: '',
      ownership_status: 'owner',
      preferred_contact_method: 'phone',
      supporting_information: '',
      consent_to_contact: undefined as unknown as true,
      honeypot: '',
      turnstile_token: '',
    },
  });

  async function onSubmit(values: SellerEnquiryInput) {
    setServerError('');

    const formData = new FormData();
    formData.set('full_name', values.full_name);
    formData.set('email', values.email);
    formData.set('phone', values.phone);
    formData.set('property_category', values.property_category);
    formData.set('property_location', values.property_location);
    formData.set('approximate_address', values.approximate_address);
    if (values.asking_price_ngn !== null) {
      formData.set('asking_price_ngn', String(values.asking_price_ngn));
    }
    formData.set('property_description', values.property_description);
    formData.set('ownership_status', values.ownership_status);
    formData.set('preferred_contact_method', values.preferred_contact_method);
    formData.set('supporting_information', values.supporting_information);
    formData.set('consent_to_contact', 'true');
    formData.set('honeypot', values.honeypot ?? '');

    for (const file of selectedFiles) {
      formData.append('documents', file);
    }

    try {
      const response = await fetch('/api/public/seller-enquiries', {
        method: 'POST',
        body: formData,
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        referenceCode?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok) {
        setServerError(payload.error ?? 'Unable to record property owner submission.');
        return;
      }
      setSubmittedRef(payload.referenceCode ?? 'AH-SEL-RECORDED');
      setSelectedFiles([]);
      reset();
    } catch {
      setServerError('Network interruption while submitting property details. Please try again.');
    }
  }

  if (submittedRef) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-offwhite border border-stone p-8 sm:p-12 space-y-6"
      >
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-ivory border border-champagne/50 text-xs font-semibold tracking-[0.16em] uppercase text-charcoal">
          <CheckCircle2 className="w-4 h-4 text-champagne-dark" aria-hidden="true" />
          <span>Property Submission Logged</span>
        </div>

        <h2 className="font-editorial text-4xl sm:text-5xl leading-tight text-charcoal">
          Thank you. Your submission is <em className="italic">awaiting due diligence review.</em>
        </h2>

        <div className="p-5 bg-ivory border border-stone">
          <p className="eyebrow-label text-muted mb-1">Owner Submission Reference</p>
          <p className="font-editorial text-3xl text-charcoal font-medium" data-testid="seller-enquiry-reference">
            {submittedRef}
          </p>
        </div>

        <div className="space-y-3 text-sm text-body-muted leading-relaxed">
          <p>
            <strong>Clear Next Steps:</strong>
          </p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Our Property Advisory & Client Relations co-founder reviews your submission privately.
            </li>
            <li>
              We arrange an introductory conversation and preliminary property inspection.
            </li>
            <li>
              Ownership/authority documentation and title records undergo verification.
            </li>
            <li>
              A formal written seller mandate is agreed and signed before any photography or public
              listing takes place.
            </li>
          </ol>
        </div>

        <button
          type="button"
          onClick={() => setSubmittedRef('')}
          className="inline-flex items-center justify-center min-h-[48px] px-6 border border-stone text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:border-charcoal cursor-pointer"
        >
          Submit Another Property
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-offwhite border border-stone p-6 sm:p-10 space-y-6"
    >
      <div className="pb-5 border-b border-stone flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow-label text-champagne-dark">PROPERTY OWNER BRIEF</span>
        <span className="text-xs text-muted">SALES REPRESENTATION ONLY · LAGOS</span>
      </div>

      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="seller-hp-field">Company Registry URL</label>
        <input
          id="seller-hp-field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('honeypot')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="seller-name" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Full Name *
          </label>
          <input
            id="seller-name"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errors.full_name)}
            placeholder="Property owner or representative name"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('full_name')}
          />
          {errors.full_name && (
            <p className="mt-1.5 text-xs text-red-700">{errors.full_name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="seller-email" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Email Address *
          </label>
          <input
            id="seller-email"
            type="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(errors.email)}
            placeholder="name@domain.com"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('email')}
          />
          {errors.email && <p className="mt-1.5 text-xs text-red-700">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="seller-phone" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Telephone / WhatsApp *
          </label>
          <input
            id="seller-phone"
            type="tel"
            autoComplete="tel"
            aria-invalid={Boolean(errors.phone)}
            placeholder="+2348012345678"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('phone')}
          />
          {errors.phone && <p className="mt-1.5 text-xs text-red-700">{errors.phone.message}</p>}
        </div>

        <div>
          <label htmlFor="seller-ownership" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Ownership / Representation Status *
          </label>
          <select
            id="seller-ownership"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('ownership_status')}
          >
            <option value="owner">Legal Property Owner</option>
            <option value="authorised_representative">Authorised Mandate / Representative</option>
            <option value="family_estate_representative">Family / Estate Representative</option>
            <option value="corporate_owner">Corporate / Institutional Owner</option>
            <option value="other">Other (Explain below)</option>
          </select>
        </div>

        <div>
          <label htmlFor="seller-category" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Property Category *
          </label>
          <select
            id="seller-category"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('property_category')}
          >
            {PROPERTY_SUBCATEGORIES.map((sub) => (
              <option key={sub.value} value={sub.label}>
                {sub.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="seller-location" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Property Neighbourhood *
          </label>
          <select
            id="seller-location"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('property_location')}
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.name}>
                {loc.name}
              </option>
            ))}
            <option value="Other Prime Lagos Address">Other Prime Lagos Address</option>
          </select>
        </div>

        <div>
          <label htmlFor="seller-address" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Property Address or Approximate Street *
          </label>
          <input
            id="seller-address"
            type="text"
            aria-invalid={Boolean(errors.approximate_address)}
            placeholder="Kept strictly confidential; never published without written approval"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('approximate_address')}
          />
          {errors.approximate_address && (
            <p className="mt-1.5 text-xs text-red-700">{errors.approximate_address.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="seller-price" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Indicative Asking Price (₦ NGN)
          </label>
          <input
            id="seller-price"
            type="number"
            min="0"
            step="1000000"
            inputMode="numeric"
            placeholder="e.g. 350000000"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('asking_price_ngn')}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-contact-pref" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Preferred Contact Method *
          </label>
          <select
            id="seller-contact-pref"
            className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('preferred_contact_method')}
          >
            <option value="phone">Telephone Call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-description" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Property Description & Specifications *
          </label>
          <textarea
            id="seller-description"
            rows={4}
            aria-invalid={Boolean(errors.property_description)}
            placeholder="Land area, building size, bedrooms, architectural condition, occupancy status..."
            className="w-full p-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('property_description')}
          />
          {errors.property_description && (
            <p className="mt-1.5 text-xs text-red-700">{errors.property_description.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="seller-supporting-info" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
            Title & Supporting Information
          </label>
          <textarea
            id="seller-supporting-info"
            rows={2}
            placeholder="Available title documentation (e.g. C of O, Deed of Assignment, Governor's Consent, Survey Plan)..."
            className="w-full p-4 bg-ivory/55 border border-stone text-charcoal"
            {...register('supporting_information')}
          />
        </div>

        <div className="sm:col-span-2 p-5 bg-ivory/65 border border-stone">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] uppercase text-charcoal mb-1.5">
            <Lock className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
            <label htmlFor="seller-private-docs">
              Confidential Supporting Attachments (Optional · Private Vault)
            </label>
          </div>
          <p className="text-xs text-body-muted mb-3 leading-relaxed">
            Up to 3 files (PDF, JPEG, PNG, or WebP, max 15 MB each). Stored strictly in encrypted
            private storage accessible only to authorised administrators via short-lived signed
            URLs—never exposed publicly.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              id="seller-private-docs"
              type="file"
              multiple
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const list = Array.from(e.target.files ?? []).slice(0, 3);
                setSelectedFiles(list);
              }}
              className="text-xs text-body-muted file:mr-4 file:py-2.5 file:px-4 file:border file:border-charcoal file:bg-charcoal file:text-offwhite file:text-xs file:font-semibold file:uppercase file:tracking-[0.12em] file:cursor-pointer"
            />
            {selectedFiles.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs text-charcoal font-medium">
                <Upload className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
                {selectedFiles.length} file(s) attached
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 bg-ivory/75 border border-stone">
        <div className="flex items-start gap-3">
          <input
            id="seller-consent"
            type="checkbox"
            className="mt-1 w-4 h-4 accent-charcoal"
            {...register('consent_to_contact')}
          />
          <label htmlFor="seller-consent" className="text-xs text-body-muted leading-relaxed">
            I consent to Astra Homes contacting me regarding this property submission in accordance
            with the{' '}
            <Link href="/privacy" className="underline text-charcoal">
              Privacy Notice
            </Link>
            . I understand that submitting this form does not grant authority to market or sell the
            property, and that publication occurs only after due diligence and a signed written
            seller mandate. *
          </label>
        </div>
        {errors.consent_to_contact && (
          <p className="mt-2 text-xs text-red-700">{errors.consent_to_contact.message}</p>
        )}
      </div>

      {serverError && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-xs text-red-700">
          {serverError}
        </div>
      )}

      <div className="pt-4 border-t border-stone flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-muted max-w-sm">
          Strictly existing residential, land, and commercial property sales.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-3 min-h-[50px] px-8 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span>{isSubmitting ? 'Submitting Details...' : 'Submit Property Details'}</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
