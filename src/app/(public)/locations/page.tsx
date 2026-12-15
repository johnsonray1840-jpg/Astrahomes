import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { LOCATION_TIER_METADATA } from '@/lib/domain/constants';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import type { LocationMarketTier } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Lagos Luxury Property Locations',
  description:
    'Explore Astra Homes neighbourhood guides across 16 premier Lagos residential and commercial locations, from Banana Island and Old Ikoyi to Victoria Island, Lekki, and Ikeja GRA.',
  alternates: { canonical: '/locations' },
};

const TIER_ORDER: LocationMarketTier[] = [
  'ultra_premium',
  'prime_lagos',
  'emerging_luxury',
  'premium_mainland',
];

export default async function LocationsDirectoryPage() {
  const { locations } = await getPublicSiteContext();

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">LAGOS GEOGRAPHY · 16 ENCLAVES</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Distinct Places. <em className="italic">Considered Representation.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Our property acquisition and owner representation work spans sixteen carefully selected
            Lagos neighbourhoods across waterfront islands, coastal commercial hubs, emerging Lekki
            corridors, and heritage mainland estates.
          </p>
        </div>
      </section>

      <div className="bg-ivory py-16 sm:py-24 space-y-20">
        {TIER_ORDER.map((tier) => {
          const meta = LOCATION_TIER_METADATA[tier];
          const tierLocations = locations.filter((l) => l.market_tier === tier);

          return (
            <section key={tier} className="editorial-shell">
              <div className="pb-8 border-b border-stone flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="eyebrow-label text-champagne-dark mb-2">{meta.indexLabel}</p>
                  <h2 className="font-editorial text-4xl sm:text-5xl text-charcoal">
                    {meta.label}
                  </h2>
                </div>
                <p className="text-sm text-body-muted max-w-md">{meta.description}</p>
              </div>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {tierLocations.map((loc) => (
                  <article
                    key={loc.id}
                    className="group bg-offwhite border border-stone hover:border-champagne transition-colors flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      <Link
                        href={`/locations/${loc.slug}`}
                        className="block editorial-image-frame aspect-[16/10]"
                      >
                        <Image
                          src={loc.editorial_image_url}
                          alt={loc.editorial_image_alt}
                          fill
                          sizes="(max-width: 1024px) 100vw, 33vw"
                          className="object-cover"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-obsidian/80 text-offwhite text-[0.6rem] tracking-[0.16em] uppercase">
                          Editorial Mood
                        </span>
                      </Link>

                      <div className="p-6 sm:p-7">
                        <h3 className="font-editorial text-3xl text-charcoal mb-2">
                          <Link
                            href={`/locations/${loc.slug}`}
                            className="hover:text-champagne-dark"
                          >
                            {loc.name}
                          </Link>
                        </h3>
                        <p className="text-sm text-body-muted leading-relaxed">
                          {loc.short_summary}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 sm:px-7 py-4 bg-ivory/60 border-t border-stone/70 flex items-center justify-between text-xs">
                      <span className="text-muted">
                        {loc.published_property_count && loc.published_property_count > 0
                          ? `${loc.published_property_count} Published Mandate${loc.published_property_count === 1 ? '' : 's'}`
                          : 'Private Brief Sourcing'}
                      </span>
                      <Link
                        href={`/locations/${loc.slug}`}
                        className="inline-flex items-center gap-1.5 font-semibold tracking-[0.14em] uppercase text-charcoal group-hover:text-champagne-dark"
                      >
                        <span>Explore</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
