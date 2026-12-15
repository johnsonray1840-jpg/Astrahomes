import type { Metadata } from 'next';
import { getPublicSiteContext } from '@/lib/db/public-repository';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms of Use governing access to the Astra Homes website, property catalogue, and private enquiry services.',
  alternates: { canonical: '/terms' },
};

export default async function TermsOfUsePage() {
  const { siteSettings } = await getPublicSiteContext();

  return (
    <div className="bg-ivory py-16 sm:py-24">
      <div className="editorial-shell max-w-4xl space-y-8">
        <div className="pb-8 border-b border-stone">
          <p className="eyebrow-label text-champagne-dark mb-2">WEBSITE GOVERNANCE</p>
          <h1 className="font-editorial text-4xl sm:text-6xl text-charcoal">Terms of Use</h1>
          <p className="mt-3 text-xs text-muted">Effective Date: December 2026</p>
        </div>

        <div className="bg-offwhite border border-stone p-7 sm:p-10 space-y-6 text-sm text-body-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              1. Provisional Brand Disclosure
            </h2>
            <p>{siteSettings.legal_status_disclaimer}</p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              2. Informational Nature of Property Catalogue
            </h2>
            <p>
              Published property descriptions, measurements, asking prices, and photographs are
              compiled following owner mandate confirmation and preliminary review, but do not
              constitute a binding legal offer, warranty of title, or substitute for independent
              legal, structural, and survey due diligence by a buyer’s qualified professional
              advisors.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              3. Property Owner Submissions
            </h2>
            <p>
              Submitting property details through our Sell With Us form initiates an exploratory
              review only. It does not create an agency relationship, grant authority to market the
              property, or obligate publication. Formal representation begins exclusively upon
              completion of due diligence and execution of a written seller mandate.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              4. Editorial Photography vs. Active Listings
            </h2>
            <p>
              Photography displayed on brand storytelling, category preview, and neighbourhood
              overview sections is properly licensed editorial mood imagery and is explicitly
              labelled as non-listing photography. Active property detail pages display genuine
              imagery of the specific represented property.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
