import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Bath,
  BedDouble,
  Car,
  Check,
  MapPin,
  Maximize2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  getPublicSiteContext,
  getPublishedPropertyBySlug,
} from '@/lib/db/public-repository';
import {
  buildWhatsAppUrl,
  classifyPriceSegment,
  formatAreaSqm,
  formatNaira,
  getSubcategoryLabel,
} from '@/lib/domain/format';
import { PROPERTY_CATEGORIES } from '@/lib/domain/constants';
import { PropertyMediaGallery } from '@/components/public/PropertyMediaGallery';
import { InspectionRequestModal } from '@/components/public/InspectionRequestModal';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPublishedPropertyBySlug(slug);
  if (!property) {
    return { title: 'Property Not Available' };
  }

  const locationLabel = property.display_location_label || property.location_name || 'Lagos';
  const coverImage = property.media.find((m) => m.media_type === 'image');

  return {
    title: `${property.title} — ${locationLabel} (${formatNaira(property.asking_price_ngn)})`,
    description:
      property.summary ||
      `${getSubcategoryLabel(property.subcategory)} for sale in ${locationLabel}. Asking price ${formatNaira(property.asking_price_ngn)}. Represented by Astra Homes.`,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: {
      title: `${property.title} | Astra Homes Lagos`,
      description: `${getSubcategoryLabel(property.subcategory)} for sale in ${locationLabel} · ${formatNaira(property.asking_price_ngn)}`,
      images: coverImage ? [{ url: coverImage.public_url }] : undefined,
    },
  };
}

export default async function PropertyDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [property, { siteSettings }] = await Promise.all([
    getPublishedPropertyBySlug(slug),
    getPublicSiteContext(),
  ]);

  if (!property) {
    notFound();
  }

  const locationLabel =
    property.display_location_label || property.location_name || 'Lagos, Nigeria';
  const segment = classifyPriceSegment(property.asking_price_ngn);
  const categoryMeta = PROPERTY_CATEGORIES[property.category];

  const whatsappHref = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    `Good day Astra Homes, I am enquiring about "${property.title}" (Ref: ${property.reference_code}) listed at ${formatNaira(property.asking_price_ngn)}.`
  );

  // Accurate structured data (no fabricated ratings or unverified claims)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.summary || property.description.slice(0, 240),
    identifier: property.reference_code,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'NGN',
      price: property.asking_price_ngn,
      availability: 'https://schema.org/InStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.location_name || 'Lagos',
      addressRegion: 'Lagos State',
      addressCountry: 'NG',
    },
  };

  return (
    <div className="bg-ivory pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="bg-charcoal text-offwhite py-10 sm:py-14 border-b border-white/10">
        <div className="editorial-shell">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-offwhite/70 hover:text-champagne mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Properties</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="px-2.5 py-1 bg-champagne text-charcoal text-[0.65rem] font-semibold tracking-[0.16em] uppercase">
                  {categoryMeta.label} · {getSubcategoryLabel(property.subcategory)}
                </span>
                <span className="px-2.5 py-1 border border-white/25 text-offwhite/85 text-[0.65rem] tracking-[0.16em] uppercase">
                  REF: {property.reference_code}
                </span>
                <span className="px-2.5 py-1 border border-champagne/50 text-champagne text-[0.65rem] tracking-[0.16em] uppercase">
                  {property.availability_note}
                </span>
              </div>

              <h1 className="font-editorial text-[clamp(2.2rem,1.4rem+3vw,4.2rem)] leading-[0.98]">
                {property.title}
              </h1>

              <p className="mt-3 inline-flex items-center gap-2 text-sm text-offwhite/80">
                <MapPin className="w-4 h-4 text-champagne shrink-0" aria-hidden="true" />
                <span>
                  {property.publish_exact_address_authorised && property.published_address
                    ? `${property.published_address}, ${locationLabel}`
                    : `${locationLabel} (Exact street address shared privately upon qualified viewing confirmation)`}
                </span>
              </p>
            </div>

            <div className="lg:text-right shrink-0">
              <p className="eyebrow-label text-offwhite/60 mb-1">Asking Sale Price</p>
              <p className="font-editorial text-4xl sm:text-5xl text-offwhite">
                {formatNaira(property.asking_price_ngn)}
              </p>
              {segment && (
                <p className="text-xs text-champagne mt-1 tracking-[0.12em] uppercase">
                  {segment.label} Market Segment
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="editorial-shell pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* LEFT COLUMN: GALLERY, DESCRIPTION, SPECS & AMENITIES */}
        <div className="lg:col-span-8 space-y-10">
          <PropertyMediaGallery
            title={property.title}
            media={property.media}
            videoTourUrl={property.video_tour_url}
          />

          {/* Key Numerical Specifications Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 bg-offwhite border border-stone p-5 sm:p-6">
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Bedrooms
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 font-editorial text-2xl text-charcoal">
                <BedDouble className="w-4 h-4 text-champagne-dark" aria-hidden="true" />
                {property.bedrooms ?? '—'}
              </span>
            </div>
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Bathrooms
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 font-editorial text-2xl text-charcoal">
                <Bath className="w-4 h-4 text-champagne-dark" aria-hidden="true" />
                {property.bathrooms ?? '—'}
              </span>
            </div>
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Toilets
              </span>
              <span className="mt-1 block font-editorial text-2xl text-charcoal">
                {property.toilets ?? '—'}
              </span>
            </div>
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Parking
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 font-editorial text-2xl text-charcoal">
                <Car className="w-4 h-4 text-champagne-dark" aria-hidden="true" />
                {property.parking_spaces ?? '—'}
              </span>
            </div>
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Land Area
              </span>
              <span className="mt-1 inline-flex items-center gap-1 font-editorial text-xl text-charcoal">
                <Maximize2 className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
                {formatAreaSqm(property.land_area_sqm)}
              </span>
            </div>
            <div>
              <span className="block text-[0.65rem] tracking-[0.15em] uppercase text-muted">
                Building Area
              </span>
              <span className="mt-1 block font-editorial text-xl text-charcoal">
                {formatAreaSqm(property.building_area_sqm)}
              </span>
            </div>
          </div>

          {/* Narrative Description */}
          <section className="bg-offwhite border border-stone p-6 sm:p-9 space-y-4">
            <h2 className="font-editorial text-3xl text-charcoal">Architectural Overview</h2>
            {property.summary && (
              <p className="text-base text-charcoal font-medium leading-relaxed">
                {property.summary}
              </p>
            )}
            <div className="space-y-4 text-sm text-body-muted leading-relaxed whitespace-pre-line">
              {property.description}
            </div>
          </section>

          {/* Amenities & Features */}
          {property.amenities.length > 0 && (
            <section className="bg-offwhite border border-stone p-6 sm:p-9">
              <h2 className="font-editorial text-3xl text-charcoal mb-5">
                Features & Amenities
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="list">
                {property.amenities.map((am) => (
                  <li
                    key={am.id}
                    className="flex items-center gap-2.5 p-3 bg-ivory/60 border border-stone/70 text-sm text-charcoal"
                  >
                    <Check className="w-4 h-4 text-champagne-dark shrink-0" aria-hidden="true" />
                    <span>{am.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Important Property Specifications */}
          <section className="bg-offwhite border border-stone p-6 sm:p-9">
            <h2 className="font-editorial text-3xl text-charcoal mb-5">
              Property Specifications & Documentation
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 bg-ivory/50 border border-stone/70">
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Transaction Scope</dt>
                <dd className="mt-1 font-medium text-charcoal">Outright Sale (Seller Mandate)</dd>
              </div>
              <div className="p-4 bg-ivory/50 border border-stone/70">
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Neighbourhood</dt>
                <dd className="mt-1 font-medium text-charcoal">
                  {property.location_slug ? (
                    <Link
                      href={`/locations/${property.location_slug}`}
                      className="underline underline-offset-4 hover:text-champagne-dark"
                    >
                      {property.location_name}
                    </Link>
                  ) : (
                    locationLabel
                  )}
                </dd>
              </div>
              {property.architectural_style && (
                <div className="p-4 bg-ivory/50 border border-stone/70">
                  <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                    Architectural Character
                  </dt>
                  <dd className="mt-1 font-medium text-charcoal">{property.architectural_style}</dd>
                </div>
              )}
              <div className="p-4 bg-ivory/50 border border-stone/70">
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                  Title Documentation Status
                </dt>
                <dd className="mt-1 font-medium text-charcoal">
                  {property.title_document_type || 'Available during solicitor due diligence'}
                  {property.title_verified ? (
                    <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-[0.65rem] uppercase tracking-[0.1em]">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Documented Review
                    </span>
                  ) : (
                    <span className="block text-xs text-muted font-normal mt-0.5">
                      Subject to independent buyer legal due diligence
                    </span>
                  )}
                </dd>
              </div>
              {Object.entries(property.specifications).map(([key, val]) => (
                <div key={key} className="p-4 bg-ivory/50 border border-stone/70">
                  <dt className="text-xs uppercase tracking-[0.12em] text-muted">{key}</dt>
                  <dd className="mt-1 font-medium text-charcoal">{val}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* RIGHT COLUMN: PRIVATE ADVISORY & INSPECTION ACTIONS */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="lg:sticky lg:top-24 bg-offwhite border border-stone p-6 sm:p-8 space-y-5">
            <div>
              <p className="eyebrow-label text-champagne-dark mb-1">PRIVATE REPRESENTATION DESK</p>
              <h2 className="font-editorial text-3xl text-charcoal">Acquire With Discretion</h2>
              <p className="mt-2 text-xs text-body-muted leading-relaxed">
                Arrange a private accompanied inspection or submit a tailored acquisition enquiry
                referencing <strong>{property.reference_code}</strong>.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <InspectionRequestModal
                propertyId={property.id}
                propertyTitle={property.title}
                propertyReference={property.reference_code}
              />

              <Link
                href={`/enquire?propertyId=${encodeURIComponent(property.id)}&propertyTitle=${encodeURIComponent(property.title)}&location=${encodeURIComponent(property.location_name ?? '')}`}
                className="w-full inline-flex items-center justify-center gap-3 min-h-[52px] px-6 py-3.5 border border-charcoal text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-charcoal hover:text-offwhite transition-colors"
              >
                <span>Private Property Enquiry</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 py-3 bg-emerald-900 text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Enquire via WhatsApp</span>
                </a>
              )}
            </div>

            <div className="pt-5 border-t border-stone text-xs text-muted space-y-2 leading-relaxed">
              <p>
                <strong className="text-charcoal">Seller Confidentiality:</strong> Property owner
                identities and confidential title files are never exposed publicly.
              </p>
              <p>
                <strong className="text-charcoal">Buyer Advisory:</strong> Prospective buyers pay
                zero brokerage commission to Astra Homes; all property transactions remain subject
                to formal contract and independent legal verification.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
