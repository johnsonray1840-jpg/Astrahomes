# Astra Homes — Founder Setup, Database Provisioning & Vercel Deployment Guide

## 1. Pre-Launch Legal & Regulatory Safeguards

Before removing the provisional working brand disclaimer or executing commercial transactions:

1. **CAC Incorporation:** Complete the Corporate Affairs Commission (CAC) name availability search, reservation, and incorporation as a Nigerian Private Company Limited by Shares reflecting the intended **50% / 50%** shareholding and directorship between **Divine** (confirming full statutory legal name) and **Praise Godswill Sunday**, alongside a signed Shareholders' Agreement.
2. **LASRERA & Regulatory Compliance:** Confirm and obtain all applicable Lagos State Real Estate Regulatory Authority (LASRERA) registrations/permits prior to making any regulatory claims.
3. **Written Seller Mandate Legal Review:** Have a qualified Lagos real estate solicitor review the written seller mandate template—specifically the **10% seller-paid commission on final agreed property sale price** and the **30% verified seller deposit receipt payment trigger**—for compliance with applicable Lagos State regulations, tax obligations (VAT/WHT/CIT), and deal structures.
4. **Corporate Banking & Accounting:** Direct all collected commissions to the incorporated company's corporate bank account. Account properly for operating expenses, tax provisions, and corporate reserves before declaring agreed founder distributions.

---

## 2. Supabase Cloud Setup (Database, RLS, Auth & Storage)

1. Create a new Supabase project (recommended region closest to West Africa / Europe West).
2. Open the **Supabase SQL Editor** (or connect via `supabase link` + `supabase db push`) and execute the three migrations in order:
   - `supabase/migrations/0001_astra_homes_schema.sql`
   - `supabase/migrations/0002_rls_and_storage.sql`
   - `supabase/migrations/0003_seed_reference_data.sql`
3. Verify in **Supabase Storage** that the two buckets were created by Migration `0002`:
   - `property-media` (public read for approved property media; authenticated staff write)
   - `private-documents` (`public = false`; private vault accessible strictly via short-lived signed URLs)
4. In **Supabase Authentication → Settings**:
   - Keep **Allow new users to sign up** turned **OFF** (`enable_signup = false`) so only explicitly provisioned administrators exist.
   - Enable **Multi-Factor Authentication (TOTP)**.
   - Set **Site URL** to your production domain (e.g. `https://astrahomes.ng`) and add `https://<your-domain>/admin/recover` to **Redirect URLs**.

---

## 3. Provisioning Separate Individual Founder Accounts

Astra Homes strictly prohibits shared administrator logins. Both founders must maintain separate named accounts so every approval, deposit verification, and CRM action carries an attributable audit record.

1. Copy `.env.example` to `.env.local` and populate:
   ```bash
   NEXT_PUBLIC_SITE_URL=https://your-production-domain.com
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

   ASTRA_FOUNDER_1_EMAIL=<divine-official-email>
   ASTRA_FOUNDER_1_INITIAL_PASSWORD=<strong-unique-password-min-12-chars>
   ASTRA_FOUNDER_2_EMAIL=<praise-official-email>
   ASTRA_FOUNDER_2_INITIAL_PASSWORD=<strong-unique-password-min-12-chars>
   ```
2. Run the provisioning script once from your workstation:
   ```bash
   node --env-file=.env.local scripts/provision-founders.mjs
   ```
3. Immediately delete the four `ASTRA_FOUNDER_*` lines from `.env.local`.
4. Have **Divine** and **Praise Godswill Sunday** each sign in at `/admin/login`, navigate to **Settings & Founders → Section 4 (Account Security)**, and enrol their personal Authenticator App (TOTP MFA).

---

## 4. Transactional Notifications & Contact Channels

1. **Resend Transactional Email:**
   - Verify your sending domain in Resend and add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (e.g. `Astra Homes Advisory <advisory@yourdomain.com>`).
   - In `/admin/settings`, add both founders' email addresses under **Notification Recipient Emails**.
2. **Cloudflare Turnstile (Optional Bot Challenge):**
   - Create a Turnstile widget for your domain and add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Server-side rate limiting and accessible honeypot protection remain active at all times.
3. **Official Telephone, Email & WhatsApp Click-to-Chat:**
   - Once official company contact lines are active, enter them in `/admin/settings → Section 1`. Public contact details and WhatsApp click-to-chat buttons activate automatically across the website.

---

## 5. Deploying to Vercel

1. Push the repository to a private GitHub/GitLab repository (confirm `.env.local` and `.data/` are ignored via `.gitignore`).
2. Import the project into **Vercel** (Framework Preset: **Next.js**).
3. Configure the following Environment Variables in Vercel (**Production** & **Preview**):
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(Server-only — never prefix with `NEXT_PUBLIC_`)*
   - `RESEND_API_KEY` & `RESEND_FROM_EMAIL` *(when ready)*
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY` *(when ready)*
4. Deploy and attach your custom domain in **Vercel → Settings → Domains**.
5. Verify post-deployment:
   - `/robots.txt` disallows `/admin` and `/api/admin`.
   - `/admin` redirects unauthenticated visitors to `/admin/login`.
   - Public `/properties` displays zero test/demo listings.
