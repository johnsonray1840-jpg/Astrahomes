'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  buyerEnquirySchema,
  type BuyerEnquiryInput,
} from '@/lib/validation/schemas';
import {
  BUYER_TIMELINE_LABELS,
  PROPERTY_SUBCATEGORIES,
} from '@/lib/domain/constants';
import type { BuyerTimeline, LocationRecord, PropertyAmenity } from '@/types/domain';

const STEPS = [
  { number: 1, title: 'Personal Details' },
  { number: 2, title: 'Locations & Category' },
  { number: 3, title: 'Budget & Specifications' },
  { number: 4, title: 'Timeline & Ideal Brief' },
];

export function PrivateBuyerEnquiryForm({
  locations,
  amenities,
  defaultPropertyId = null,
  defaultPropertyTitle = null,
  defaultLocationName = '',
  defaultCategory = '',
}: {
  locations: LocationRecord[];
  amenities: PropertyAmenity[];
  defaultPropertyId?: string | null;
  defaultPropertyTitle?: string | null;
  defaultLocationName?: string;
  defaultCategory?: string;
}) {
  const [step, setStep] = useState(1);
  const [serverError, setServerError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BuyerEnquiryInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(buyerEnquirySchema) as any,
    mode: 'onBlur',
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      preferred_contact_method: 'whatsapp',
      property_category: defaultCategory || 'Luxury Detached Mansion',
      preferred_locations: defaultLocationName ? [defaultLocationName] : [],
      min_budget_ngn: null,
      max_budget_ngn: null,
      bedrooms: null,
      bathrooms: null,
      land_size_sqm: null,
      building_size_sqm: null,
      preferred_amenities: [],
      architectural_preferences: '',
      additional_requirements: '',
      timeline: 'within_3_months',
      ideal_property_brief: defaultPropertyTitle
        ? `Enquiring with interest regarding "${defaultPropertyTitle}".`
        : '',
      privacy_consent: undefined as unknown as true,
      source_property_id: defaultPropertyId,
      honeypot: '',
      turnstile_token: '',
    },
  });

  const selectedLocations = watch('preferred_locations') ?? [];
  const selectedAmenities = watch('preferred_amenities') ?? [];

  function toggleArrayField(
    field: 'preferred_locations' | 'preferred_amenities',
    current: string[],
    item: string
  ) {
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    setValue(field, next, { shouldValidate: true });
  }

  async function goNext() {
    let valid = false;
    if (step === 1) {
      valid = await trigger(['full_name', 'email', 'phone', 'preferred_contact_method']);
    } else if (step === 2) {
      valid = await trigger(['property_category', 'preferred_locations']);
    } else if (step === 3) {
      valid = await trigger([
        'min_budget_ngn',
        'max_budget_ngn',
        'bedrooms',
        'bathrooms',
        'land_size_sqm',
        'building_size_sqm',
      ]);
    }
    if (valid) {
      setStep((s) => Math.min(4, s + 1));
      requestAnimationFrame(() => stepHeadingRef.current?.focus());
    }
  }

  function goPrev() {
    setStep((s) => Math.max(1, s - 1));
    requestAnimationFrame(() => stepHeadingRef.current?.focus());
  }

  async function onSubmit(values: BuyerEnquiryInput) {
    setServerError('');
    try {
      const response = await fetch('/api/public/buyer-enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        referenceCode?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok) {
        setServerError(payload.error ?? 'Unable to record your private enquiry.');
        return;
      }
      setSubmittedRef(payload.referenceCode ?? 'AH-BUY-RECORDED');
      reset();
    } catch {
      setServerError('Network interruption while submitting your brief. Please try again.');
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
          <span>Private Client Brief Recorded</span>
        </div>

        <h2 className="font-editorial text-4xl sm:text-5xl leading-tight text-charcoal">
          Thank you. Your brief is <em className="italic">in confidential review.</em>
        </h2>

        <div className="p-5 bg-ivory border border-stone">
          <p className="eyebrow-label text-muted mb-1">Enquiry Reference Number</p>
          <p className="font-editorial text-3xl text-charcoal font-medium" data-testid="buyer-enquiry-reference">
            {submittedRef}
          </p>
        </div>

        <p className="text-sm text-body-muted leading-relaxed max-w-xl">
          Please retain your reference code. Our property advisory desk reviews every brief
          privately against represented mandates and off-catalogue owner relationships across Lagos,
          and will reach out via your preferred channel.
        </p>

        <div className="pt-2 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => {
              setSubmittedRef('');
              setStep(1);
            }}
            className="inline-flex items-center justify-center min-h-[48px] px-6 border border-stone text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:border-charcoal cursor-pointer"
          >
            Submit Another Brief
          </button>
          <Link
            href="/properties"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
          >
            <span>Browse Live Collection</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-offwhite border border-stone p-6 sm:p-10">
      <nav aria-label="Progress" className="pb-6 mb-8 border-b border-stone">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="list">
          {STEPS.map((s) => {
            const isCurrent = step === s.number;
            const isCompleted = step > s.number;
            return (
              <li
                key={s.number}
                aria-current={isCurrent ? 'step' : undefined}
                className={`p-3 border text-left transition-colors ${
                  isCurrent
                    ? 'border-charcoal bg-ivory'
                    : isCompleted
                    ? 'border-champagne/60 bg-ivory/40'
                    : 'border-stone/60 opacity-65'
                }`}
              >
                <span className="block text-[0.65rem] font-semibold tracking-[0.18em] uppercase text-champagne-dark">
                  0{s.number} {isCompleted ? '· Complete' : ''}
                </span>
                <span className="block text-xs font-semibold text-charcoal mt-0.5">{s.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* Accessible Honeypot */}
        <div className="visually-hidden" aria-hidden="true">
          <label htmlFor="buyer-hp-field">Company Fax</label>
          <input
            id="buyer-hp-field"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register('honeypot')}
          />
        </div>

        {/* STEP 1: PERSONAL INFORMATION */}
        <div hidden={step !== 1} className={step === 1 ? 'space-y-6' : 'hidden'}>
          <h2
            ref={step === 1 ? stepHeadingRef : undefined}
            tabIndex={-1}
            className="font-editorial text-3xl text-charcoal outline-none"
          >
            01. Personal Contact Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="buyer-full-name" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Full Name *
              </label>
              <input
                id="buyer-full-name"
                type="text"
                autoComplete="name"
                aria-invalid={Boolean(errors.full_name)}
                aria-describedby={errors.full_name ? 'err-buyer-name' : undefined}
                placeholder="Your full name"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('full_name')}
              />
              {errors.full_name && (
                <p id="err-buyer-name" className="mt-1.5 text-xs text-red-700">
                  {errors.full_name.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="buyer-email" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Email Address *
              </label>
              <input
                id="buyer-email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'err-buyer-email' : undefined}
                placeholder="name@domain.com"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('email')}
              />
              {errors.email && (
                <p id="err-buyer-email" className="mt-1.5 text-xs text-red-700">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="buyer-phone" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Nigerian Telephone / WhatsApp *
              </label>
              <input
                id="buyer-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'err-buyer-phone' : undefined}
                placeholder="+2348012345678"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('phone')}
              />
              {errors.phone && (
                <p id="err-buyer-phone" className="mt-1.5 text-xs text-red-700">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <fieldset className="pt-2">
            <legend className="text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-2.5">
              Preferred Contact Method *
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { value: 'whatsapp', label: 'WhatsApp' },
                  { value: 'phone', label: 'Telephone Call' },
                  { value: 'email', label: 'Email' },
                ] as const
              ).map((opt) => (
                <div
                  key={opt.value}
                  className="flex items-center gap-3 min-h-[48px] px-4 border border-stone bg-ivory/40"
                >
                  <input
                    id={`buyer-contact-${opt.value}`}
                    type="radio"
                    value={opt.value}
                    className="w-4 h-4 accent-charcoal"
                    {...register('preferred_contact_method')}
                  />
                  <label htmlFor={`buyer-contact-${opt.value}`} className="text-sm text-charcoal cursor-pointer flex-1 py-2">
                    {opt.label}
                  </label>
                </div>
              ))}
            </div>
          </fieldset>
        </div>

        {/* STEP 2: LOCATIONS & PROPERTY CATEGORY */}
        <div hidden={step !== 2} className={step === 2 ? 'space-y-6' : 'hidden'}>
          <h2
            ref={step === 2 ? stepHeadingRef : undefined}
            tabIndex={-1}
            className="font-editorial text-3xl text-charcoal outline-none"
          >
            02. Property Category & Preferred Lagos Enclaves
          </h2>

          <div>
            <label htmlFor="buyer-category" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
              Primary Property Category *
            </label>
            <select
              id="buyer-category"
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

          <fieldset>
            <legend className="text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-2.5">
              Preferred Lagos Neighbourhoods (Select one or more) *
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {locations.map((loc) => {
                const checked = selectedLocations.includes(loc.name);
                const cid = `loc-choice-${loc.slug}`;
                return (
                  <div
                    key={loc.id}
                    className={`flex items-center gap-2.5 min-h-[46px] px-3.5 border transition-colors ${
                      checked ? 'border-charcoal bg-ivory' : 'border-stone/80 bg-ivory/35'
                    }`}
                  >
                    <input
                      id={cid}
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleArrayField('preferred_locations', selectedLocations, loc.name)
                      }
                      className="w-4 h-4 accent-charcoal"
                    />
                    <label htmlFor={cid} className="text-xs sm:text-sm text-charcoal cursor-pointer flex-1 py-2">
                      {loc.name}
                    </label>
                  </div>
                );
              })}
              <div
                className={`flex items-center gap-2.5 min-h-[46px] px-3.5 border transition-colors ${
                  selectedLocations.includes('Open to Advisor Recommendations')
                    ? 'border-charcoal bg-ivory'
                    : 'border-stone/80 bg-ivory/35'
                }`}
              >
                <input
                  id="loc-choice-open"
                  type="checkbox"
                  checked={selectedLocations.includes('Open to Advisor Recommendations')}
                  onChange={() =>
                    toggleArrayField(
                      'preferred_locations',
                      selectedLocations,
                      'Open to Advisor Recommendations'
                    )
                  }
                  className="w-4 h-4 accent-charcoal"
                />
                <label htmlFor="loc-choice-open" className="text-xs sm:text-sm text-charcoal cursor-pointer flex-1 py-2">
                  Open to Recommendations
                </label>
              </div>
            </div>
            {errors.preferred_locations && (
              <p className="mt-2 text-xs text-red-700">{errors.preferred_locations.message}</p>
            )}
          </fieldset>
        </div>

        {/* STEP 3: BUDGET & SPECIFICATIONS */}
        <div hidden={step !== 3} className={step === 3 ? 'space-y-6' : 'hidden'}>
          <h2
            ref={step === 3 ? stepHeadingRef : undefined}
            tabIndex={-1}
            className="font-editorial text-3xl text-charcoal outline-none"
          >
            03. Acquisition Budget & Specifications
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="buyer-min-budget" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Minimum Budget (₦ NGN)
              </label>
              <input
                id="buyer-min-budget"
                type="number"
                min="0"
                step="1000000"
                inputMode="numeric"
                placeholder="e.g. 200000000"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('min_budget_ngn')}
              />
            </div>

            <div>
              <label htmlFor="buyer-max-budget" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Maximum Budget (₦ NGN)
              </label>
              <input
                id="buyer-max-budget"
                type="number"
                min="0"
                step="1000000"
                inputMode="numeric"
                aria-invalid={Boolean(errors.max_budget_ngn)}
                placeholder="e.g. 850000000"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('max_budget_ngn')}
              />
              {errors.max_budget_ngn && (
                <p className="mt-1.5 text-xs text-red-700">{errors.max_budget_ngn.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="buyer-bedrooms" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Preferred Bedrooms
              </label>
              <input
                id="buyer-bedrooms"
                type="number"
                min="0"
                max="30"
                placeholder="e.g. 5"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('bedrooms')}
              />
            </div>

            <div>
              <label htmlFor="buyer-bathrooms" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Preferred Bathrooms
              </label>
              <input
                id="buyer-bathrooms"
                type="number"
                min="0"
                max="30"
                placeholder="e.g. 5"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('bathrooms')}
              />
            </div>

            <div>
              <label htmlFor="buyer-land-sqm" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Land Size (sqm, if applicable)
              </label>
              <input
                id="buyer-land-sqm"
                type="number"
                min="0"
                placeholder="e.g. 1000"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('land_size_sqm')}
              />
            </div>

            <div>
              <label htmlFor="buyer-building-sqm" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
                Building Size (sqm, if applicable)
              </label>
              <input
                id="buyer-building-sqm"
                type="number"
                min="0"
                placeholder="e.g. 650"
                className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
                {...register('building_size_sqm')}
              />
            </div>
          </div>

          <fieldset>
            <legend className="text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-2.5">
              Desired Amenities & Features
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {amenities.slice(0, 12).map((am) => {
                const checked = selectedAmenities.includes(am.name);
                const aid = `buyer-am-${am.slug}`;
                return (
                  <div
                    key={am.id}
                    className={`flex items-center gap-2.5 min-h-[44px] px-3.5 border ${
                      checked ? 'border-charcoal bg-ivory' : 'border-stone/75 bg-ivory/35'
                    }`}
                  >
                    <input
                      id={aid}
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleArrayField('preferred_amenities', selectedAmenities, am.name)
                      }
                      className="w-4 h-4 accent-charcoal"
                    />
                    <label htmlFor={aid} className="text-xs sm:text-sm text-charcoal cursor-pointer flex-1 py-1.5">
                      {am.name}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="buyer-arch-pref" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
              Architectural Preferences
            </label>
            <input
              id="buyer-arch-pref"
              type="text"
              placeholder="e.g. Contemporary minimalist, waterfront compound, double-height living..."
              className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
              {...register('architectural_preferences')}
            />
          </div>
        </div>

        {/* STEP 4: TIMELINE & IDEAL BRIEF */}
        <div hidden={step !== 4} className={step === 4 ? 'space-y-6' : 'hidden'}>
          <h2
            ref={step === 4 ? stepHeadingRef : undefined}
            tabIndex={-1}
            className="font-editorial text-3xl text-charcoal outline-none"
          >
            04. Acquisition Timeline & Ideal Property Brief
          </h2>

          <div>
            <label htmlFor="buyer-timeline" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
              Target Acquisition Timeline *
            </label>
            <select
              id="buyer-timeline"
              className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
              {...register('timeline')}
            >
              {(Object.entries(BUYER_TIMELINE_LABELS) as Array<[BuyerTimeline, string]>).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label htmlFor="buyer-additional-req" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
              Title, Estate or Commercial Specifications (Optional)
            </label>
            <input
              id="buyer-additional-req"
              type="text"
              placeholder="e.g. Governor's Consent / C of O preference, corner piece, jetty access..."
              className="w-full min-h-[48px] px-4 bg-ivory/55 border border-stone text-charcoal"
              {...register('additional_requirements')}
            />
          </div>

          <div>
            <label htmlFor="buyer-ideal-brief" className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5">
              Describe Your Ideal Property
            </label>
            <textarea
              id="buyer-ideal-brief"
              rows={4}
              placeholder="Share any context that will help our advisory team curate suitable opportunities for you..."
              className="w-full p-4 bg-ivory/55 border border-stone text-charcoal"
              {...register('ideal_property_brief')}
            />
          </div>

          <div className="p-4 bg-ivory/70 border border-stone">
            <div className="flex items-start gap-3">
              <input
                id="buyer-privacy-consent"
                type="checkbox"
                className="mt-1 w-4 h-4 accent-charcoal"
                {...register('privacy_consent')}
              />
              <label htmlFor="buyer-privacy-consent" className="text-xs text-body-muted leading-relaxed">
                I consent to Astra Homes storing and reviewing this confidential property brief to
                contact me regarding matching properties for sale, in accordance with the{' '}
                <Link href="/privacy" className="underline text-charcoal">
                  Privacy Notice
                </Link>
                . Personal details are never published publicly. *
              </label>
            </div>
            {errors.privacy_consent && (
              <p className="mt-2 text-xs text-red-700">{errors.privacy_consent.message}</p>
            )}
          </div>
        </div>

        {serverError && (
          <div role="alert" className="mt-6 p-4 bg-red-50 border border-red-200 text-xs text-red-700">
            {serverError}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-stone flex flex-wrap items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center gap-2 min-h-[48px] px-6 border border-stone text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:border-charcoal cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous Step</span>
            </button>
          ) : (
            <span className="text-xs text-muted">Confidential Private Desk · Lagos</span>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-2 min-h-[48px] px-7 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-3 min-h-[50px] px-8 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{isSubmitting ? 'Recording Brief...' : 'Submit Private Enquiry'}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
