import type { Metadata } from 'next';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { DEFAULT_LEGAL_STATUS_DISCLAIMER } from '@/lib/domain/reference-fallback';

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description:
    'Astra Homes Privacy Notice covering personal data collection, PostgreSQL Row Level Security isolation, private document storage, and data subject correction and erasure rights.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyNoticePage() {
  const { siteSettings } = await getPublicSiteContext();
  const statusDisclosure =
    siteSettings.legal_status_disclaimer?.trim() || DEFAULT_LEGAL_STATUS_DISCLAIMER;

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
            <p>{statusDisclosure}</p>
            <p>
              This Privacy Notice explains how personal and property information submitted through
              our Private Property Enquiries, Sell With Us submissions, Inspection Requests, and
              Consultation forms is collected, safeguarded, retained, corrected, and erased in
              alignment with the Nigeria Data Protection Act (NDPA).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Contact & Identity Data:</strong> Full name, email address, telephone /
                WhatsApp number, and property ownership or representation relationship.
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
                <strong>Technical Security Metadata:</strong> Client IP address and submission
                timestamps used for sliding-window rate limiting, anti-spam verification, and
                security audit logging.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              3. Implemented Technical & Access Controls
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Database Row Level Security (RLS):</strong> Buyer enquiries, seller records,
                confidential street addresses, and transaction records are protected by PostgreSQL
                Row Level Security policies that deny unauthenticated public access. Public visitors
                can read only approved, published property listings.
              </li>
              <li>
                <strong>Private Document Storage & Signed URLs:</strong> Supporting seller documents
                uploaded through Sell With Us or the administration desk are stored in a non-public
                private storage bucket and served solely to authenticated administrators via
                short-lived (5-minute) signed URLs.
              </li>
              <li>
                <strong>Authenticated Administration & Audit Trail:</strong> Administrative
                endpoints require server-verified authentication, and data changes, views, and
                erasures are recorded in an internal audit log.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-2xl text-charcoal">
              4. Retention, Correction & Erasure Rights
            </h2>
            <p>
              Enquiry records are retained only for as long as reasonably required to fulfil the
              advisory relationship, comply with transaction audit duties, or adhere to our
              configured retention period. You may request access to, correction of, or erasure of
              your personal enquiry data via our advisory desk; authorised administrators have
              built-in correction and permanent deletion controls within the administration suite.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
