'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AstraWordmark } from '@/components/public/AstraWordmark';

export default function AdminFirstRunFounderSetupPage() {
  const router = useRouter();
  const [founder1Email, setFounder1Email] = useState('');
  const [founder1Password, setFounder1Password] = useState('');
  const [founder2Email, setFounder2Email] = useState('');
  const [founder2Password, setFounder2Password] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          founder1Email,
          founder1Password,
          founder2Email,
          founder2Password,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to provision founder accounts.');
        return;
      }
      router.push('/admin/login');
    } catch {
      setError('Network error.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="min-h-dvh bg-obsidian text-offwhite p-6 sm:p-10">
      <div className="max-w-2xl mx-auto space-y-8">
        <AstraWordmark href="/" tone="light" />

        <form
          onSubmit={handleSubmit}
          className="bg-offwhite text-charcoal border border-stone p-7 sm:p-10 space-y-6"
        >
          <div className="pb-5 border-b border-stone">
            <p className="eyebrow-label text-champagne-dark mb-1">
              FIRST-RUN LOCAL POSTGRESQL BOOTSTRAP
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl">
              Provision Individual Founder Accounts
            </h1>
            <p className="mt-2 text-xs text-body-muted leading-relaxed">
              Astra Homes prohibits shared logins. Create separate, distinct credentials for both
              Co-Founders below. Once created, this initialization screen locks permanently.
            </p>
          </div>

          <fieldset className="p-5 bg-ivory/65 border border-stone space-y-4">
            <legend className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-champagne-dark">
              Founder 1 — Divine Ahaiwe Chinwendu (Property Advisory & Client Relations)
            </legend>
            <div>
              <label htmlFor="f1-email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Divine Ahaiwe Chinwendu’s Email Address *
              </label>
              <input
                id="f1-email"
                type="email"
                required
                value={founder1Email}
                onChange={(e) => setFounder1Email(e.target.value)}
                className="w-full min-h-[48px] px-3.5 bg-offwhite border border-stone"
              />
            </div>
            <div>
              <label htmlFor="f1-pass" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Initial Password (min 10 characters) *
              </label>
              <input
                id="f1-pass"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
                value={founder1Password}
                onChange={(e) => setFounder1Password(e.target.value)}
                className="w-full min-h-[48px] px-3.5 bg-offwhite border border-stone"
              />
            </div>
          </fieldset>

          <fieldset className="p-5 bg-ivory/65 border border-stone space-y-4">
            <legend className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-champagne-dark">
              Founder 2 — Praise Godswill Sunday (Strategy, Technology & Brand)
            </legend>
            <div>
              <label htmlFor="f2-email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Praise’s Email Address *
              </label>
              <input
                id="f2-email"
                type="email"
                required
                value={founder2Email}
                onChange={(e) => setFounder2Email(e.target.value)}
                className="w-full min-h-[48px] px-3.5 bg-offwhite border border-stone"
              />
            </div>
            <div>
              <label htmlFor="f2-pass" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Initial Password (min 10 characters) *
              </label>
              <input
                id="f2-pass"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
                value={founder2Password}
                onChange={(e) => setFounder2Password(e.target.value)}
                className="w-full min-h-[48px] px-3.5 bg-offwhite border border-stone"
              />
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <Link href="/admin/login" className="text-xs underline text-body-muted">
              ← Back to Sign In
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[50px] px-7 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer"
            >
              {submitting ? 'Provisioning...' : 'Create Both Founder Accounts'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
