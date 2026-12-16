import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ShieldCheck, Compass, FileCheck2, Handshake } from 'lucide-react';
import {
  EDITORIAL_CATEGORY_PREVIEWS,
  LOCATION_TIER_METADATA,
  PRICE_SEGMENTS,
} from '@/lib/domain/constants';
import {
  getPublicSiteContext,
  listPublishedProperties,
} from '@/lib/db/public-repository';
import { PropertyCard } from '@/components/public/PropertyCard';

export default async function HomePage() {
  const [{ siteSettings, founders, locations }, featuredResult, latestPublished] =
    await Promise.all([
      getPublicSiteContext(),
      listPublishedProperties({ featuredOnly: true, pageSize: 3 }),
      listPublishedProperties({ pageSize: 3 }),
    ]);

  const showcaseProperties =
    featuredResult.items.length > 0 ? featuredResult.items : latestPublished.items;

  const ultraLocations = locations.filter((l) => l.market_tier === 'ultra_premium');
  const primeLocations = locations.filter((l) => l.market_tier === 'prime_lagos');
  const emergingLocations = locations.filter((l) => l.market_tier === 'emerging_luxury');
  const mainlandLocations = locations.filter((l) => l.market_tier === 'premium_mainland');

  return (
    <div>
      {/* 1. CINEMATIC VELORÉ-INSPIRED HERO */}
      <section
        aria-labelledby="hero-headline"
        className="relative min-h-[min(860px,calc(100svh-6.75rem))] bg-obsidian text-offwhite overflow-hidden flex flex-col justify-between"
      >
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=85"
            alt="Contemporary luxury architectural residence set within landscaped grounds"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center scale-[1.015]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-obsidian/88 via-obsidian/55 to-obsidian/28"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-transparent to-obsidian/35"
          />
        </div>

        {/* Architectural Top Coordinate Bar */}
        <div className="relative z-10 editorial-shell pt-6 sm:pt-8 flex items-center justify-between gap-4 text-[0.65rem] tracking-[0.22em] uppercase text-offwhite/70">
          <span>PRIVATE SALES BROKERAGE & ADVISORY</span>
          <span className="hidden sm:inline">01 — LAGOS, NIGERIA</span>
        </div>

        {/* Oversized Editorial Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none relative z-10 editorial-shell my-4 sm:my-6 overflow-hidden"
        >
          <p className="font-editorial text-[clamp(4.8rem,19vw,18rem)] leading-[0.78] tracking-[-0.04em] text-offwhite/[0.11]">
            ASTRA
          </p>
        </div>

        {/* Hero Main Editorial Copy */}
        <div className="relative z-10 editorial-shell pb-10 sm:pb-14">
          <div className="max-w-2xl">
            <p className="eyebrow-label text-champagne mb-4">{siteSettings.hero_eyebrow}</p>
            <h1
              id="hero-headline"
              className="font-editorial text-[clamp(2.65rem,1.5rem+4.5vw,5.6rem)] leading-[0.94] text-offwhite mb-6"
            >
              {siteSettings.hero_headline}
            </h1>
            <p className="text-offwhite/80 text-sm sm:text-base leading-relaxed max-w-xl mb-8">
              {siteSettings.hero_supporting_text}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
              <Link
                href="/properties"
                className="inline-flex items-center justify-between sm:justify-center gap-5 min-h-[52px] px-7 py-3.5 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
              >
                <span>Explore Properties</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/enquire"
                className="inline-flex items-center justify-between sm:justify-center gap-3 min-h-[52px] px-6 py-3.5 border border-offwhite/45 text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:border-champagne hover:text-champagne transition-colors"
              >
                <span>Private Property Enquiry</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-12 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-[0.65rem] tracking-[0.2em] uppercase text-offwhite/65">
            <span>RESIDENTIAL · LAND · COMMERCIAL SALES</span>
            <span className="hidden md:inline">{siteSettings.positioning_statement}</span>
            <span>06° 27′ N / 03° 24′ E</span>
          </div>
        </div>
      </section>

      {/* 2. INTRODUCTION TO ASTRA HOMES */}
      <section className="py-20 sm:py-28 bg-ivory border-b border-stone">
        <div className="editorial-shell">
          <p className="eyebrow-label text-muted">
            01 <span className="text-champagne-dark px-1.5">/</span> THE ASTRA PERSPECTIVE
          </p>
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-7">
              <h2 className="font-editorial text-[clamp(2.25rem,1.4rem+3.2vw,4.5rem)] leading-[0.98] text-charcoal">
                Exceptional properties.{' '}
                <em className="italic text-charcoal/85">Thoughtfully represented.</em>
              </h2>
            </div>
            <div className="lg:col-span-5 space-y-5 text-body-muted">
              <p className="text-lg text-charcoal leading-relaxed">
                Acquiring or divesting significant property in Lagos requires more than a listing
                board—it calls for verified authority, quiet diligence, and structured representation.
              </p>
              <p className="text-sm leading-relaxed">
                Astra Homes operates exclusively as a property sales brokerage and advisory desk. We
                represent verified residential residences, estate land, and commercial buildings
                under written owner mandates—connecting sellers with qualified buyers cleanly and
                discreetly.
              </p>
              <Link
                href="/about"
                className="inline-flex items-center gap-4 pt-2 pb-2 border-b border-charcoal text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:text-champagne-dark hover:border-champagne-dark transition-colors"
              >
                <span>Read Our Firm Philosophy</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED / LIVE REPRESENTED PROPERTIES */}
      <section className="py-20 sm:py-28 bg-offwhite border-b border-stone">
        <div className="editorial-shell">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-stone">
            <div>
              <p className="eyebrow-label text-muted mb-3">
                02 <span className="text-champagne-dark px-1.5">/</span> REPRESENTED PORTFOLIO
              </p>
              <h2 className="font-editorial text-[clamp(2.2rem,1.3rem+3vw,4.25rem)] leading-none text-charcoal">
                Selected Mandates <em className="italic">for Sale.</em>
              </h2>
            </div>
            <Link
              href="/properties"
              className="inline-flex items-center gap-3 self-start md:self-auto min-h-[48px] px-6 border border-charcoal text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:bg-charcoal hover:text-offwhite transition-colors"
            >
              <span>View Entire Catalogue</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {showcaseProperties.length > 0 ? (
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {showcaseProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="mt-12 bg-ivory border border-stone p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <span className="inline-block px-3 py-1 bg-offwhite border border-champagne/60 text-[0.65rem] font-semibold tracking-[0.18em] uppercase text-charcoal">
                  Curated Inventory Integrity
                </span>
                <h3 className="font-editorial text-3xl sm:text-4xl text-charcoal">
                  Our inaugural verified collection is currently in due diligence.
                </h3>
                <p className="text-sm text-body-muted leading-relaxed max-w-2xl">
                  Astra Homes never publishes placeholder listings or unverified properties. Every
                  residence, land parcel, and commercial asset appears here only after written
                  owner authority, identity confirmation, and genuine photography review are
                  completed. Share your acquisition brief to be matched privately.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  href="/enquire"
                  className="inline-flex items-center justify-between min-h-[50px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
                >
                  <span>Submit Private Buyer Brief</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/sell"
                  className="inline-flex items-center justify-between min-h-[50px] px-6 border border-charcoal text-charcoal text-xs font-semibold tracking-[0.15em] uppercase hover:bg-charcoal hover:text-offwhite transition-colors"
                >
                  <span>Discuss Selling a Property</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* Market Pricing Segments Bar */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PRICE_SEGMENTS.map((seg) => (
              <Link
                key={seg.key}
                href={`/properties?segment=${seg.key}`}
                className="group p-5 bg-ivory/75 border border-stone hover:border-charcoal transition-colors flex flex-col justify-between"
              >
                <span className="eyebrow-label text-champagne-dark">{seg.label} Segment</span>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-editorial text-2xl text-charcoal">{seg.rangeLabel}</span>
                  <ArrowUpRight
                    className="w-4 h-4 text-muted group-hover:text-charcoal shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CURATED PROPERTY CATEGORIES (Disclosed Editorial Previews) */}
      <section className="py-20 sm:py-28 bg-ivory-deep border-b border-stone">
        <div className="editorial-shell">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="eyebrow-label text-muted mb-3">
                03 <span className="text-champagne-dark px-1.5">/</span> ASSET DISCIPLINES
              </p>
              <h2 className="font-editorial text-[clamp(2.2rem,1.3rem+3vw,4.25rem)] leading-none text-charcoal">
                Focused Exclusively <em className="italic">on Property Sales.</em>
              </h2>
            </div>
            <p className="text-xs tracking-[0.14em] uppercase text-champagne-dark font-semibold">
              EDITORIAL CATEGORY IMAGERY · NOT ACTIVE LISTINGS
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
            {EDITORIAL_CATEGORY_PREVIEWS.map((item, idx) => (
              <article
                key={item.index}
                className={`${idx === 0 || idx === 4 ? 'md:col-span-2' : ''} group bg-offwhite border border-stone overflow-hidden`}
              >
                <div
                  className={`grid grid-cols-1 ${
                    idx === 0 || idx === 4 ? 'lg:grid-cols-12' : ''
                  }`}
                >
                  <div
                    className={`editorial-image-frame ${
                      idx === 0 || idx === 4
                        ? 'lg:col-span-7 aspect-[16/10]'
                        : 'aspect-[16/10]'
                    }`}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      className="object-cover"
                    />
                    <span className="absolute top-4 left-4 px-2.5 py-1 bg-obsidian/80 text-offwhite text-[0.62rem] tracking-[0.16em] uppercase">
                      {item.index}
                    </span>
                  </div>
                  <div
                    className={`${
                      idx === 0 || idx === 4 ? 'lg:col-span-5' : ''
                    } p-6 sm:p-8 flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="eyebrow-label text-muted">{item.kicker}</span>
                        <span className="text-[0.6rem] tracking-[0.14em] uppercase px-2 py-0.5 border border-champagne/60 text-champagne-dark">
                          Category Preview
                        </span>
                      </div>
                      <h3 className="font-editorial text-3xl text-charcoal mb-3">{item.title}</h3>
                      <p className="text-sm text-body-muted leading-relaxed">{item.description}</p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-stone/70 flex items-center justify-between">
                      <Link
                        href={`/properties?category=${item.category}`}
                        className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:text-champagne-dark"
                      >
                        <span>Browse {item.category}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/enquire"
                        className="text-xs text-muted hover:text-charcoal underline underline-offset-4"
                      >
                        Submit Brief
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LAGOS LOCATION COLLECTIONS (All 16 Neighbourhoods Grouped by Market Tier) */}
      <section className="py-20 sm:py-28 bg-ivory border-b border-stone">
        <div className="editorial-shell">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="eyebrow-label text-muted mb-3">
                04 <span className="text-champagne-dark px-1.5">/</span> LAGOS ENCLAVES
              </p>
              <h2 className="font-editorial text-[clamp(2.2rem,1.3rem+3vw,4.25rem)] leading-none text-charcoal">
                Sixteen Distinct <em className="italic">Lagos Neighbourhoods.</em>
              </h2>
            </div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-3 self-start md:self-auto min-h-[48px] px-6 border border-charcoal text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:bg-charcoal hover:text-offwhite transition-colors"
            >
              <span>Explore All 16 Locations</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(
              [
                {
                  tier: 'ultra_premium' as const,
                  items: ultraLocations,
                  image:
                    'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85',
                },
                {
                  tier: 'prime_lagos' as const,
                  items: primeLocations,
                  image:
                    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85',
                },
                {
                  tier: 'emerging_luxury' as const,
                  items: emergingLocations,
                  image:
                    'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1400&q=85',
                },
                {
                  tier: 'premium_mainland' as const,
                  items: mainlandLocations,
                  image:
                    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85',
                },
              ]
            ).map((group) => {
              const meta = LOCATION_TIER_METADATA[group.tier];
              return (
                <article
                  key={group.tier}
                  className="relative min-h-[380px] bg-charcoal text-offwhite overflow-hidden border border-stone flex flex-col justify-between p-7 sm:p-9"
                >
                  <Image
                    src={group.image}
                    alt={`Editorial architectural mood representing ${meta.label}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover opacity-45"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-obsidian/92 via-obsidian/55 to-obsidian/35"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2 text-[0.65rem] tracking-[0.2em] uppercase text-champagne">
                    <span>{meta.indexLabel}</span>
                    {group.items.length > 0 && <span>{group.items.length} ENCLAVES</span>}
                  </div>

                  <div className="relative z-10 mt-16">
                    <h3 className="font-editorial text-3xl sm:text-4xl text-offwhite mb-2">
                      {meta.label}
                    </h3>
                    <p className="text-xs sm:text-sm text-offwhite/75 mb-5 max-w-lg">
                      {meta.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((loc) => (
                        <Link
                          key={loc.id}
                          href={`/locations/${loc.slug}`}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 bg-obsidian/75 border border-white/25 text-xs text-offwhite hover:border-champagne hover:text-champagne transition-colors"
                        >
                          <span>{loc.name}</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. WHY ASTRA HOMES & OUR APPROACH TO PROPERTY REPRESENTATION */}
      <section className="py-20 sm:py-28 bg-charcoal text-offwhite">
        <div className="editorial-shell">
          <div className="max-w-2xl">
            <p className="eyebrow-label text-champagne mb-3">
              05 <span className="text-offwhite/40 px-1.5">/</span> OUR REPRESENTATION DISCIPLINE
            </p>
            <h2 className="font-editorial text-[clamp(2.3rem,1.4rem+3.2vw,4.6rem)] leading-[0.96]">
              Why Principals & Buyers <em className="italic">Choose Discretion.</em>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-offwhite/75 leading-relaxed">
              Every engagement at Astra Homes is governed by clear seller authority, verified
              information, and direct founder involvement from first conversation to completion.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: FileCheck2,
                step: '01',
                title: 'Written Mandate First',
                copy: 'We never market a property without confirmed owner or representative identity and a formal written marketing mandate.',
              },
              {
                icon: ShieldCheck,
                step: '02',
                title: 'Verified Presentation',
                copy: 'Genuine photography, reviewed measurements, and transparent title status—never misleading stock photos disguised as listings.',
              },
              {
                icon: Compass,
                step: '03',
                title: 'Qualified Buyer Matching',
                copy: 'Our Private Property Brief filters enquiries by acquisition timeline, budget, and enclave before arranging private viewings.',
              },
              {
                icon: Handshake,
                step: '04',
                title: 'Structured Negotiation',
                copy: 'Coordinated inspections, documented offers, and disciplined transaction follow-through aligned with legal counsel.',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.step}
                  className="p-6 sm:p-7 bg-charcoal-soft border border-white/12 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-editorial text-2xl text-champagne">{pillar.step}</span>
                      <Icon className="w-5 h-5 text-champagne" aria-hidden="true" />
                    </div>
                    <h3 className="font-editorial text-2xl text-offwhite mb-2.5">{pillar.title}</h3>
                    <p className="text-xs sm:text-sm text-offwhite/70 leading-relaxed">
                      {pillar.copy}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. PRIVATE PROPERTY ENQUIRIES & SELL WITH US DUAL CALLS TO ACTION */}
      <section className="py-20 sm:py-28 bg-offwhite border-b border-stone">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-8 sm:p-12 bg-ivory border border-stone flex flex-col justify-between">
            <div>
              <p className="eyebrow-label text-champagne-dark mb-3">
                06 / PRIVATE PROPERTY ENQUIRIES
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-tight text-charcoal mb-4">
                Tell us what <em className="italic">you are seeking.</em>
              </h2>
              <p className="text-sm text-body-muted leading-relaxed mb-8">
                Rather than relying solely on public catalogues, submit a confidential acquisition
                brief detailing your preferred Lagos neighbourhoods, architectural requirements,
                budget, and timeline.
              </p>
            </div>
            <Link
              href="/enquire"
              className="self-start inline-flex items-center gap-3 min-h-[50px] px-7 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
            >
              <span>Begin Private Property Brief</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="p-8 sm:p-12 bg-charcoal text-offwhite border border-charcoal flex flex-col justify-between">
            <div>
              <p className="eyebrow-label text-champagne mb-3">07 / SELL WITH ASTRA HOMES</p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-tight text-offwhite mb-4">
                Considering <em className="italic">a property sale?</em>
              </h2>
              <p className="text-sm text-offwhite/75 leading-relaxed mb-8">
                We partner with landlords, family estates, corporate owners, and authorised
                representatives to position residential, land, and commercial properties before
                serious buyers.
              </p>
            </div>
            <Link
              href="/sell"
              className="self-start inline-flex items-center gap-3 min-h-[50px] px-7 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
            >
              <span>Discuss Owner Representation</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. FOUNDERS INTRODUCTION */}
      <section className="py-20 sm:py-28 bg-ivory">
        <div className="editorial-shell">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="eyebrow-label text-muted mb-3">
                08 <span className="text-champagne-dark px-1.5">/</span> LEADERSHIP
              </p>
              <h2 className="font-editorial text-[clamp(2.2rem,1.3rem+3vw,4.25rem)] leading-none text-charcoal">
                Complementary Discipline. <em className="italic">Shared Standards.</em>
              </h2>
            </div>
            <Link
              href="/founders"
              className="inline-flex items-center gap-3 self-start md:self-auto min-h-[48px] px-6 border border-charcoal text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:bg-charcoal hover:text-offwhite transition-colors"
            >
              <span>Full Founder Profiles</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {founders.map((founder) => (
              <article
                key={founder.id}
                className="bg-offwhite border border-stone overflow-hidden grid grid-cols-1 sm:grid-cols-[220px_1fr] lg:grid-cols-[250px_1fr]"
              >
                <div className="relative aspect-[4/5] w-full bg-offwhite border-b sm:border-b-0 sm:border-r border-stone overflow-hidden flex items-center justify-center">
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
                        className="font-editorial text-7xl text-charcoal/25 select-none"
                      >
                        {founder.portrait_initials}
                      </span>
                      <span className="absolute bottom-3 left-4 text-[0.6rem] tracking-[0.16em] uppercase text-muted">
                        Portrait Placeholder
                      </span>
                    </>
                  )}
                </div>

                <div className="p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <p className="eyebrow-label text-champagne-dark mb-2">{founder.title}</p>
                    <h3 className="font-editorial text-3xl text-charcoal mb-3">
                      {founder.full_name}
                    </h3>
                    <p className="text-sm text-body-muted leading-relaxed">{founder.biography}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-stone/70 flex items-center justify-between text-xs text-muted">
                    <span>Co-Founder · Equal Principal</span>
                    <Link
                      href="/founders"
                      className="font-semibold tracking-[0.12em] uppercase text-charcoal hover:text-champagne-dark"
                    >
                      Responsibilities ↗
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
