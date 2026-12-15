import Link from 'next/link';
import { ArrowUpRight, Bath, BedDouble, Maximize2 } from 'lucide-react';
import {
  classifyPriceSegment,
  formatAreaSqm,
  formatNaira,
  getSubcategoryLabel,
} from '@/lib/domain/format';
import type { PropertyRecord } from '@/types/domain';

export function PropertyCard({ property }: { property: PropertyRecord }) {
  const coverImage =
    property.media.find((m) => m.is_cover && m.media_type === 'image') ??
    property.media.find((m) => m.media_type === 'image');

  const segment = classifyPriceSegment(property.asking_price_ngn);
  const locationText =
    property.display_location_label || property.location_name || 'Lagos, Nigeria';

  return (
    <article className="group bg-offwhite border border-stone/80 flex flex-col justify-between transition-colors hover:border-champagne">
      <div>
        <Link
          href={`/properties/${property.slug}`}
          aria-label={`View ${property.title} in ${locationText}, asking ${formatNaira(property.asking_price_ngn)}`}
          className="block editorial-image-frame aspect-[4/3] bg-stone/60"
        >
          {coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverImage.public_url}
              alt={coverImage.alt_text || property.title}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full grid place-items-center bg-charcoal text-offwhite/60 font-editorial text-3xl">
              ASTRA
            </div>
          )}

          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 bg-charcoal/85 backdrop-blur-sm text-offwhite text-[0.62rem] font-semibold tracking-[0.16em] uppercase">
              {getSubcategoryLabel(property.subcategory)}
            </span>
            {property.is_featured && (
              <span className="px-2.5 py-1 bg-champagne text-charcoal text-[0.62rem] font-semibold tracking-[0.16em] uppercase">
                Featured Mandate
              </span>
            )}
          </div>

          <span
            aria-hidden="true"
            className="absolute right-4 bottom-4 w-9 h-9 rounded-full bg-charcoal/80 text-offwhite border border-white/40 grid place-items-center transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </Link>

        <div className="p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2 text-[0.68rem] tracking-[0.16em] uppercase text-muted mb-2">
            <span>{locationText}</span>
            <span>{property.reference_code}</span>
          </div>

          <h3 className="font-editorial text-2xl sm:text-[1.75rem] leading-snug text-charcoal mb-3">
            <Link href={`/properties/${property.slug}`} className="hover:text-champagne-dark">
              {property.title}
            </Link>
          </h3>

          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-3 border-t border-stone/70">
            <p className="font-editorial text-2xl sm:text-[1.65rem] font-medium text-charcoal">
              {formatNaira(property.asking_price_ngn)}
            </p>
            {segment && (
              <span className="text-[0.65rem] tracking-[0.14em] uppercase px-2 py-0.5 border border-stone text-body-muted">
                {segment.label}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 sm:px-7 py-4 bg-ivory/65 border-t border-stone/70 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-body-muted">
        {property.bedrooms !== null && property.bedrooms > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
            <span>{property.bedrooms} Bed</span>
          </span>
        )}
        {property.bathrooms !== null && property.bathrooms > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Bath className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
            <span>{property.bathrooms} Bath</span>
          </span>
        )}
        {(property.land_area_sqm || property.building_area_sqm) && (
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
            <span>
              {formatAreaSqm(property.land_area_sqm ?? property.building_area_sqm)}
            </span>
          </span>
        )}
        <span className="ml-auto text-[0.65rem] tracking-[0.14em] uppercase text-champagne-dark font-semibold">
          For Sale
        </span>
      </div>
    </article>
  );
}
