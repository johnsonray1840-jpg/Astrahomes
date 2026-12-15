import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { getPublicSiteContext } from '@/lib/db/public-repository';

export const metadata: Metadata = {
  title: 'Our Founders',
  description:
    'Meet the Co-Founders of Astra Homes—Divine (Property Advisory & Client Relations) and Praise Godswill Sunday (Strategy, Technology & Brand Experience).',
  alternates: { canonical: '/founders' },
};

export default async function FoundersPage() {
  const { founders, siteSettings } = await getPublicSiteContext();

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">FOUNDING LEADERSHIP · EQUAL PRINCIPALS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Personal Advisory. <em className="italic">Modern Brokerage Systems.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Astra Homes brings together on-the-ground property sourcing and client negotiation with
            deliberate brand, digital product, and operational architecture.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-ivory">
        <div className="editorial-shell space-y-14">
          {founders.map((founder, index) => (
            <article
              key={founder.id}
              className="bg-offwhite border border-stone grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
            >
              <div className="lg:col-span-4 aspect-[4/5] w-full bg-offwhite relative flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-stone overflow-hidden">
                {founder.portrait_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={founder.portrait_url}
                    alt={founder.full_name}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <>
                    <span
                      aria-hidden="true"
                      className="font-editorial text-8xl sm:text-9xl text-charcoal/25 select-none"
                    >
                      {founder.portrait_initials}
                    </span>
                    <span className="mt-4 text-[0.65rem] tracking-[0.18em] uppercase text-muted text-center">
                      Professional Founder Portrait Placeholder
                    </span>
                  </>
                )}
                <span className="absolute top-4 left-4 px-2.5 py-1 bg-charcoal text-offwhite text-[0.62rem] tracking-[0.16em] uppercase">
                  0{index + 1} / CO-FOUNDER
                </span>
              </div>

              <div className="lg:col-span-8 p-7 sm:p-11 space-y-6">
                <div className="pb-5 border-b border-stone">
                  <p className="eyebrow-label text-champagne-dark mb-2">{founder.title}</p>
                  <h2 className="font-editorial text-4xl sm:text-5xl text-charcoal">
                    {founder.full_name}
                  </h2>
                  {founder.legal_name_note && (
                    <p className="mt-1.5 text-xs text-muted">{founder.legal_name_note}</p>
                  )}
                </div>

                <p className="text-sm sm:text-base text-body-muted leading-relaxed">
                  {founder.biography}
                </p>

                <div>
                  <h3 className="eyebrow-label text-charcoal mb-4">
                    Core Areas of Responsibility
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="list">
                    {founder.responsibilities.map((resp) => (
                      <li
                        key={resp}
                        className="flex items-start gap-2.5 p-3 bg-ivory/60 border border-stone/70 text-xs sm:text-sm text-charcoal"
                      >
                        <Check
                          className="w-4 h-4 text-champagne-dark shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}

          <div className="p-6 sm:p-8 bg-offwhite border border-stone flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="eyebrow-label text-muted">GOVERNANCE & INCORPORATION NOTE</p>
              <p className="text-xs sm:text-sm text-body-muted leading-relaxed">
                {siteSettings.company_structure_note} Portraits and final statutory director filings
                are maintained through the private administration suite.
              </p>
            </div>
            <Link
              href="/contact"
              className="self-start md:self-auto inline-flex items-center gap-2.5 min-h-[48px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors shrink-0"
            >
              <span>Arrange a Consultation</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
