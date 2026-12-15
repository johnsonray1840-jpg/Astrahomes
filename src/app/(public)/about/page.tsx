import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getPublicSiteContext } from '@/lib/db/public-repository';

export const metadata: Metadata = {
  title: 'About Astra Homes',
  description:
    'Learn about Astra Homes—our brand story, vision, mission, sales-only representation philosophy, and commitment to transparency across Lagos real estate.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const { siteSettings, founders } = await getPublicSiteContext();

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">ABOUT ASTRA HOMES · LAGOS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            {siteSettings.positioning_statement}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Astra Homes is a luxury real estate brokerage and property advisory brand focused on
            representing residential, land, and commercial properties exclusively for sale in Lagos,
            Nigeria.
          </p>
        </div>
      </section>

      {/* Story & Philosophy */}
      <section className="py-16 sm:py-24 bg-offwhite border-b border-stone">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="eyebrow-label text-champagne-dark">01 / OUR STORY & PURPOSE</p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-charcoal leading-tight">
              Built for Clarity in High-Value <em className="italic">Property Decisions.</em>
            </h2>
            <p className="text-base text-charcoal leading-relaxed">
              Astra Homes was conceived by two equal co-founders who observed a clear gap in Lagos
              property representation: serious buyers and property owners often navigate fragmented
              listings, unverified marketing claims, and informal agency chains.
            </p>
            <p className="text-sm text-body-muted leading-relaxed">
              Rather than operating an overcrowded listing portal or mixing rentals, short-lets, and
              speculative off-plan promotions, Astra Homes concentrates strictly on existing
              property sales—pairing relationship-led advisory with disciplined digital operations.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] bg-stone overflow-hidden border border-stone">
              <Image
                src="https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1600&q=85"
                alt="Editorial architectural photograph illustrating Astra Homes brand aesthetic"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-obsidian/80 text-offwhite text-[0.6rem] tracking-[0.16em] uppercase">
                EDITORIAL BRAND IMAGERY (ED-ARCH-DETAIL)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Vision, Mission & Commitment */}
      <section className="py-16 sm:py-24 bg-ivory border-b border-stone">
        <div className="editorial-shell grid grid-cols-1 md:grid-cols-3 gap-7">
          <article className="p-8 bg-offwhite border border-stone">
            <p className="eyebrow-label text-champagne-dark mb-3">OUR VISION</p>
            <h3 className="font-editorial text-3xl text-charcoal mb-3">
              A Trusted Standard for Property Representation
            </h3>
            <p className="text-sm text-body-muted leading-relaxed">
              To build a disciplined Nigerian real estate brokerage recognised for integrity of
              inventory, thoughtful presentation, and dependable execution across prime markets.
            </p>
          </article>

          <article className="p-8 bg-offwhite border border-stone">
            <p className="eyebrow-label text-champagne-dark mb-3">OUR MISSION</p>
            <h3 className="font-editorial text-3xl text-charcoal mb-3">
              Connecting Verified Owners & Qualified Buyers
            </h3>
            <p className="text-sm text-body-muted leading-relaxed">
              To represent property owners under clear written mandates while guiding prospective
              buyers through accurate information, structured inspections, and transparent sales
              processes.
            </p>
          </article>

          <article className="p-8 bg-offwhite border border-stone">
            <p className="eyebrow-label text-champagne-dark mb-3">TRANSPARENCY & LEGAL STATUS</p>
            <h3 className="font-editorial text-3xl text-charcoal mb-3">
              Honest Governance From Day One
            </h3>
            <p className="text-sm text-body-muted leading-relaxed">
              {siteSettings.legal_status_disclaimer}
            </p>
          </article>
        </div>
      </section>

      {/* Founders Summary */}
      <section className="py-16 sm:py-24 bg-offwhite">
        <div className="editorial-shell">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="eyebrow-label text-muted mb-2">02 / FOUNDING PRINCIPALS</p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-charcoal">Our Founders</h2>
            </div>
            <Link
              href="/founders"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:text-champagne-dark"
            >
              <span>View Detailed Responsibilities</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {founders.map((f) => (
              <div key={f.id} className="p-8 bg-ivory border border-stone">
                <p className="eyebrow-label text-champagne-dark mb-2">{f.title}</p>
                <h3 className="font-editorial text-3xl text-charcoal mb-3">{f.full_name}</h3>
                <p className="text-sm text-body-muted leading-relaxed">{f.biography}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
