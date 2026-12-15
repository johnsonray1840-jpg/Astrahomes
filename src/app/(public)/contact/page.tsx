import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { buildWhatsAppUrl } from '@/lib/domain/format';
import { ContactConsultationForm } from '@/components/public/ContactConsultationForm';

export const metadata: Metadata = {
  title: 'Contact & Consultations',
  description:
    'Contact the Astra Homes advisory desk in Lagos for private property acquisition enquiries, property owner representation, or consultation requests.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const { siteSettings } = await getPublicSiteContext();
  const whatsappHref = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    'Good day Astra Homes, I would like to arrange a private property consultation.'
  );

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">ADVISORY DESK · LAGOS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Begin a Private <em className="italic">Conversation.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Reach out to discuss acquiring a residence, land plot, or commercial asset, or to
            explore formal representation for a property you intend to sell.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-ivory">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-offwhite border border-stone p-7 sm:p-8 space-y-6">
              <div>
                <p className="eyebrow-label text-champagne-dark mb-2">OFFICIAL CHANNELS</p>
                <h2 className="font-editorial text-3xl text-charcoal">Direct Contact</h2>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3 pb-4 border-b border-stone/70">
                  <MapPin className="w-4 h-4 text-champagne-dark mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted">Market Focus</p>
                    <p className="font-medium text-charcoal mt-0.5">
                      {siteSettings.office_location_label}
                    </p>
                    {siteSettings.office_address && (
                      <p className="text-body-muted mt-1">{siteSettings.office_address}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 pb-4 border-b border-stone/70">
                  <Phone className="w-4 h-4 text-champagne-dark mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted">Telephone</p>
                    {siteSettings.official_phone ? (
                      <a
                        href={`tel:${siteSettings.official_phone}`}
                        className="font-medium text-charcoal hover:text-champagne-dark mt-0.5 inline-block"
                      >
                        {siteSettings.official_phone}
                      </a>
                    ) : (
                      <p className="text-xs text-muted mt-0.5">
                        Official company telephone line will be published upon final launch
                        configuration.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 pb-4 border-b border-stone/70">
                  <Mail className="w-4 h-4 text-champagne-dark mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted">Email</p>
                    {siteSettings.official_email ? (
                      <a
                        href={`mailto:${siteSettings.official_email}`}
                        className="font-medium text-charcoal hover:text-champagne-dark mt-0.5 inline-block break-all"
                      >
                        {siteSettings.official_email}
                      </a>
                    ) : (
                      <p className="text-xs text-muted mt-0.5">
                        Official domain email will be published upon final domain provisioning.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle
                    className="w-4 h-4 text-champagne-dark mt-1 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted">WhatsApp</p>
                    {whatsappHref ? (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-emerald-900 underline underline-offset-4 mt-0.5 inline-block"
                      >
                        Start Direct WhatsApp Conversation ↗
                      </a>
                    ) : (
                      <p className="text-xs text-muted mt-0.5">
                        WhatsApp click-to-chat activates automatically once the official WhatsApp
                        number is configured in Site Settings.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-charcoal text-offwhite p-7 space-y-4">
              <p className="eyebrow-label text-champagne">DEDICATED WORKFLOWS</p>
              <p className="text-xs text-offwhite/75 leading-relaxed">
                For detailed acquisition criteria or property owner submissions, you may also use our
                structured intake forms:
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/enquire"
                  className="px-4 py-2.5 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  Private Buyer Brief ↗
                </Link>
                <Link
                  href="/sell"
                  className="px-4 py-2.5 border border-white/30 text-offwhite text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  Sell With Us ↗
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactConsultationForm />
          </div>
        </div>
      </section>
    </div>
  );
}
