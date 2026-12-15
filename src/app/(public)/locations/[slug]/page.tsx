import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getLocationWithProperties } from '@/lib/db/public-repository';
import { PropertyCard } from '@/components/public/PropertyCard';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await getLocationWithProperties(slug);
  if (!bundle) {
    return { title: 'Location Not Found' };
  }

  return {
    title: bundle.location.seo_title,
    description: bundle.location.seo_description,
    alternates: { canonical: `/locations/${bundle.location.slug}` },
    openGraph: {
      title: bundle.location.seo_title,
      description: bundle.location.seo_description,
      images: [{ url: bundle.location.editorial_image_url }],
    },
  };
}

export default async function LocationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = await getLocationWithProperties(slug);
  if (!bundle) {
    notFound();
  }

  const { location, properties } = bundle;

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative min-h-[440px] sm:min-h-[520px] bg-obsidian text-offwhite flex flex-col justify-between overflow-hidden">
        <Image
          src={location.editorial_image_url}
          alt={location.editorial_image_alt}
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-obsidian/95 via-obsidian/55 to-obsidian/35"
        />

        <div className="relative z-10 editorial-shell pt-8">
          <Link
            href="/locations"
            className="inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-offwhite/75 hover:text-champagne"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Lagos Neighbourhoods</span>
          </Link>
        </div>

        <div className="relative z-10 editorial-shell pb-12 pt-16">
          <p className="eyebrow-label text-champagne mb-3">
            {location.tier_label} · LAGOS, NIGERIA
          </p>
          <h1 className="font-editorial text-[clamp(2.8rem,1.6rem+4vw,5.2rem)] leading-[0.94]">
            {location.name}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/80 max-w-2xl leading-relaxed">
            {location.short_summary}
          </p>
          <p className="mt-6 text-[0.65rem] tracking-[0.16em] uppercase text-offwhite/50">
            EDITORIAL NEIGHBOURHOOD PHOTOGRAPHY ({location.editorial_image_register_id}) · NOT AN
            ACTIVE PROPERTY LISTING
          </p>
        </div>
      </section>

      {/* Editorial Overview & Lifestyle Positioning */}
      <section className="py-16 sm:py-24 bg-offwhite border-b border-stone">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-7 space-y-5">
            <p className="eyebrow-label text-champagne-dark">NEIGHBOURHOOD OVERVIEW</p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-charcoal leading-tight">
              Property Character & Residential Positioning in {location.name}
            </h2>
            <p className="text-base text-charcoal leading-relaxed">{location.editorial_intro}</p>
            <p className="text-sm text-body-muted leading-relaxed">
              {location.lifestyle_positioning}
            </p>
          </div>

          <div className="lg:col-span-5 bg-ivory border border-stone p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="eyebrow-label text-muted mb-3">RELEVANT ASSET CATEGORIES</p>
              <ul className="space-y-2.5 text-sm text-charcoal" role="list">
                {location.relevant_categories.map((cat) => (
                  <li key={cat} className="pb-2.5 border-b border-stone/70 last:border-0">
                    {cat}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-stone">
              <Link
                href={`/enquire?location=${encodeURIComponent(location.name)}`}
                className="w-full inline-flex items-center justify-between min-h-[50px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
              >
                <span>Submit {location.name} Buyer Brief</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Published Properties in this Neighbourhood */}
      <section className="py-16 sm:py-24 bg-ivory">
        <div className="editorial-shell">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-stone">
            <div>
              <p className="eyebrow-label text-muted mb-2">REPRESENTED INVENTORY</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-charcoal">
                Available Properties in {location.name}
              </h2>
            </div>
            <Link
              href="/properties"
              className="text-xs font-semibold tracking-[0.15em] uppercase text-charcoal underline underline-offset-4 hover:text-champagne-dark"
            >
              View All Lagos Properties
            </Link>
          </div>

          {properties.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {properties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          ) : (
            <div className="mt-10 bg-offwhite border border-stone p-8 sm:p-12 max-w-3xl space-y-4">
              <p className="eyebrow-label text-champagne-dark">COLLECTION CURATION IN PROGRESS</p>
              <h3 className="font-editorial text-3xl text-charcoal">
                No publicly listed mandates in {location.name} at this moment.
              </h3>
              <p className="text-sm text-body-muted leading-relaxed">
                We only publish verified properties backed by written owner mandates. If you are
                seeking to acquire or sell property in {location.name}, share a confidential brief
                with our advisory team.
              </p>
              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  href={`/enquire?location=${encodeURIComponent(location.name)}`}
                  className="inline-flex items-center gap-2.5 min-h-[48px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
                >
                  <span>Enquire About {location.name}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/sell"
                  className="inline-flex items-center gap-2.5 min-h-[48px] px-6 border border-charcoal text-charcoal text-xs font-semibold tracking-[0.15em] uppercase hover:bg-charcoal hover:text-offwhite transition-colors"
                >
                  <span>Sell a Property in {location.name}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
