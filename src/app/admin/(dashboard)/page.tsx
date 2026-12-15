import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { getAdminDashboardOverview } from '@/lib/db/admin-repository';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatNaira,
} from '@/lib/domain/format';
import { PROPERTY_STATUS_LABELS } from '@/lib/domain/constants';

export default async function AdminOverviewPage() {
  const staff = await requireAuthenticatedStaff();
  const {
    metrics,
    recentProperties,
    recentBuyerEnquiries,
    recentSellerEnquiries,
    upcomingInspectionsList,
    recentNotifications,
    recentAuditLogs,
  } = await getAdminDashboardOverview(staff);

  const statCards = [
    { label: 'Total Properties', value: String(metrics.totalProperties), sub: 'Active records' },
    { label: 'Published', value: String(metrics.publishedProperties), sub: 'Live on public site' },
    { label: 'Drafts', value: String(metrics.draftProperties), sub: 'In preparation' },
    {
      label: 'Under Review',
      value: String(metrics.underReviewProperties),
      sub: 'Due diligence / Approved',
    },
    { label: 'Under Offer', value: String(metrics.underOfferProperties), sub: 'Active negotiation' },
    { label: 'Sold Properties', value: String(metrics.soldProperties), sub: 'Completed sales' },
    {
      label: 'New Buyer Briefs',
      value: String(metrics.newBuyerEnquiries),
      sub: `${metrics.totalBuyerEnquiries} total buyer records`,
    },
    {
      label: 'New Seller Leads',
      value: String(metrics.newSellerEnquiries),
      sub: `${metrics.totalSellerEnquiries} total owner leads`,
    },
    {
      label: 'Upcoming Inspections',
      value: String(metrics.upcomingInspections),
      sub: 'Scheduled or requested',
    },
    {
      label: 'Active Mandates',
      value: String(metrics.activeSellerMandates),
      sub: 'Signed / active authority',
    },
    {
      label: 'Deals in Progress',
      value: String(metrics.transactionsInProgress),
      sub: 'Active sale files',
    },
    {
      label: 'Outstanding Fees',
      value: formatNaira(metrics.outstandingCommissionsNgn),
      sub: `Collected: ${formatNaira(metrics.collectedCommissionsNgn)}`,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">WORKSPACE / EXECUTIVE OVERVIEW</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Welcome, {staff.full_name}.
          </h1>
          <p className="mt-1.5 text-xs text-body-muted">
            Live brokerage metrics across property inventory, client enquiries, mandates,
            inspections, and commissions.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/properties"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.14em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
          >
            <span>Manage Properties</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/admin/transactions"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 border border-charcoal text-charcoal text-xs font-semibold tracking-[0.14em] uppercase hover:bg-charcoal hover:text-offwhite transition-colors"
          >
            <span>Transactions</span>
          </Link>
        </div>
      </div>

      {/* 12 Live KPI Cards */}
      <section aria-label="Brokerage Key Metrics" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <article key={card.label} className="bg-offwhite border border-stone p-5">
            <span className="block text-[0.65rem] font-semibold tracking-[0.16em] uppercase text-muted">
              {card.label}
            </span>
            <strong className="block font-editorial text-3xl sm:text-4xl text-charcoal my-2 break-words">
              {card.value}
            </strong>
            <small className="block text-xs text-body-muted">{card.sub}</small>
          </article>
        ))}
      </section>

      {/* Internal Commercial Policy Banner */}
      <section className="bg-ivory-deep border border-stone p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-3xl">
          <p className="eyebrow-label text-champagne-dark">
            INTERNAL COMMERCIAL FRAMEWORK · LEGAL REVIEW REQUIRED BEFORE USE
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl text-charcoal">
            10% Seller Commission · 30% Verified Deposit Trigger
          </h2>
          <p className="text-xs text-body-muted leading-relaxed">
            Company policy calculates commission at 10% of the final agreed property sale price
            (payable by the seller, never published publicly). Eligibility triggers once the seller
            has received a verified buyer deposit of at least 30% of the agreed purchase price and
            an administrator confirms receipt evidence. Equal 50/50 founder ownership remains
            separate from operating expenses, taxes, and corporate reserves.
          </p>
        </div>
        <div className="lg:border-l lg:border-stone lg:pl-8 shrink-0">
          <span className="block font-editorial text-5xl text-charcoal">10%</span>
          <span className="text-[0.65rem] tracking-[0.16em] uppercase text-champagne-dark font-semibold">
            SELLER MANDATE FEE
          </span>
        </div>
      </section>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Properties */}
        <section className="bg-offwhite border border-stone p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow-label text-muted">INVENTORY DESK</p>
              <h2 className="font-editorial text-2xl text-charcoal">Recent Property Records</h2>
            </div>
            <Link href="/admin/properties" className="text-xs font-semibold uppercase tracking-[0.12em] underline">
              View All
            </Link>
          </div>

          {recentProperties.length > 0 ? (
            <div className="divide-y divide-stone/70">
              {recentProperties.map((prop) => (
                <div key={prop.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-charcoal truncate">{prop.title}</p>
                    <p className="text-xs text-muted">
                      {prop.location_name} · {formatNaira(prop.asking_price_ngn)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-ivory border border-stone text-[0.65rem] uppercase tracking-[0.12em] shrink-0">
                    {PROPERTY_STATUS_LABELS[prop.status]}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-6 bg-ivory/60 text-xs text-muted text-center">
              No property records added yet. Add properties after obtaining written owner authority.
            </p>
          )}
        </section>

        {/* Latest Buyer & Seller Enquiries */}
        <section className="bg-offwhite border border-stone p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow-label text-muted">CLIENT ADVISORY</p>
              <h2 className="font-editorial text-2xl text-charcoal">Latest Inbound Enquiries</h2>
            </div>
            <Link href="/admin/buyers" className="text-xs font-semibold uppercase tracking-[0.12em] underline">
              Buyer CRM
            </Link>
          </div>

          {recentBuyerEnquiries.length === 0 && recentSellerEnquiries.length === 0 ? (
            <p className="p-6 bg-ivory/60 text-xs text-muted text-center">
              No inbound buyer briefs or seller submissions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-stone/70">
              {recentBuyerEnquiries.slice(0, 3).map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-charcoal truncate">
                      {b.full_name}{' '}
                      <span className="text-xs text-champagne-dark font-normal">
                        ({b.reference_code})
                      </span>
                    </p>
                    <p className="text-xs text-muted truncate">
                      Buyer Brief · {b.property_category} · {b.preferred_locations.join(', ')}
                    </p>
                  </div>
                  <span className="text-xs text-muted shrink-0">
                    {formatDateDisplay(b.created_at)}
                  </span>
                </div>
              ))}
              {recentSellerEnquiries.slice(0, 3).map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-charcoal truncate">
                      {s.full_name}{' '}
                      <span className="text-xs text-champagne-dark font-normal">
                        ({s.reference_code})
                      </span>
                    </p>
                    <p className="text-xs text-muted truncate">
                      Seller Lead · {s.property_category} · {s.property_location}
                    </p>
                  </div>
                  <span className="text-xs text-muted shrink-0">
                    {formatDateDisplay(s.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Inspections */}
        <section className="bg-offwhite border border-stone p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow-label text-muted">VIEWING SCHEDULE</p>
              <h2 className="font-editorial text-2xl text-charcoal">Upcoming Inspections</h2>
            </div>
            <Link href="/admin/inspections" className="text-xs font-semibold uppercase tracking-[0.12em] underline">
              All Viewings
            </Link>
          </div>

          {upcomingInspectionsList.length > 0 ? (
            <div className="divide-y divide-stone/70">
              {upcomingInspectionsList.map((insp) => (
                <div key={insp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-charcoal truncate">
                      {insp.client_name} — {insp.property_title}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDateTimeDisplay(insp.scheduled_at)}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-ivory border border-stone text-[0.65rem] uppercase">
                    {insp.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-6 bg-ivory/60 text-xs text-muted text-center">
              No upcoming property inspections scheduled.
            </p>
          )}
        </section>

        {/* Recent Notifications & Audit Events */}
        <section className="bg-offwhite border border-stone p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow-label text-muted">GOVERNANCE & NOTIFICATIONS</p>
              <h2 className="font-editorial text-2xl text-charcoal">Recent Activity</h2>
            </div>
            <Link href="/admin/audit" className="text-xs font-semibold uppercase tracking-[0.12em] underline">
              Audit Log
            </Link>
          </div>

          {recentAuditLogs.length > 0 ? (
            <div className="divide-y divide-stone/70">
              {recentAuditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 text-xs">
                  <p className="text-charcoal font-medium">{log.summary}</p>
                  <p className="text-muted mt-0.5">
                    {log.actor_email} · {formatDateTimeDisplay(log.created_at)}
                  </p>
                </div>
              ))}
            </div>
          ) : recentNotifications.length > 0 ? (
            <div className="divide-y divide-stone/70">
              {recentNotifications.slice(0, 5).map((n) => (
                <div key={n.id} className="py-2.5 text-xs">
                  <p className="text-charcoal font-medium">{n.title}</p>
                  <p className="text-muted">{n.body}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-6 bg-ivory/60 text-xs text-muted text-center">
              Audit events and operational notifications will appear here automatically.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
