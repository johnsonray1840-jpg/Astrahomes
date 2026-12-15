import type { Metadata } from 'next';
import { getPublicSiteContext } from '@/lib/db/public-repository';

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description:
    'Astra Homes Privacy Notice covering personal data collection, confidential storage, retention periods, and data subject rights.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyNoticePage() {
  const { siteSettings } = await getPublicSiteContext();

  return (
    <div className="bg-ivory py-16 sm:py-24">
      <div className="editorial-shell max-w-4xl space-y-8">
        <div className="pb-8 border-b border-stone">
          <p className="eyebrow-label text-champagne-dark mb-2">DATA PROTECTION & DISCRETION</p>
          <h1 className="font-editorial text-4xl sm:text-6xl text-charcoal">Privacy Notice</h1>
          <p className="mt-3 text-xs text-muted">
            Effective Date: December 2026 · Applicable to {siteSettings.brand_name}
          </p>
        </div>

        <div className="bg-offwhite border border-stone p-7 sm:p-10 space-y-6 text-sm text-body-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">1. Identity & Scope</h2>
            <p>{siteSettings.legal_status_disclaimer}</p>
            <p>
              This Privacy Notice explains how personal and property information submitted through
              our Private Property Enquiries, Sell With Us submissions, Inspection Requests, and
              Consultation forms is collected, safeguarded, retained, and erased in alignment with
              the Nigeria Data Protection Act (NDPA).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Contact & Identity Data:</strong> Name, email address, telephone/WhatsApp
                number, and ownership or representation relationship.
              </li>
              <li>
                <strong>Property Acquisition Briefs:</strong> Preferred Lagos locations, budget
                parameters, architectural preferences, and acquisition timeline.
              </li>
              <li>
                <strong>Property Owner Submissions:</strong> Property descriptions, approximate
                addresses, indicative asking prices, and supporting ownership/mandate documents
                voluntarily uploaded for due diligence.
              </li>
              <li>
                <strong>Technical Security Metadata:</strong> IP address and submission timestamps
                used solely for rate limiting, anti-spam protection, and security audit logging.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              3. Confidentiality & Storage Controls
            </h2>
            <p>
              Buyer briefs, seller personal details, confidential exact street addresses, and
              uploaded ownership documents are never displayed on the public website. Supporting
              seller documents are isolated in private cloud/server storage buckets and accessed
              solely by authorised administrators via short-lived cryptographically signed URLs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              4. Retention, Correction & Erasure Rights
            </h2>
            <p>
              Enquiry records are retained only for as long as reasonably required to fulfil the
              advisory relationship, comply with transaction audit duties, or adhere to our
              configured retention schedule. You may request access to, correction of, or deletion
              of your personal enquiry data by contacting our advisory desk, and authorised
              administrators maintain dedicated erasure controls within our operations system.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
