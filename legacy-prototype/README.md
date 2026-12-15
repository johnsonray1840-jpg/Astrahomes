# Astra Homes — luxury property website prototype

A responsive static front-end prototype for the working Astra Homes identity. The visual direction is inspired by the VELORÉ luxury real-estate UI concept the founders selected: cinematic dark hero, oversized editorial serif typography, restrained navigation, warm-ivory sections, architectural imagery and a considered property catalogue. This implementation uses its own copy and layout details rather than its brand assets.

## Included

- `index.html` — public-facing website, property-category presentation, Lagos location collections, founder profiles, buyer enquiry form and seller enquiry form.
- `styles.css` — responsive design system and mobile/tablet layouts.
- `app.js` — navigation and demo form behaviour.
- `admin.html` — local admin dashboard prototype.
- `admin.css` — dashboard styling.
- `admin.js` — local property record CRUD and lead inbox behaviour.
- `business-rules.md` — the founders' current business decisions and operating safeguards.

## Run locally

No build step is required for this visual prototype. From this folder, run:

```bash
python3 -m http.server 8080
```

Then visit:

- Public website: `http://localhost:8080/`
- Admin prototype: `http://localhost:8080/admin.html`

Use a current desktop or mobile browser. Google Fonts and Unsplash editorial photography require an internet connection.

## Important prototype limits

This is a **front-end prototype**, not a production real-estate platform.

- Enquiry forms save into the current browser's `localStorage` only. They do not send email, WhatsApp notifications, or reach the founders.
- The admin page uses browser `localStorage` only. It has no login, permissions, server-side validation, database, audit log or cloud backup. Do not publish it or put real client details into it.
- Admin image uploads are local previews only. They are not uploaded to durable cloud storage.
- Property catalogue starts empty. Category photography on the public site is editorial placeholder imagery and is explicitly disclosed as non-listing photography. Do not present it as active property inventory.
- The founders' portrait blocks are placeholders, not portraits.
- Contact details are intentionally omitted until official company contact channels are chosen.
- The public footer states that the name is a working identity and registration is pending. Update this only when CAC incorporation is complete and the final legal name/brand has been confirmed.

## Production architecture recommendation

Move the public site and admin to a Next.js application with Supabase/PostgreSQL and Supabase Storage (or an equivalent managed database/storage system). At minimum implement:

1. Supabase Auth with named accounts for both founders, MFA, secure password recovery and role-based permissions.
2. PostgreSQL tables for properties, property media, seller mandates, sellers, buyer enquiries, inspections, offers, transactions, commission invoices, users and audit events.
3. Row Level Security for all client and property data. Public visitors should only read approved/published listing fields.
4. Server-side validation and controlled image/video upload to private or properly scoped storage. Validate MIME type, extension, file size and image dimensions; scan uploads as appropriate.
5. Enquiry notification workflow via a chosen email/CRM provider and optional WhatsApp Business integration. Do not expose secret API keys in browser code.
6. A secure property publication workflow: Draft → Due diligence → Approved → Published → Under offer / Sold / Withdrawn. Require written seller authority before publishing.
7. Privacy notice, consent, retention/deletion controls, terms of use, seller mandate templates and transaction/audit records.
8. SEO metadata, Open Graph images, sitemap, robots rules, analytics with appropriate consent, accessibility checks and performance optimisation.
9. Legal and regulatory review of CAC incorporation, LASRERA eligibility/registration, brokerage mandate wording and commission payment terms before transactions begin.

## Brand copy and founder details

The founder biographies are first drafts based only on the responsibilities supplied in the brief. Confirm names, spelling, titles and wording with both founders. Add genuine founder portraits before the public launch. Do not insert unsupported awards, credentials, years of experience or transaction counts.

## Editorial photography

The current page references images hosted by Unsplash for mood/brand presentation. Review the specific image licence and source before commercial deployment; download approved assets into your own managed media library and retain a source/rights register. For property listings, use original photographs/video of the specific property and do not substitute lifestyle stock images.
