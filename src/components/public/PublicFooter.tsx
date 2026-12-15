import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/domain/format';
import type { SiteSettings } from '@/types/domain';
import { AstraWordmark } from './AstraWordmark';

export function PublicFooter({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();
  const whatsappHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    'Good day Astra Homes, I would like to discuss a private property enquiry in Lagos.'
  );

  return (
    <footer className="bg-obsidian text-offwhite border-t border-white/10 mt-auto">
      <div className="editorial-shell pt-16 sm:pt-20 pb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-white/12">
          <div>
            <AstraWordmark href="/" tone="light" size="large" />
            <p className="font-editorial text-2xl sm:text-3xl text-offwhite/85 mt-5 max-w-md leading-tight">
              {settings.positioning_statement}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/enquire"
              className="inline-flex items-center gap-3 min-h-[48px] px-6 py-3 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-offwhite transition-colors"
            >
              <span>Submit Private Brief</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/sell"
              className="inline-flex items-center gap-3 min-h-[48px] px-6 py-3 border border-white/25 text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:border-champagne transition-colors"
            >
              <span>Sell With Us</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 py-12 border-b border-white/12 text-sm">
          <div>
            <p className="eyebrow-label text-champagne mb-4">Portfolio</p>
            <ul className="space-y-2.5 text-offwhite/75" role="list">
              <li>
                <Link href="/properties" className="hover:text-offwhite transition-colors">
                  Available Properties
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?category=residential"
                  className="hover:text-offwhite transition-colors"
                >
                  Residential Residences
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?category=land"
                  className="hover:text-offwhite transition-colors"
                >
                  Land & Estate Plots
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?category=commercial"
                  className="hover:text-offwhite transition-colors"
                >
                  Commercial Buildings
                </Link>
              </li>
              <li>
                <Link href="/locations" className="hover:text-offwhite transition-colors">
                  Lagos Neighbourhoods
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow-label text-champagne mb-4">Prime Enclaves</p>
            <ul className="space-y-2.5 text-offwhite/75" role="list">
              <li>
                <Link
                  href="/locations/banana-island"
                  className="hover:text-offwhite transition-colors"
                >
                  Banana Island
                </Link>
              </li>
              <li>
                <Link href="/locations/old-ikoyi" className="hover:text-offwhite transition-colors">
                  Old Ikoyi
                </Link>
              </li>
              <li>
                <Link
                  href="/locations/eko-atlantic"
                  className="hover:text-offwhite transition-colors"
                >
                  Eko Atlantic
                </Link>
              </li>
              <li>
                <Link
                  href="/locations/victoria-island"
                  className="hover:text-offwhite transition-colors"
                >
                  Victoria Island
                </Link>
              </li>
              <li>
                <Link
                  href="/locations/lekki-phase-1"
                  className="hover:text-offwhite transition-colors"
                >
                  Lekki Phase 1
                </Link>
              </li>
              <li>
                <Link href="/locations/ikeja-gra" className="hover:text-offwhite transition-colors">
                  Ikeja GRA
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow-label text-champagne mb-4">Firm & Advisory</p>
            <ul className="space-y-2.5 text-offwhite/75" role="list">
              <li>
                <Link href="/enquire" className="hover:text-offwhite transition-colors">
                  Private Property Enquiries
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-offwhite transition-colors">
                  Property Owner Representation
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-offwhite transition-colors">
                  About Astra Homes
                </Link>
              </li>
              <li>
                <Link href="/founders" className="hover:text-offwhite transition-colors">
                  Our Founders
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-offwhite transition-colors">
                  Contact & Consultations
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow-label text-champagne mb-4">Advisory Desk</p>
            <div className="space-y-2.5 text-offwhite/75">
              <p className="text-offwhite font-medium">{settings.office_location_label}</p>
              {settings.office_address && <p>{settings.office_address}</p>}
              {settings.official_phone ? (
                <p>
                  <a
                    href={`tel:${settings.official_phone}`}
                    className="hover:text-offwhite underline underline-offset-4"
                  >
                    {settings.official_phone}
                  </a>
                </p>
              ) : null}
              {settings.official_email ? (
                <p>
                  <a
                    href={`mailto:${settings.official_email}`}
                    className="hover:text-offwhite underline underline-offset-4 break-all"
                  >
                    {settings.official_email}
                  </a>
                </p>
              ) : null}
              {whatsappHref ? (
                <p>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-champagne hover:text-offwhite"
                  >
                    <span>WhatsApp Private Desk</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </p>
              ) : null}
              {!settings.official_phone && !settings.official_email && !whatsappHref && (
                <p className="text-xs text-offwhite/55 leading-relaxed">
                  Direct telephone and email channels will be published upon final launch
                  configuration. Use our secure{' '}
                  <Link href="/enquire" className="text-champagne underline underline-offset-4">
                    Private Enquiry
                  </Link>{' '}
                  or{' '}
                  <Link href="/contact" className="text-champagne underline underline-offset-4">
                    Consultation
                  </Link>{' '}
                  desk in the interim.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[0.7rem] tracking-[0.14em] uppercase text-offwhite/55">
          <span>
            © {year} {settings.brand_name}
            {settings.is_provisional_brand ? ' — WORKING BRAND IDENTITY' : ''}
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/privacy" className="hover:text-offwhite transition-colors">
              Privacy Notice
            </Link>
            <Link href="/terms" className="hover:text-offwhite transition-colors">
              Terms of Use
            </Link>
            {settings.is_provisional_brand && (
              <span className="text-champagne/85">COMPANY INCORPORATION PENDING</span>
            )}
          </div>
        </div>

        <p className="mt-6 text-xs text-offwhite/45 leading-relaxed max-w-4xl">
          {settings.legal_status_disclaimer} Exclusive property sales representation only — no
          rentals, short-let accommodation, or off-plan development marketing. Editorial
          architectural imagery on brand and neighbourhood pages is illustrative and never presented
          as active property inventory.
        </p>
      </div>
    </footer>
  );
}
