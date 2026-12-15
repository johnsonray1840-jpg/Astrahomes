'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AstraWordmark } from '@/components/public/AstraWordmark';

export default function AdminPasswordRecoveryPage() {
  const [email, setEmail] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'complete'>('request');
  const [message, setMessage] = useState('');
  const [devTokenNotice, setDevTokenNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request', email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        localDevResetToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Unable to start recovery.');
        return;
      }
      setMessage(data.message ?? 'Recovery instructions sent.');
      if (data.localDevResetToken) {
        setDevTokenNotice(data.localDevResetToken);
        setRecoveryToken(data.localDevResetToken);
      }
      setStep('complete');
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete',
          email,
          recoveryToken,
          newPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to reset password.');
        return;
      }
      setMessage(data.message ?? 'Password updated.');
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      id="main-content"
      className="min-h-dvh bg-obsidian text-offwhite flex flex-col justify-between p-6 sm:p-10"
    >
      <div className="max-w-[1520px] w-full mx-auto">
        <AstraWordmark href="/" tone="light" />
      </div>

      <div className="my-10 flex justify-center">
        <div className="w-full max-w-md bg-offwhite text-charcoal border border-stone p-8 sm:p-10 space-y-5">
          <div>
            <p className="eyebrow-label text-champagne-dark mb-1">ACCOUNT RECOVERY</p>
            <h1 className="font-editorial text-3xl sm:text-4xl">Reset Founder Password</h1>
          </div>

          {message && (
            <div role="status" className="p-3.5 bg-ivory border border-champagne text-xs text-charcoal">
              {message}
            </div>
          )}

          {devTokenNotice && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-xs text-amber-950 break-all">
              <strong>Local Dev Notice (Resend unconfigured):</strong> One-time recovery token
              pre-filled below for local verification.
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label htmlFor="rec-email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1.5">
                  Administrator Email *
                </label>
                <input
                  id="rec-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[48px] px-4 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer"
              >
                {loading ? 'Processing...' : 'Request Password Recovery'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleComplete} className="space-y-4">
              <div>
                <label htmlFor="rec-token" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1.5">
                  Recovery Token *
                </label>
                <input
                  id="rec-token"
                  type="text"
                  required
                  value={recoveryToken}
                  onChange={(e) => setRecoveryToken(e.target.value)}
                  className="w-full min-h-[48px] px-4 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>
              <div>
                <label htmlFor="rec-new-pass" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1.5">
                  New Password (min 10 characters) *
                </label>
                <input
                  id="rec-new-pass"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[48px] px-4 bg-ivory/60 border border-stone text-charcoal"
                />
              </div>
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer"
              >
                {loading ? 'Updating...' : 'Set New Password'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-stone text-xs">
            <Link href="/admin/login" className="text-charcoal underline underline-offset-4">
              ← Return to Sign In
            </Link>
          </div>
        </div>
      </div>

      <div />
    </main>
  );
}
