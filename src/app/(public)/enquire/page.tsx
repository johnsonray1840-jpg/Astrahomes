import type { Metadata } from 'next';
import { Shield } from 'lucide-react';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { PrivateBuyerEnquiryForm } from '@/components/public/PrivateBuyerEnquiryForm';

export const metadata: Metadata = {
  title: 'Private Property Enquiries',
  description:
    'Submit a confidential property acquisition brief to Astra Homes. Share your preferred Lagos locations, architectural requirements, budget, and timeline.',
  alternates: { canonical: '/enquire' },
};

export default async function PrivatePropertyEnquiryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const propertyId = typeof sp.propertyId === 'string' ? sp.propertyId : null;
  const propertyTitle = typeof sp.propertyTitle === 'string' ? sp.propertyTitle : null;
  const location = typeof sp.location === 'string' ? sp.location : '';
  const category = typeof sp.category === 'string' ? sp.category : '';

  const { locations, amenities } = await getPublicSiteContext();

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">PRIVATE CLIENT BRIEF · LAGOS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Tell Us What <em className="italic">You Are Seeking.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Significant property acquisitions frequently begin with a well-defined brief rather than
            an open listing search. Share your exact criteria so our advisory team can curate
            verified opportunities across Lagos.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-ivory">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-offwhite border border-stone p-7 space-y-4">
              <div className="flex items-center gap-2.5 text-champagne-dark">
                <Shield className="w-5 h-5" aria-hidden="true" />
                <span className="eyebrow-label">CLIENT DISCRETION</span>
              </div>
              <h2 className="font-editorial text-3xl text-charcoal">
                Handled Privately by the Founders
              </h2>
              <p className="text-sm text-body-muted leading-relaxed">
                Your contact information, budget range, and requirements are stored securely and
                reviewed solely by authorised Astra Homes principals—never shared publicly.
              </p>
              <div className="pt-4 border-t border-stone space-y-2.5 text-xs text-body-muted">
                <p>
                  <strong className="text-charcoal">01. Review:</strong> We evaluate your brief
                  against represented properties and owner mandates.
                </p>
                <p>
                  <strong className="text-charcoal">02. Shortlist:</strong> Only verified properties
                  matching your criteria are presented.
                </p>
                <p>
                  <strong className="text-charcoal">03. Accompanied Tours:</strong> Private
                  inspections are coordinated around your schedule.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <PrivateBuyerEnquiryForm
              locations={locations}
              amenities={amenities}
              defaultPropertyId={propertyId}
              defaultPropertyTitle={propertyTitle}
              defaultLocationName={location}
              defaultCategory={category}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
