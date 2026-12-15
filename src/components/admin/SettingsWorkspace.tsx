'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { PlatformIntegrationDiagnostics } from '@/lib/supabase/config';
import type {
  FounderProfile,
  InternalBusinessSettings,
  Profile,
  SiteSettings,
} from '@/types/domain';

export function SettingsWorkspace({
  currentUser,
  siteSettings,
  internalSettings,
  founders,
  diagnostics,
}: {
  currentUser: Profile;
  siteSettings: SiteSettings;
  internalSettings: InternalBusinessSettings;
  founders: FounderProfile[];
  diagnostics: PlatformIntegrationDiagnostics;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Site settings state
  const [brandName, setBrandName] = useState(siteSettings.brand_name);
  const [isProvisional, setIsProvisional] = useState(siteSettings.is_provisional_brand);
  const [legalName, setLegalName] = useState(siteSettings.legal_company_name ?? '');
  const [legalDisclaimer, setLegalDisclaimer] = useState(siteSettings.legal_status_disclaimer);
  const [structureNote, setStructureNote] = useState(siteSettings.company_structure_note);
  const [positioning, setPositioning] = useState(siteSettings.positioning_statement);
  const [heroEyebrow, setHeroEyebrow] = useState(siteSettings.hero_eyebrow);
  const [heroHeadline, setHeroHeadline] = useState(siteSettings.hero_headline);
  const [heroSupport, setHeroSupport] = useState(siteSettings.hero_supporting_text);
  const [phone, setPhone] = useState(siteSettings.official_phone ?? '');
  const [email, setEmail] = useState(siteSettings.official_email ?? '');
  const [whatsapp, setWhatsapp] = useState(siteSettings.whatsapp_number ?? '');
  const [officeLabel, setOfficeLabel] = useState(siteSettings.office_location_label);
  const [officeAddr, setOfficeAddr] = useState(siteSettings.office_address ?? '');

  // Internal settings state
  const [commPct, setCommPct] = useState(String(internalSettings.default_commission_percentage));
  const [trigPct, setTrigPct] = useState(String(internalSettings.deposit_trigger_percentage));
  const [policyNotice, setPolicyNotice] = useState(
    internalSettings.commission_policy_legal_notice
  );
  const [recipients, setRecipients] = useState(
    internalSettings.notification_recipients.join(', ')
  );
  const [retentionDays, setRetentionDays] = useState(
    String(internalSettings.personal_data_retention_days)
  );

  // MFA Enrollment state
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaUri, setMfaUri] = useState('');
  const [mfaCode, setMfaCode] = useState('');

  // Editable founders state
  const [founderDrafts, setFounderDrafts] = useState(
    founders.map((f) => ({
      id: f.id,
      full_name: f.full_name,
      legal_name_note: f.legal_name_note,
      title: f.title,
      biography: f.biography,
      responsibilitiesText: f.responsibilities.join('\n'),
      portrait_url: f.portrait_url ?? '',
      portrait_initials: f.portrait_initials,
    }))
  );

  async function saveSection(payload: Record<string, unknown>, successText: string) {
    setError('');
    setFeedback('');
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error ?? 'Unable to save changes.');
      return;
    }
    setFeedback(successText);
    router.refresh();
  }

  async function handleStartMfa() {
    setError('');
    const res = await fetch('/api/admin/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'enrol' }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      secret?: string;
      otpAuthUri?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      setError(data.error ?? 'Unable to start MFA enrolment.');
      return;
    }
    setMfaSecret(data.secret ?? '');
    setMfaUri(data.otpAuthUri ?? '');
  }

  async function handleConfirmMfa(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/admin/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'verify', code: mfaCode }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error ?? 'Invalid authenticator code.');
      return;
    }
    setMfaSecret('');
    setMfaUri('');
    setMfaCode('');
    setFeedback('Two-factor authentication (TOTP) enabled for your account.');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-stone">
        <p className="eyebrow-label text-champagne-dark mb-1">GOVERNANCE & BRAND CMS</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
          Company Settings, Founders & Security
        </h1>
        <p className="mt-1 text-xs text-body-muted">
          Configure provisional brand copy, legal details, contact channels, founder profiles,
          internal commission rules, and multi-factor authentication.
        </p>
      </div>

      {feedback && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Integration Status Panel */}
      <section className="bg-offwhite border border-stone p-6 space-y-4">
        <h2 className="font-editorial text-2xl text-charcoal">
          External Integration & Infrastructure Status
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 bg-ivory border border-stone">
            <span className="text-muted block uppercase text-[0.62rem]">Database & Auth</span>
            <strong className="text-charcoal block mt-1">
              {diagnostics.supabaseConfigured
                ? 'Supabase Cloud Connected'
                : 'Local Embedded PostgreSQL'}
            </strong>
          </div>
          <div className="p-3.5 bg-ivory border border-stone">
            <span className="text-muted block uppercase text-[0.62rem]">Email (Resend)</span>
            <strong className="text-charcoal block mt-1">
              {diagnostics.resendConfigured
                ? 'Configured & Active'
                : 'Unconfigured (Dashboard Inbox Only)'}
            </strong>
          </div>
          <div className="p-3.5 bg-ivory border border-stone">
            <span className="text-muted block uppercase text-[0.62rem]">Turnstile Bot Guard</span>
            <strong className="text-charcoal block mt-1">
              {diagnostics.turnstileConfigured
                ? 'Turnstile + Rate Limit Active'
                : 'Honeypot + Rate Limit Active'}
            </strong>
          </div>
          <div className="p-3.5 bg-ivory border border-stone">
            <span className="text-muted block uppercase text-[0.62rem]">WhatsApp Channel</span>
            <strong className="text-charcoal block mt-1">
              {whatsapp ? `Click-to-Chat (${whatsapp})` : 'Pending Official Number'}
            </strong>
          </div>
        </div>
      </section>

      {/* 1. Public Brand, Legal Identity & Official Contact Details */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void saveSection(
            {
              section: 'site_settings',
              brand_name: brandName,
              is_provisional_brand: isProvisional,
              legal_company_name: legalName,
              legal_status_disclaimer: legalDisclaimer,
              company_structure_note: structureNote,
              positioning_statement: positioning,
              hero_eyebrow: heroEyebrow,
              hero_headline: heroHeadline,
              hero_supporting_text: heroSupport,
              official_phone: phone,
              official_email: email,
              whatsapp_number: whatsapp,
              office_location_label: officeLabel,
              office_address: officeAddr,
            },
            'Public brand, legal identity, and contact details updated.'
          );
        }}
        className="bg-offwhite border border-stone p-6 sm:p-8 space-y-5 text-xs"
      >
        <h2 className="font-editorial text-3xl text-charcoal">
          1. Brand Identity, Legal Disclaimers & Contact Channels
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-brand" className="block font-semibold uppercase mb-1">
              Working Brand Name
            </label>
            <input
              id="st-brand"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div>
            <label htmlFor="st-legal" className="block font-semibold uppercase mb-1">
              Incorporated Legal Name (Leave blank until CAC incorporation completes)
            </label>
            <input
              id="st-legal"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Pending CAC reservation & incorporation"
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isProvisional}
                onChange={(e) => setIsProvisional(e.target.checked)}
                className="w-4 h-4 accent-charcoal"
              />
              <span>
                Display provisional working brand & pending CAC incorporation notice in public
                footer
              </span>
            </label>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-pos" className="block font-semibold uppercase mb-1">
              Company Positioning Statement
            </label>
            <input
              id="st-pos"
              value={positioning}
              onChange={(e) => setPositioning(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-heyebrow" className="block font-semibold uppercase mb-1">
              Homepage Hero Eyebrow
            </label>
            <input
              id="st-heyebrow"
              value={heroEyebrow}
              onChange={(e) => setHeroEyebrow(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-hhead" className="block font-semibold uppercase mb-1">
              Homepage Hero Headline
            </label>
            <input
              id="st-hhead"
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-hsup" className="block font-semibold uppercase mb-1">
              Homepage Hero Supporting Copy
            </label>
            <textarea
              id="st-hsup"
              rows={2}
              value={heroSupport}
              onChange={(e) => setHeroSupport(e.target.value)}
              className="w-full p-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-phone" className="block font-semibold uppercase mb-1">
              Official Company Telephone
            </label>
            <input
              id="st-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234..."
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-wa" className="block font-semibold uppercase mb-1">
              Official WhatsApp Number (Enables Click-to-Chat)
            </label>
            <input
              id="st-wa"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+234..."
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-email" className="block font-semibold uppercase mb-1">
              Official Company Email
            </label>
            <input
              id="st-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="advisory@..."
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div>
            <label htmlFor="st-loclbl" className="block font-semibold uppercase mb-1">
              Business Location Label
            </label>
            <input
              id="st-loclbl"
              value={officeLabel}
              onChange={(e) => setOfficeLabel(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-addr" className="block font-semibold uppercase mb-1">
              Verified Office Address (Leave blank until confirmed)
            </label>
            <input
              id="st-addr"
              value={officeAddr}
              onChange={(e) => setOfficeAddr(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-struct" className="block font-semibold uppercase mb-1">
              Intended Company Structure & Governance Note
            </label>
            <input
              id="st-struct"
              value={structureNote}
              onChange={(e) => setStructureNote(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-disc" className="block font-semibold uppercase mb-1">
              Legal & Regulatory Status Disclaimer
            </label>
            <textarea
              id="st-disc"
              rows={2}
              value={legalDisclaimer}
              onChange={(e) => setLegalDisclaimer(e.target.value)}
              className="w-full p-3 bg-ivory/60 border border-stone"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[44px] px-6 bg-charcoal text-offwhite font-semibold uppercase tracking-[0.14em] cursor-pointer"
        >
          Save Brand & Contact Settings
        </button>
      </form>

      {/* 2. Internal Commercial Policy & Notification Recipients */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void saveSection(
            {
              section: 'internal_settings',
              default_commission_percentage: Number(commPct),
              deposit_trigger_percentage: Number(trigPct),
              commission_policy_legal_notice: policyNotice,
              notification_recipients: recipients,
              personal_data_retention_days: Number(retentionDays),
            },
            'Internal commission policy & notification recipients saved.'
          );
        }}
        className="bg-offwhite border border-stone p-6 sm:p-8 space-y-5 text-xs"
      >
        <h2 className="font-editorial text-3xl text-charcoal">
          2. Internal Commercial Policy & Privacy Retention (Never Public)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="int-comm" className="block font-semibold uppercase mb-1">
              Default Seller Commission (%)
            </label>
            <input
              id="int-comm"
              type="number"
              step="0.5"
              value={commPct}
              onChange={(e) => setCommPct(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div>
            <label htmlFor="int-trig" className="block font-semibold uppercase mb-1">
              Seller Deposit Trigger (%)
            </label>
            <input
              id="int-trig"
              type="number"
              step="1"
              value={trigPct}
              onChange={(e) => setTrigPct(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div>
            <label htmlFor="int-ret" className="block font-semibold uppercase mb-1">
              Data Retention Period (Days)
            </label>
            <input
              id="int-ret"
              type="number"
              min="30"
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="int-rec" className="block font-semibold uppercase mb-1">
              Notification Recipient Emails (comma-separated)
            </label>
            <input
              id="int-rec"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="founder1@..., founder2@..."
              className="w-full min-h-[44px] px-3 bg-ivory/60 border border-stone"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="int-notice" className="block font-semibold uppercase mb-1">
              Internal Legal Review Note
            </label>
            <textarea
              id="int-notice"
              rows={2}
              value={policyNotice}
              onChange={(e) => setPolicyNotice(e.target.value)}
              className="w-full p-3 bg-ivory/60 border border-stone"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[44px] px-6 bg-charcoal text-offwhite font-semibold uppercase tracking-[0.14em] cursor-pointer"
        >
          Save Internal Business Rules
        </button>
      </form>

      {/* 3. Editable Founders Profiles */}
      <section className="space-y-4">
        <h2 className="font-editorial text-3xl text-charcoal">3. Founders Editorial Profiles</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {founderDrafts.map((f, idx) => (
            <form
              key={f.id}
              onSubmit={(e) => {
                e.preventDefault();
                void saveSection(
                  {
                    section: 'founder_profile',
                    id: f.id,
                    full_name: f.full_name,
                    legal_name_note: f.legal_name_note,
                    title: f.title,
                    biography: f.biography,
                    responsibilities: f.responsibilitiesText,
                    portrait_url: f.portrait_url,
                    portrait_initials: f.portrait_initials,
                  },
                  `Updated profile for ${f.full_name}.`
                );
              }}
              className="bg-offwhite border border-stone p-6 space-y-3 text-xs"
            >
              <p className="eyebrow-label text-champagne-dark">CO-FOUNDER {idx + 1} (50% EQUITY)</p>
              <div>
                <label className="block font-semibold uppercase mb-1">Display Name</label>
                <input
                  value={f.full_name}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, full_name: e.target.value };
                    setFounderDrafts(next);
                  }}
                  className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Role / Title</label>
                <input
                  value={f.title}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, title: e.target.value };
                    setFounderDrafts(next);
                  }}
                  className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Legal Filing Note</label>
                <input
                  value={f.legal_name_note}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, legal_name_note: e.target.value };
                    setFounderDrafts(next);
                  }}
                  className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">
                  Portrait Image URL (Optional — leave blank for monogram placeholder)
                </label>
                <input
                  value={f.portrait_url}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, portrait_url: e.target.value };
                    setFounderDrafts(next);
                  }}
                  placeholder="https://..."
                  className="w-full min-h-[42px] px-3 bg-ivory/60 border border-stone"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Editorial Biography</label>
                <textarea
                  rows={3}
                  value={f.biography}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, biography: e.target.value };
                    setFounderDrafts(next);
                  }}
                  className="w-full p-3 bg-ivory/60 border border-stone"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">
                  Responsibilities (One per line)
                </label>
                <textarea
                  rows={5}
                  value={f.responsibilitiesText}
                  onChange={(e) => {
                    const next = [...founderDrafts];
                    next[idx] = { ...f, responsibilitiesText: e.target.value };
                    setFounderDrafts(next);
                  }}
                  className="w-full p-3 bg-ivory/60 border border-stone"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-5 bg-charcoal text-offwhite font-semibold uppercase tracking-[0.13em] cursor-pointer"
              >
                Save Founder Profile
              </button>
            </form>
          ))}
        </div>
      </section>

      {/* 4. Account Multi-Factor Authentication (TOTP) */}
      <section className="bg-offwhite border border-stone p-6 sm:p-8 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-champagne-dark" aria-hidden="true" />
          <h2 className="font-editorial text-3xl text-charcoal">
            4. Account Security & Multi-Factor Authentication
          </h2>
        </div>

        <p className="text-body-muted">
          Signed in as <strong>{currentUser.full_name}</strong> ({currentUser.email}) · MFA Status:{' '}
          <strong className={currentUser.mfa_enabled ? 'text-emerald-800' : 'text-amber-800'}>
            {currentUser.mfa_enabled ? 'Enabled (TOTP Active)' : 'Not Yet Enrolled'}
          </strong>
        </p>

        {!currentUser.mfa_enabled && !mfaSecret && (
          <button
            type="button"
            onClick={handleStartMfa}
            className="min-h-[42px] px-5 border border-charcoal text-charcoal font-semibold uppercase tracking-[0.13em] cursor-pointer"
          >
            Enrol Authenticator App (TOTP MFA)
          </button>
        )}

        {mfaSecret && (
          <form onSubmit={handleConfirmMfa} className="p-4 bg-ivory border border-champagne space-y-3 max-w-lg">
            <p className="font-semibold text-charcoal">
              Add this TOTP secret key to Google Authenticator, 1Password, or Authy:
            </p>
            <code className="block p-2.5 bg-offwhite border border-stone font-mono text-sm select-all">
              {mfaSecret}
            </code>
            <p className="text-[0.68rem] text-muted break-all">{mfaUri}</p>
            <div>
              <label htmlFor="mfa-verify-code" className="block font-semibold uppercase mb-1">
                Enter 6-Digit Code to Activate
              </label>
              <input
                id="mfa-verify-code"
                required
                maxLength={6}
                pattern="\d{6}"
                inputMode="numeric"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="w-48 min-h-[42px] px-3 bg-offwhite border border-stone tracking-[0.25em]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-5 bg-charcoal text-offwhite font-semibold uppercase cursor-pointer"
            >
              Verify & Enable MFA
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
