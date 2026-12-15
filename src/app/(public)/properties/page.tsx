import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  getPublicSiteContext,
  listPublishedProperties,
} from '@/lib/db/public-repository';
import { PropertyCatalogueFilters } from '@/components/public/PropertyCatalogueFilters';
import { PropertyCard } from '@/components/public/PropertyCard';
import type {
  PriceSegmentKey,
  PropertyCategory,
  PropertySubcategory,
} from '@/types/domain';

export const metadata: Metadata = {
  title: 'Properties for Sale in Lagos',
  description:
    'Browse verified residential homes, luxury apartments, estate land, and commercial buildings available exclusively for sale across prime Lagos neighbourhoods.',
  alternates: { canonical: '/properties' },
};

export default async function PropertiesCataloguePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (key: string) => {
    const v = sp[key];
    return typeof v === 'string' ? v.trim() : '';
  };

  const q = str('q');
  const category = str('category') as PropertyCategory | '';
  const subcategory = str('subcategory') as PropertySubcategory | '';
  const location = str('location');
  const segment = str('segment') as PriceSegmentKey | '';
  const minPriceStr = str('minPrice');
  const maxPriceStr = str('maxPrice');
  const bedroomsStr = str('bedrooms');
  const bathroomsStr = str('bathrooms');
  const sort = (str('sort') || 'newest') as 'newest' | 'price_desc' | 'price_asc';
  const page = Math.max(1, Number(str('page') || '1') || 1);

  const minPriceNgn = minPriceStr ? Number(minPriceStr) : null;
  const maxPriceNgn = maxPriceStr ? Number(maxPriceStr) : null;
  const minBedrooms = bedroomsStr ? Number(bedroomsStr) : null;
  const minBathrooms = bathroomsStr ? Number(bathroomsStr) : null;

  const [{ locations }, catalogue] = await Promise.all([
    getPublicSiteContext(),
    listPublishedProperties({
      query: q,
      category,
      subcategory,
      locationSlug: location,
      priceSegment: segment,
      minPriceNgn: Number.isFinite(minPriceNgn) ? minPriceNgn : null,
      maxPriceNgn: Number.isFinite(maxPriceNgn) ? maxPriceNgn : null,
      minBedrooms: Number.isFinite(minBedrooms) ? minBedrooms : null,
      minBathrooms: Number.isFinite(minBathrooms) ? minBathrooms : null,
      sort,
      page,
      pageSize: 9,
    }),
  ]);

  function buildPageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (subcategory) params.set('subcategory', subcategory);
    if (location) params.set('location', location);
    if (segment) params.set('segment', segment);
    if (minPriceStr) params.set('minPrice', minPriceStr);
    if (maxPriceStr) params.set('maxPrice', maxPriceStr);
    if (bedroomsStr) params.set('bedrooms', bedroomsStr);
    if (bathroomsStr) params.set('bathrooms', bathroomsStr);
    if (sort && sort !== 'newest') params.set('sort', sort);
    params.set('page', String(targetPage));
    return `/properties?${params.toString()}`;
  }

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">THE REPRESENTED COLLECTION · LAGOS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Verified Properties <em className="italic">Exclusively for Sale.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Every listing published here represents an existing residential, land, or commercial
            property represented under written owner authority following administrative review.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-ivory">
        <div className="editorial-shell space-y-10">
          <PropertyCatalogueFilters
            locations={locations}
            totalCount={catalogue.totalCount}
            current={{
              q,
              category,
              subcategory,
              location,
              segment,
              minPrice: minPriceStr,
              maxPrice: maxPriceStr,
              bedrooms: bedroomsStr,
              bathrooms: bathroomsStr,
              sort,
            }}
          />

          {catalogue.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {catalogue.items.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>

              {catalogue.totalPages > 1 && (
                <nav
                  aria-label="Catalogue pagination"
                  className="pt-8 border-t border-stone flex items-center justify-between gap-4"
                >
                  {catalogue.page > 1 ? (
                    <Link
                      href={buildPageHref(catalogue.page - 1)}
                      className="inline-flex items-center min-h-[48px] px-5 border border-charcoal text-xs font-semibold tracking-[0.15em] uppercase"
                    >
                      ← Previous Page
                    </Link>
                  ) : (
                    <span />
                  )}

                  <span className="text-xs tracking-[0.14em] uppercase text-body-muted">
                    Page {catalogue.page} of {catalogue.totalPages}
                  </span>

                  {catalogue.page < catalogue.totalPages ? (
                    <Link
                      href={buildPageHref(catalogue.page + 1)}
                      className="inline-flex items-center min-h-[48px] px-5 border border-charcoal text-xs font-semibold tracking-[0.15em] uppercase"
                    >
                      Next Page →
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          ) : (
            <div className="bg-offwhite border border-stone p-8 sm:p-14 text-center max-w-3xl mx-auto space-y-5">
              <p className="eyebrow-label text-champagne-dark">CURATED COLLECTION NOTICE</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-charcoal">
                {q || category || subcategory || location || segment || minPriceStr || maxPriceStr
                  ? 'No published mandates match your current filter selection.'
                  : 'Our live collection is currently being curated for publication.'}
              </h2>
              <p className="text-sm text-body-muted leading-relaxed">
                We publish exclusively genuine properties backed by written owner mandates and
                completed documentation checks—never fabricated inventory. Submit a confidential
                Private Property Brief so our advisory desk can match your requirements directly.
              </p>
              <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/enquire"
                  className="inline-flex items-center gap-3 min-h-[50px] px-7 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
                >
                  <span>Submit Private Buyer Brief</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {(q || category || subcategory || location || segment || minPriceStr || maxPriceStr) && (
                  <Link
                    href="/properties"
                    className="inline-flex items-center min-h-[50px] px-6 border border-stone text-xs font-semibold tracking-[0.15em] uppercase text-charcoal hover:border-charcoal"
                  >
                    Reset Filters
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
