'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calendar,
  FileSpreadsheet,
  FolderKanban,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import type { PlatformIntegrationDiagnostics } from '@/lib/supabase/config';
import type { Profile } from '@/types/domain';
import { AstraMonogram, AstraWordmark } from '@/components/public/AstraWordmark';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/properties', label: 'Properties', icon: Building2 },
  { href: '/admin/media', label: 'Media Library', icon: Images },
  { href: '/admin/buyers', label: 'Buyer CRM', icon: Users },
  { href: '/admin/sellers', label: 'Sellers & Mandates', icon: FolderKanban },
  { href: '/admin/inspections', label: 'Inspections', icon: Calendar },
  { href: '/admin/transactions', label: 'Transactions & Fees', icon: FileSpreadsheet },
  { href: '/admin/settings', label: 'Settings & Founders', icon: Settings },
  { href: '/admin/audit', label: 'Audit Trail', icon: ShieldAlert },
];

export function AdminShell({
  profile,
  diagnostics,
  hasOfficialContactConfigured,
  children,
}: {
  profile: Profile;
  diagnostics: PlatformIntegrationDiagnostics;
  hasOfficialContactConfigured: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const [signingOut, setSigningOut] = useState(false);

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const setupWarnings: string[] = [];
  if (!diagnostics.supabaseConfigured) {
    setupWarnings.push(
      'Running on Local Embedded PostgreSQL (Connect NEXT_PUBLIC_SUPABASE_URL & keys before Vercel cloud launch)'
    );
  }
  if (!diagnostics.resendConfigured) {
    setupWarnings.push(
      'Outbound email notifications not active (RESEND_API_KEY unset — notifications saved to dashboard inbox only)'
    );
  }
  if (!hasOfficialContactConfigured) {
    setupWarnings.push(
      'Official company telephone / WhatsApp not yet configured in Settings'
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-ivory text-charcoal">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-charcoal text-offwhite border-b border-white/12 px-4 sm:px-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => mobileDialogRef.current?.showModal()}
            aria-label="Open operations navigation"
            className="lg:hidden inline-flex items-center justify-center min-h-[42px] min-w-[42px] border border-white/20 text-offwhite"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <AstraWordmark href="/admin" tone="light" />
          <span className="hidden sm:inline-block px-2.5 py-1 border border-champagne/45 text-champagne text-[0.62rem] font-semibold tracking-[0.16em] uppercase">
            OPERATIONS SUITE
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-offwhite/75 hover:text-champagne"
          >
            <span>Public Site</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-offwhite leading-tight">
              {profile.full_name}
            </span>
            <span className="text-[0.65rem] uppercase tracking-[0.14em] text-champagne">
              {profile.role}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 border border-white/25 text-xs tracking-[0.12em] uppercase text-offwhite hover:border-champagne cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{signingOut ? '...' : 'Sign Out'}</span>
          </button>
        </div>
      </header>

      {/* Honest External Integration Setup Diagnostics Banner (Section 18 & 24) */}
      {setupWarnings.length > 0 && (
        <div className="bg-amber-50 border-b border-amber-300/80 px-4 sm:px-7 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong>Configuration Notice:</strong> {setupWarnings.join(' · ')}
            </span>
          </div>
          <Link
            href="/admin/settings"
            className="font-semibold underline underline-offset-4 text-charcoal shrink-0"
          >
            Review Setup →
          </Link>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col justify-between bg-ivory-deep border-r border-stone p-5">
          <nav aria-label="Administration" className="space-y-1">
            <p className="px-3 pb-2 text-[0.65rem] font-semibold tracking-[0.2em] uppercase text-muted">
              Brokerage Desk
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 text-xs font-medium tracking-[0.06em] transition-colors ${
                    active
                      ? 'bg-charcoal text-offwhite font-semibold'
                      : 'text-body-muted hover:bg-stone/45 hover:text-charcoal'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-champagne' : 'text-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 p-3.5 bg-offwhite border border-stone flex items-center gap-3">
            <AstraMonogram className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-charcoal truncate">{profile.full_name}</p>
              <p className="text-[0.65rem] text-muted truncate">{profile.email}</p>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main id="main-content" className="p-4 sm:p-7 lg:p-9 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Operations Drawer */}
      <dialog
        ref={mobileDialogRef}
        aria-label="Administration navigation"
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) {
            mobileDialogRef.current.close();
          }
        }}
        className="m-0 h-dvh max-h-none w-[min(19rem,86dvw)] bg-charcoal text-offwhite border-r border-white/15 p-5"
      >
        <div className="flex items-center justify-between pb-5 border-b border-white/15">
          <AstraWordmark href="/admin" tone="light" />
          <button
            type="button"
            onClick={() => mobileDialogRef.current?.close()}
            aria-label="Close navigation"
            className="min-h-[42px] min-w-[42px] inline-grid place-items-center border border-white/20"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile Administration" className="mt-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => mobileDialogRef.current?.close()}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[46px] px-3.5 text-xs ${
                  active ? 'bg-champagne text-charcoal font-semibold' : 'text-offwhite/80'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </dialog>
    </div>
  );
}
