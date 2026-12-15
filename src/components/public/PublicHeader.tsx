'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { AstraWordmark } from './AstraWordmark';

const PRIMARY_LINKS = [
  { href: '/properties', label: 'Properties' },
  { href: '/locations', label: 'Locations' },
  { href: '/sell', label: 'Sell With Us' },
  { href: '/about', label: 'About' },
  { href: '/founders', label: 'Founders' },
  { href: '/contact', label: 'Contact' },
];

export function PublicHeader({
  positioningStatement = 'Exceptional properties. Thoughtfully represented.',
}: {
  positioningStatement?: string;
}) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDrawerOpen(true);
    }
  };

  const closeDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  };

  useEffect(() => {
    closeDrawer();
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="bg-obsidian text-offwhite/65 border-b border-white/10 px-4 sm:px-8 lg:px-14 py-2 text-[0.65rem] tracking-[0.2em] uppercase">
        <div className="max-w-[1520px] mx-auto flex items-center justify-between gap-4">
          <span className="text-offwhite font-medium truncate">ASTRA HOMES</span>
          <span className="hidden md:inline text-offwhite/65 truncate">{positioningStatement}</span>
          <span className="shrink-0 text-champagne">LAGOS · NIGERIA</span>
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-charcoal/95 backdrop-blur-md text-offwhite border-b border-white/12">
        <div className="editorial-shell h-[4.5rem] sm:h-[4.85rem] flex items-center justify-between gap-4">
          <AstraWordmark href="/" tone="light" />

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-7 xl:gap-9">
            {PRIMARY_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-[0.72rem] tracking-[0.15em] uppercase transition-colors ${
                    active
                      ? 'text-offwhite font-semibold after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-champagne'
                      : 'text-offwhite/75 hover:text-offwhite'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/enquire"
              aria-current={isActive('/enquire') ? 'page' : undefined}
              className="inline-flex items-center gap-2.5 min-h-[44px] px-5 py-2.5 border border-champagne/60 text-offwhite text-[0.7rem] font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:border-champagne hover:text-charcoal transition-colors"
            >
              <span>Private Enquiry</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </nav>

          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-navigation-drawer"
            className="lg:hidden inline-flex items-center justify-center gap-2 min-h-[48px] min-w-[48px] px-3 text-offwhite border border-white/20 hover:border-champagne transition-colors"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span className="text-[0.68rem] tracking-[0.16em] uppercase font-medium">Menu</span>
          </button>
        </div>
      </header>

      {/* Native Modal <dialog> Navigation Drawer (Modern Web Guidance) */}
      <dialog
        ref={dialogRef}
        id="mobile-navigation-drawer"
        aria-label="Site menu"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeDrawer();
          }
        }}
        className="m-0 ml-auto h-dvh max-h-none w-[min(24rem,88dvw)] max-w-none bg-charcoal text-offwhite border-l border-white/15 p-0 shadow-2xl"
      >
        <div className="h-full flex flex-col justify-between p-6 sm:p-8 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-6 border-b border-white/12">
              <AstraWordmark href="/" tone="light" />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close menu"
                autoFocus
                className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] text-offwhite/80 hover:text-offwhite border border-white/20"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile Primary" className="mt-8 flex flex-col gap-1">
              <Link
                href="/"
                aria-current={pathname === '/' ? 'page' : undefined}
                onClick={closeDrawer}
                className={`flex items-center justify-between min-h-[50px] px-3 border-b border-white/10 text-sm tracking-[0.14em] uppercase ${
                  pathname === '/' ? 'text-champagne font-semibold' : 'text-offwhite/85'
                }`}
              >
                <span>Home</span>
              </Link>
              {PRIMARY_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={closeDrawer}
                    className={`flex items-center justify-between min-h-[50px] px-3 border-b border-white/10 text-sm tracking-[0.14em] uppercase ${
                      active ? 'text-champagne font-semibold' : 'text-offwhite/85'
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-8 flex flex-col gap-3">
              <Link
                href="/enquire"
                onClick={closeDrawer}
                className="inline-flex items-center justify-between min-h-[52px] px-5 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-offwhite transition-colors"
              >
                <span>Private Property Enquiry</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/sell"
                onClick={closeDrawer}
                className="inline-flex items-center justify-between min-h-[52px] px-5 border border-white/25 text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:border-champagne transition-colors"
              >
                <span>Represent Your Property</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-white/12 text-xs text-offwhite/60 leading-relaxed">
            <p className="font-editorial italic text-lg text-offwhite/85 mb-1">
              {positioningStatement}
            </p>
            <p>Lagos, Nigeria · Private Sales Brokerage</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
