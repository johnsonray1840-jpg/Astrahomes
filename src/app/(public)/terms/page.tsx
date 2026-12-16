import type { Metadata } from 'next';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { DEFAULT_LEGAL_STATUS_DISCLAIMER } from '@/lib/domain/reference-fallback';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms of Use governing access to the Astra Homes website, provisional brand status, property catalogue, and private enquiry submissions.',
  alternates: { canonical: '/terms' },
};

export default async function TermsOfUsePage() {
  const { siteSettings } = await getPublicSiteContext();
  const statusDisclosure =
    siteSettings.legal_status_disclaimer?.trim() || DEFAULT_LEGAL_STATUS_DISCLAIMER;

  return (
    <div className="bg-ivory py-16 sm:py-24">
      <div className="editorial-shell max-w-4xl space-y-8">
        <div className="pb-8 border-b border-stone">
          <p className="eyebrow-label text-champagne-dark mb-2">WEBSITE GOVERNANCE</p>
          <h1 className="font-editorial text-4xl sm:text-6xl text-charcoal">Terms of Use</h1>
          <p className="mt-3 text-xs text-muted">
            Effective Date: December 2026 · Drafted for review by Nigerian legal counsel
          </p>
        </div>

        <div className="bg-offwhite border border-stone p-7 sm:p-10 space-y-6 text-sm text-body-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              1. Provisional Brand Identity & Pending Incorporation
            </h2>
            <p>{statusDisclosure}</p>
            <p>
              Nothing on this website constitutes a representation that corporate incorporation with
              the Corporate Affairs Commission (CAC), registration or licensing with the Lagos State
              Real Estate Regulatory Authority (LASRERA), or any other statutory or professional
              accreditation has been completed. Formal commercial brokerage operations remain subject
              to completion of incorporation and applicable regulatory requirements.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              2. No Agency Mandate Established by Website Enquiry
            </h2>
            <p>
              Submitting a Private Property Enquiry, consultation message, inspection request, or
              Property Owner (“Sell With Us”) submission does not establish a fiduciary, brokerage,
              or agency relationship, grant authority to market or sell any property, or create any
              binding commercial obligation. Formal representation of a property owner begins
              exclusively after identity verification, preliminary due diligence, and execution of a
              separate written seller mandate.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              3. Sales-Only Scope & Informational Nature of Listings
            </h2>
            <p>
              Astra Homes focuses strictly on the outright sale of existing residential, land, and
              commercial properties—not rentals, short-let accommodation, or off-plan development
              marketing. Published property descriptions, measurements, asking prices, and
              photographs are compiled following owner mandate confirmation and preliminary review,
              but do not constitute a binding offer, warranty of title, or substitute for
              independent legal, structural, and survey due diligence by a buyer’s qualified
              Nigerian legal and technical advisors.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              4. Editorial Photography vs. Active Listings
            </h2>
            <p>
              Photography displayed on brand storytelling, category preview, and neighbourhood
              overview sections is licensed editorial mood imagery and is explicitly labelled as
              non-listing photography. Active property detail pages display genuine imagery of the
              specific represented property.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">5. Governing Law</h2>
            <p>
              These Terms of Use are governed by the laws of the Federal Republic of Nigeria,
              subject to formal legal review and updates upon company incorporation.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
