import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { getAdminPropertyById } from '@/lib/db/admin-repository';
import { PROPERTY_STATUS_LABELS } from '@/lib/domain/constants';
import {
  formatAreaSqm,
  formatNaira,
  getSubcategoryLabel,
} from '@/lib/domain/format';
import { evaluatePublicationGate } from '@/lib/domain/publication';
import { PropertyMediaGallery } from '@/components/public/PropertyMediaGallery';

export default async function AdminPropertyPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireAuthenticatedStaff();
  const { id } = await params;
  const property = await getAdminPropertyById(staff, id);
  if (!property) {
    notFound();
  }

  const gate = evaluatePublicationGate({
    written_authority_confirmed: property.written_authority_confirmed,
    seller_identity_confirmed: property.seller_identity_confirmed,
    property_info_reviewed: property.property_info_reviewed,
    documentation_checked: property.documentation_checked,
    genuine_media_confirmed: property.genuine_media_confirmed,
    asking_price_approved: property.asking_price_approved,
    admin_approved: property.admin_approved,
    askingPriceNgn: property.asking_price_ngn,
    mediaCount: property.media.length,
  });

  return (
    <div className="space-y-6">
      <div className="p-4 bg-charcoal text-offwhite flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/properties"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-champagne hover:text-offwhite"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Properties</span>
          </Link>
          <span className="text-xs">
            INTERNAL PREVIEW · STATUS:{' '}
            <strong className="text-champagne">{PROPERTY_STATUS_LABELS[property.status]}</strong>
          </span>
        </div>

        {property.status === 'published' && (
          <Link
            href={`/properties/${property.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-offwhite underline"
          >
            <span>Open Live Public URL</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {!gate.canPublish && property.status !== 'published' && (
        <div className="p-5 bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1.5">
          <p className="font-semibold uppercase tracking-[0.12em]">
            Pending Publication Requirements ({gate.missingRequirements.length})
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {gate.missingRequirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-offwhite border border-stone p-6 sm:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone">
          <div>
            <p className="eyebrow-label text-champagne-dark mb-1">
              {property.reference_code} · {getSubcategoryLabel(property.subcategory)}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">{property.title}</h1>
            <p className="text-sm text-body-muted mt-1">{property.location_name}, Lagos</p>
          </div>
          <p className="font-editorial text-4xl text-charcoal">
            {formatNaira(property.asking_price_ngn)}
          </p>
        </div>

        <PropertyMediaGallery
          title={property.title}
          media={property.media}
          videoTourUrl={property.video_tour_url}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-ivory border border-stone text-xs">
          <div>
            <span className="text-muted block">Bedrooms</span>
            <strong className="text-base text-charcoal">{property.bedrooms ?? '—'}</strong>
          </div>
          <div>
            <span className="text-muted block">Bathrooms</span>
            <strong className="text-base text-charcoal">{property.bathrooms ?? '—'}</strong>
          </div>
          <div>
            <span className="text-muted block">Land Area</span>
            <strong className="text-base text-charcoal">
              {formatAreaSqm(property.land_area_sqm)}
            </strong>
          </div>
          <div>
            <span className="text-muted block">Building Area</span>
            <strong className="text-base text-charcoal">
              {formatAreaSqm(property.building_area_sqm)}
            </strong>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-editorial text-2xl text-charcoal">Description</h2>
          <p className="text-sm text-body-muted whitespace-pre-line leading-relaxed">
            {property.description}
          </p>
        </div>
      </div>
    </div>
  );
}
