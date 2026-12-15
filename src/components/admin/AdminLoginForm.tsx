'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

export function AdminLoginForm({
  initialMfaRequired = false,
  needsInitialLocalSetup = false,
}: {
  initialMfaRequired?: boolean;
  needsInitialLocalSetup?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [mfaStep, setMfaStep] = useState(initialMfaRequired);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          totpCode: mfaStep ? totpCode : undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mfaRequired?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Authentication failed.');
        return;
      }

      if (data.mfaRequired) {
        setMfaStep(true);
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md bg-offwhite text-charcoal border border-stone p-8 sm:p-10 shadow-2xl">
      <div className="pb-6 border-b border-stone">
        <p className="eyebrow-label text-champagne-dark mb-1.5">PRIVATE OPERATIONS SUITE</p>
        <h1 className="font-editorial text-4xl text-charcoal">Administrator Sign In</h1>
        <p className="mt-2 text-xs text-body-muted leading-relaxed">
          Named founder & authorised team access only. Both founders maintain individual credentials
          and audit trails.
        </p>
      </div>

      {needsInitialLocalSetup && (
        <div className="mt-5 p-4 bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
          <p className="font-semibold">First-Run Local Workspace Detected</p>
          <p>
            No administrator accounts have been provisioned in your local PostgreSQL instance yet.
          </p>
          <Link
            href="/admin/setup"
            className="inline-block font-semibold underline underline-offset-4 text-charcoal"
          >
            Provision Separate Founder Accounts →
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted mb-1.5"
          >
            Named Administrator Email *
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[48px] px-4 bg-ivory/60 border border-stone text-charcoal"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold tracking-[0.08em] uppercase text-body-muted"
            >
              Password *
            </label>
            <Link
              href="/admin/recover"
              className="text-xs text-champagne-dark hover:text-charcoal underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[48px] pl-4 pr-12 bg-ivory/60 border border-stone text-charcoal"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-grid place-items-center text-muted hover:text-charcoal cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mfaStep && (
          <div className="p-4 bg-ivory border border-champagne">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-charcoal mb-2">
              <ShieldCheck className="w-4 h-4 text-champagne-dark" aria-hidden="true" />
              <label htmlFor="admin-totp">6-Digit Authenticator Code (MFA) *</label>
            </div>
            <input
              id="admin-totp"
              name="totpCode"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              autoComplete="one-time-code"
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="123456"
              className="w-full min-h-[48px] px-4 bg-offwhite border border-stone text-charcoal tracking-[0.3em]"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors disabled:opacity-60 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {submitting
              ? 'Verifying...'
              : mfaStep
              ? 'Verify Authenticator & Enter'
              : 'Sign In to Operations Desk'}
          </span>
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-stone flex items-center justify-between text-xs text-muted">
        <Link href="/" className="hover:text-charcoal">
          ← Public Website
        </Link>
        <span>Encrypted Session Guard</span>
      </div>
    </div>
  );
}
