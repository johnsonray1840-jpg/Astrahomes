# ASTRA HOMES — Luxury Real Estate Brokerage & Advisory Platform

> **Exceptional properties. Thoughtfully represented.**
>
> *Provisional Brand Notice:* Astra Homes is currently configured as a working brand identity pending CAC name reservation and incorporation as a Nigerian Private Company Limited by Shares (intended 50% / 50% equal ownership between **Divine** and **Praise Godswill Sunday**), and pending applicable regulatory approvals.

---

## 1. Platform Overview

Astra Homes is a complete, production-grade luxury real estate brokerage platform built exclusively for **outright property sales** (residential residences, verified land plots, and commercial buildings) across **16 premier Lagos neighbourhoods**—strictly excluding rentals, short-lets, and off-plan speculative marketing.

### Core Modules

1. **VELORÉ-Inspired Public Brokerage Website (`/`, `/properties`, `/properties/[slug]`, `/locations`, `/locations/[slug]`, `/enquire`, `/sell`, `/about`, `/founders`, `/contact`, `/privacy`, `/terms`):**
   - Deep charcoal (`#151515`), warm ivory (`#F3F0E9`), off-white (`#FAF9F6`), warm stone (`#D8D1C5`), and restrained muted champagne (`#B69A72`) design language with `Cormorant Garamond` and `Manrope` typography.
   - Numeric Naira (`₦140,000,000`) catalogue filtering across all 4 pricing segments, 3 asset categories, 12 subcategories, and 16 dedicated Lagos neighbourhood pages.
   - 4-step **Private Property Enquiries** brief (`AH-BUY-...`) and **Sell With Us** owner intake (`AH-SEL-...`) with confidential private vault upload.
2. **Private Administration Dashboard (`/admin/*`):**
   - Separate named founder accounts (`Divine` & `Praise Godswill Sunday`), password recovery, TOTP Multi-Factor Authentication, and Role-Based Access Control.
   - **12 Live Executive KPIs** & real-time operational activity feed.
   - **Property & Media Management:** 7-stage publication workflow (`Draft` → `Due Diligence` → `Approved` → `Published` → `Under Offer` → `Sold` / `Withdrawn`), server- and SQL-enforced **7-point mandatory publication compliance gate**, genuine photo/video gallery manager (cover selection, reordering, captions), private preview, and confidential exact-address protection.
   - **Buyer CRM, Seller CRM & Mandates:** 9-stage buyer pipeline, 10-stage seller pipeline, written mandate tracker, private internal notes, follow-up history, short-lived signed URLs for private seller documents, and NDPA personal data erasure controls.
   - **Inspection Management:** Accompanied viewing scheduler, attendance tracking, and negotiation next steps.
   - **Sales, Transactions & Commission Engine:** Implements the **10% seller-paid commission on final agreed sale price** and **30% verified seller deposit receipt payment trigger**, requiring documented evidence and explicit administrative confirmation before marking commission due, while tracking invoices, payments, operating expenses, tax provisions, and corporate reserves independently of 50/50 founder shareholding.

---

## 2. Technical Architecture

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict Mode), Tailwind CSS 4, React Hook Form, Zod, Lucide React.
- **Backend & Database:** Supabase PostgreSQL (`@supabase/ssr`, `@supabase/supabase-js`), PostgreSQL Row Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`), Supabase Auth (with TOTP MFA), and Supabase Storage (`property-media` + private `private-documents`).
- **Local Zero-Dependency PostgreSQL Engine:** When cloud Supabase environment variables are not yet populated locally, the server automatically runs the exact `supabase/migrations/*.sql` schema and RLS policies inside an embedded persistent PostgreSQL instance (`@electric-sql/pglite` under `.data/postgres`)—never browser `localStorage`—while surfacing a clear configuration banner in `/admin`.
- **Quality Assurance:** Vitest (unit + real PostgreSQL RLS security tests), Playwright (end-to-end + multi-viewport `320px`–`1440px` responsive tests), ESLint, and TypeScript strict checks.

---

## 3. Getting Started Locally

```bash
# 1. Install dependencies
npm install

# 2. Optional: copy .env.example to .env.local to connect Supabase Cloud / Resend / Turnstile
cp .env.example .env.local

# 3. Start the development server
npm run dev
```

- **Public Website:** http://localhost:3000
- **Administration Suite:** http://localhost:3000/admin
  - On first local visit (before Supabase Cloud is connected), visit `/admin/setup` to initialize separate individual credentials for both founders (`Divine` and `Praise Godswill Sunday`).

---

## 4. Verification & Testing Commands

```bash
# TypeScript strict check
npm run typecheck

# ESLint check
npm run lint

# Unit tests + PostgreSQL Row Level Security (RLS) & Commission Engine tests
npm test

# Production build validation
npm run build

# End-to-End & Responsive Playwright browser verification
npm run test:e2e
```

---

## 5. Documentation Index

- `docs/TECHNICAL_AUDIT_AND_ARCHITECTURE.md` — Prototype audit findings & production system architecture.
- `docs/FOUNDER_SETUP_AND_DEPLOYMENT.md` — Step-by-step Supabase Cloud setup, founder account provisioning, legal checklist, and Vercel deployment guide.
- `docs/EDITORIAL_IMAGE_REGISTER.md` — Editorial stock photography source & rights register.
- `business-rules.md` — Internal commercial rules & operating safeguards.
- `legacy-prototype/` — Archived initial static HTML/CSS/JS prototype for historical reference.
