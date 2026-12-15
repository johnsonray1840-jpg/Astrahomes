# Astra Homes — Technical Audit & System Architecture

## 1. Executive Summary

Astra Homes is a production-grade luxury real estate brokerage and property advisory platform built for Lagos, Nigeria. It replaces the initial `localStorage` static prototype archived in `legacy-prototype/` with a strict Next.js App Router, TypeScript, and PostgreSQL/Supabase architecture covering:

- **Public Luxury Brokerage Experience:** Multi-page editorial website (`/`, `/properties`, `/properties/[slug]`, `/locations`, `/locations/[slug]`, `/sell`, `/enquire`, `/about`, `/founders`, `/contact`, `/privacy`, `/terms`).
- **Private Administration & Operations Workspace (`/admin/*`):** Authenticated operational suite with separate named founder accounts, password recovery, TOTP MFA, role-based access control, 7-stage property publication workflow & 7-point compliance gate, media library, private seller documents with signed URLs, 9-stage Buyer CRM, 10-stage Seller & Mandate CRM, Inspection management, Sales/Transaction tracking, 30% deposit threshold & 10% commission engine, Site/Founder CMS, Privacy data retention/deletion controls, and immutable audit trail.

## 2. Prototype Audit Findings

- **Visual Direction Retained & Elevated:** Dark architectural hero framing, oversized editorial serif typography, restrained muted-champagne (`#B69A72`) accents against deep charcoal (`#151515`), warm ivory (`#F3F0E9`), off-white (`#FAF9F6`), warm stone (`#D8D1C5`), and muted grey (`#77756F`), numbered editorial sections (`01 / ...`), and explicit separation of editorial photography from live inventory.
- **Compliance & Brand Fixes Applied:**
  - Founder 1 corrected from prototype's `Divine Chinwendu` + unverified experience text to `Divine` (`[full legal name to be confirmed]`) with strictly approved responsibilities.
  - Hero copy updated to editable brand copy (*"Spaces That Define A Legacy."*).
  - Legal status consistently stated as provisional working brand identity pending CAC name reservation/incorporation and applicable regulatory approvals.
  - Zero fabricated properties, zero rentals/short-lets/off-plan marketing, zero invented contact numbers or registration numbers.
- **Accessibility & Mobile Fixes Applied:**
  - Replaced sub-12px (`6px`–`11px`) form inputs and micro-labels with ≥16px (`1rem`) form inputs (preventing iOS Safari zoom jumps), ≥48px touch targets, semantic `<search>`, `<dialog>`, `<nav>`, `<table>` landmarks, and container-query responsive tables.

## 3. Architectural Boundaries

- `supabase/migrations/` — Authoritative PostgreSQL DDL, normalised 23-table schema, triggers, storage buckets, and Row Level Security (`ENABLE ROW LEVEL SECURITY` + `CREATE POLICY`).
- `src/lib/domain/` — Pure, deterministic TypeScript business rules (Nigerian Naira formatting, 4 pricing tiers, 16 Lagos neighbourhoods, 7-point property publication gate, 30% deposit threshold & 10% commission calculation engine).
- `src/lib/validation/` — Shared Zod schemas + server-side input sanitisation for every public form and administrative mutation.
- `src/lib/supabase/` — `@supabase/ssr` server/browser/middleware clients and server-only service adapter.
- `src/lib/db/` — Server-only repository layer supporting seamless execution against Supabase PostgreSQL in cloud production and embedded PostgreSQL (`@electric-sql/pglite`) executing the identical SQL migrations locally when cloud credentials are not yet configured.
- `src/lib/security/` — Server-side sliding-window rate limiter, honeypot + Cloudflare Turnstile spam verification, HMAC signed private document URLs, password hashing (`scrypt`), TOTP MFA (`RFC 6238`), and audit logging.
- `src/lib/notifications/` — Transactional notification service with Resend email integration and explicit setup diagnostics when unconfigured.
