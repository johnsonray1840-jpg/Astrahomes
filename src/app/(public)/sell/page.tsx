import type { Metadata } from 'next';
import { getPublicSiteContext } from '@/lib/db/public-repository';
import { SellerRepresentationForm } from '@/components/public/SellerRepresentationForm';

export const metadata: Metadata = {
  title: 'Sell With Us — Property Owner Representation',
  description:
    'Partner with Astra Homes to market and sell residential, land, or commercial property in Lagos through structured due diligence, genuine visual presentation, and qualified buyer matching.',
  alternates: { canonical: '/sell' },
};

export default async function SellWithUsPage() {
  const { locations } = await getPublicSiteContext();

  return (
    <div>
      <section className="bg-charcoal text-offwhite py-16 sm:py-24 border-b border-white/10">
        <div className="editorial-shell">
          <p className="eyebrow-label text-champagne mb-3">SELLER REPRESENTATION · LAGOS</p>
          <h1 className="font-editorial text-[clamp(2.5rem,1.4rem+3.8vw,4.8rem)] leading-[0.95] max-w-3xl">
            Your Property. <em className="italic">Thoughtfully Represented.</em>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-offwhite/75 max-w-2xl leading-relaxed">
            Astra Homes represents landlords, family estates, corporate owners, and authorised
            mandate holders seeking discreet, well-organised representation for outright property
            sales in Lagos.
          </p>
        </div>
      </section>

      {/* How Our Selling Process Works */}
      <section className="py-16 sm:py-20 bg-offwhite border-b border-stone">
        <div className="editorial-shell">
          <p className="eyebrow-label text-muted mb-3">01 / REPRESENTATION PROCESS</p>
          <h2 className="font-editorial text-4xl sm:text-5xl text-charcoal mb-10">
            Structured From First Review <em className="italic">to Completion.</em>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Confidential Intake',
                body: 'Share preliminary property details and ownership status. Supporting documents remain strictly private.',
              },
              {
                step: '02',
                title: 'Inspection & Due Diligence',
                body: 'We verify identity, authority to sell, property specifications, and available title documentation.',
              },
              {
                step: '03',
                title: 'Written Seller Mandate',
                body: 'Formal representation commences only upon a signed written mandate agreeing commercial terms and pricing.',
              },
              {
                step: '04',
                title: 'Editorial Presentation & Sale',
                body: 'We commission genuine imagery, introduce qualified private buyers, coordinate inspections, and support negotiation.',
              },
            ].map((item) => (
              <div key={item.step} className="p-6 bg-ivory border border-stone">
                <span className="font-editorial text-3xl text-champagne-dark">{item.step}</span>
                <h3 className="font-editorial text-2xl text-charcoal mt-3 mb-2">{item.title}</h3>
                <p className="text-xs sm:text-sm text-body-muted leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Owner Submission Form */}
      <section className="py-16 sm:py-24 bg-ivory">
        <div className="editorial-shell grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-offwhite border border-stone p-7 space-y-4">
              <p className="eyebrow-label text-champagne-dark">IMPORTANT MANDATE NOTICE</p>
              <h2 className="font-editorial text-3xl text-charcoal">
                Deliberate Presentation
              </h2>
              <p className="text-sm text-body-muted leading-relaxed">
                We focus exclusively on existing residential residences, verified land plots, and
                commercial buildings available for sale. We do not market rentals, short-lets, or
                off-plan speculative schemes.
              </p>
              <p className="text-xs text-muted leading-relaxed pt-3 border-t border-stone">
                Submitting this enquiry initiates a confidential review conversation. It does not
                create an agency mandate or result in automatic publication on our website.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <SellerRepresentationForm locations={locations} />
          </div>
        </div>
      </section>
    </div>
  );
}
