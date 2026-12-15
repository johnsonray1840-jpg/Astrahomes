import Link from 'next/link';
import { Lock } from 'lucide-react';
import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { listAdminProperties } from '@/lib/db/admin-repository';
import { PROPERTY_STATUS_LABELS } from '@/lib/domain/constants';

export default async function AdminMediaLibraryPage() {
  const staff = await requireAuthenticatedStaff();
  const properties = await listAdminProperties(staff);

  const allMedia = properties.flatMap((prop) =>
    prop.media.map((m) => ({
      ...m,
      propertyTitle: prop.title,
      propertyRef: prop.reference_code,
      propertyStatus: prop.status,
    }))
  );

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">MEDIA VAULT / PROPERTY ASSETS</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Property Media Library
          </h1>
          <p className="mt-1 text-xs text-body-muted">
            Genuine photographs and video walkthroughs associated with represented properties.
          </p>
        </div>

        <Link
          href="/admin/properties"
          className="inline-flex items-center min-h-[44px] px-5 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.14em]"
        >
          Manage Property Galleries →
        </Link>
      </div>

      <div className="p-4 bg-ivory-deep border border-stone flex items-center gap-3 text-xs text-body-muted">
        <Lock className="w-4 h-4 text-champagne-dark shrink-0" aria-hidden="true" />
        <span>
          <strong>Storage Separation Policy:</strong> Property marketing media is strictly isolated
          from confidential seller ownership documents and transaction deposit receipts (which reside
          in the private vault under Sellers & Mandates).
        </span>
      </div>

      {allMedia.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-2">
          <h2 className="font-editorial text-3xl text-charcoal">Media library is currently empty</h2>
          <p className="text-xs text-body-muted">
            Open any property record in Properties → Media to upload genuine photographs and videos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {allMedia.map((asset) => (
            <article key={asset.id} className="bg-offwhite border border-stone overflow-hidden">
              <div className="relative aspect-[4/3] bg-charcoal">
                {asset.media_type === 'video' ? (
                  <video src={asset.public_url} controls className="w-full h-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={asset.public_url}
                    alt={asset.alt_text || asset.propertyTitle}
                    className="w-full h-full object-cover"
                  />
                )}
                {asset.is_cover && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-champagne text-charcoal text-[0.6rem] font-semibold uppercase">
                    Cover
                  </span>
                )}
              </div>
              <div className="p-4 space-y-1 text-xs">
                <p className="font-semibold text-charcoal truncate">{asset.propertyTitle}</p>
                <p className="text-muted truncate">{asset.caption || asset.file_name}</p>
                <div className="pt-2 flex items-center justify-between text-[0.65rem] uppercase tracking-[0.12em] text-champagne-dark">
                  <span>{asset.propertyRef}</span>
                  <span>{PROPERTY_STATUS_LABELS[asset.propertyStatus]}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
