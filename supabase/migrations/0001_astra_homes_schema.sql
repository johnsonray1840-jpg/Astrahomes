-- ============================================================================
-- ASTRA HOMES — MIGRATION 0001: CORE POSTGRESQL SCHEMA
-- Compatible with Supabase PostgreSQL (15/16/17) and Embedded PostgreSQL (PGlite)
-- ============================================================================

-- Ensure auth schema, auth.uid(), and standard Supabase roles exist when running
-- in standalone PostgreSQL / CI environments; no-ops on Supabase Cloud.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    CREATE SCHEMA auth;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    EXECUTE $fn$
      CREATE FUNCTION auth.uid()
      RETURNS UUID
      LANGUAGE sql
      STABLE
      AS $body$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
      $body$;
    $fn$;
  END IF;
END
$$;

-- Updated timestamp trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. PROFILES (Named accounts for founders and authorised team members)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('founder', 'admin', 'advisor')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Internal table used strictly by local server development engine when Supabase Auth cloud keys are unset
CREATE TABLE IF NOT EXISTS public.local_auth_accounts (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  totp_secret TEXT,
  totp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  recovery_token_hash TEXT,
  recovery_expires_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. FOUNDER PROFILES (Public editorial showcase, editable via Admin)
CREATE TABLE IF NOT EXISTS public.founder_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  legal_name_note TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  ownership_percentage NUMERIC(5,2) NOT NULL DEFAULT 50.00 CHECK (ownership_percentage >= 0 AND ownership_percentage <= 100),
  biography TEXT NOT NULL,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  portrait_url TEXT,
  portrait_initials TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SITE SETTINGS (Public brand copy & verified contact details only — zero commission rules exposed)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  brand_name TEXT NOT NULL DEFAULT 'ASTRA HOMES',
  is_provisional_brand BOOLEAN NOT NULL DEFAULT TRUE,
  legal_company_name TEXT,
  legal_status_disclaimer TEXT NOT NULL DEFAULT 'Astra Homes is a provisional working brand identity pending CAC name availability search, reservation and incorporation. It is not represented as a CAC-registered company or LASRERA-licensed operator.',
  company_structure_note TEXT NOT NULL DEFAULT 'Intended Nigerian Private Company Limited by Shares (50% / 50% equal founder ownership, subject to final incorporation documents and legal advice).',
  positioning_statement TEXT NOT NULL DEFAULT 'Exceptional properties. Thoughtfully represented.',
  hero_eyebrow TEXT NOT NULL DEFAULT 'LAGOS · PRIVATE PROPERTY BROKERAGE & ADVISORY',
  hero_headline TEXT NOT NULL DEFAULT 'Spaces That Define A Legacy.',
  hero_supporting_text TEXT NOT NULL DEFAULT 'A considered collection of exceptional properties across Lagos, thoughtfully represented for those who value distinction, location and lasting value.',
  official_phone TEXT,
  official_email TEXT,
  whatsapp_number TEXT,
  office_location_label TEXT NOT NULL DEFAULT 'Lagos, Nigeria',
  office_address TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. INTERNAL BUSINESS SETTINGS (Confidential operational rules — strictly private)
CREATE TABLE IF NOT EXISTS public.internal_business_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  default_commission_percentage NUMERIC(5,2) NOT NULL DEFAULT 10.00 CHECK (default_commission_percentage > 0 AND default_commission_percentage <= 100),
  deposit_trigger_percentage NUMERIC(5,2) NOT NULL DEFAULT 30.00 CHECK (deposit_trigger_percentage > 0 AND deposit_trigger_percentage <= 100),
  commission_policy_legal_notice TEXT NOT NULL DEFAULT 'Internal working commercial policy: fixed 10% seller-paid commission calculated on final agreed property sale price, triggered upon verified seller receipt of a buyer deposit >= 30% of agreed purchase price. Associated seller-mandate wording must undergo Lagos real-estate legal and regulatory review before commercial execution.',
  notification_recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  personal_data_retention_days INTEGER NOT NULL DEFAULT 730 CHECK (personal_data_retention_days >= 30),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LOCATIONS (All 16 Lagos target neighbourhoods)
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  market_tier TEXT NOT NULL CHECK (market_tier IN ('ultra_premium', 'prime_lagos', 'emerging_luxury', 'premium_mainland')),
  tier_label TEXT NOT NULL,
  short_summary TEXT NOT NULL,
  editorial_intro TEXT NOT NULL,
  lifestyle_positioning TEXT NOT NULL,
  relevant_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  editorial_image_url TEXT NOT NULL,
  editorial_image_alt TEXT NOT NULL,
  editorial_image_register_id TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  seo_description TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PROPERTY AMENITIES
CREATE TABLE IF NOT EXISTS public.property_amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  category_group TEXT NOT NULL DEFAULT 'general',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. SELLERS (Property owners & authorised representatives — strictly private)
CREATE TABLE IF NOT EXISTS public.sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT NOT NULL,
  preferred_contact_method TEXT NOT NULL DEFAULT 'phone' CHECK (preferred_contact_method IN ('phone', 'whatsapp', 'email')),
  ownership_status TEXT NOT NULL DEFAULT 'owner' CHECK (ownership_status IN ('owner', 'authorised_representative', 'family_estate_representative', 'corporate_owner', 'other')),
  identity_verified BOOLEAN NOT NULL DEFAULT FALSE,
  identity_verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  identity_verified_at TIMESTAMPTZ,
  verification_notes TEXT NOT NULL DEFAULT '',
  pipeline_stage TEXT NOT NULL DEFAULT 'new_seller_lead' CHECK (
    pipeline_stage IN (
      'new_seller_lead',
      'contacted',
      'property_information_received',
      'ownership_and_authority_review',
      'due_diligence',
      'mandate_pending',
      'mandate_signed',
      'property_approved',
      'active_listing',
      'rejected_or_closed'
    )
  ),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PROPERTIES (Sales-only represented inventory)
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('residential', 'land', 'commercial')),
  subcategory TEXT NOT NULL CHECK (
    subcategory IN (
      'detached_duplex',
      'luxury_detached_mansion',
      'terraced_house',
      'townhouse',
      'luxury_apartment',
      'penthouse',
      'residential_land',
      'premium_estate_plot',
      'commercial_land',
      'commercial_building',
      'office_building',
      'investment_commercial'
    )
  ),
  listing_type TEXT NOT NULL DEFAULT 'sale' CHECK (listing_type = 'sale'),
  location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE RESTRICT,
  seller_id UUID REFERENCES public.sellers(id) ON DELETE SET NULL,
  asking_price_ngn NUMERIC(18,2) NOT NULL CHECK (asking_price_ngn > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'due_diligence', 'approved', 'published', 'under_offer', 'sold', 'withdrawn')
  ),
  availability_note TEXT NOT NULL DEFAULT 'Available for Private Viewing',
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  architectural_style TEXT NOT NULL DEFAULT '',
  bedrooms INTEGER CHECK (bedrooms IS NULL OR bedrooms >= 0),
  bathrooms INTEGER CHECK (bathrooms IS NULL OR bathrooms >= 0),
  toilets INTEGER CHECK (toilets IS NULL OR toilets >= 0),
  parking_spaces INTEGER CHECK (parking_spaces IS NULL OR parking_spaces >= 0),
  land_area_sqm NUMERIC(12,2) CHECK (land_area_sqm IS NULL OR land_area_sqm > 0),
  building_area_sqm NUMERIC(12,2) CHECK (building_area_sqm IS NULL OR building_area_sqm > 0),
  display_location_label TEXT NOT NULL DEFAULT '',
  published_address TEXT,
  publish_exact_address_authorised BOOLEAN NOT NULL DEFAULT FALSE,
  video_tour_url TEXT,
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  title_document_type TEXT NOT NULL DEFAULT '',
  title_verified BOOLEAN NOT NULL DEFAULT FALSE,
  -- 7-point mandatory publication compliance checks
  written_authority_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  seller_identity_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  property_info_reviewed BOOLEAN NOT NULL DEFAULT FALSE,
  documentation_checked BOOLEAN NOT NULL DEFAULT FALSE,
  genuine_media_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  asking_price_approved BOOLEAN NOT NULL DEFAULT FALSE,
  admin_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT published_requires_full_compliance CHECK (
    status <> 'published' OR (
      written_authority_confirmed = TRUE AND
      seller_identity_confirmed = TRUE AND
      property_info_reviewed = TRUE AND
      documentation_checked = TRUE AND
      genuine_media_confirmed = TRUE AND
      asking_price_approved = TRUE AND
      admin_approved = TRUE
    )
  ),
  CONSTRAINT published_address_requires_authorisation CHECK (
    published_address IS NULL OR publish_exact_address_authorised = TRUE
  )
);

-- 9. PROPERTY PRIVATE RECORDS (Confidential exact address & due diligence notes — zero public access)
CREATE TABLE IF NOT EXISTS public.property_private_records (
  property_id UUID PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
  confidential_exact_address TEXT NOT NULL DEFAULT '',
  owner_address_disclosure_authorised BOOLEAN NOT NULL DEFAULT FALSE,
  company_address_disclosure_approved BOOLEAN NOT NULL DEFAULT FALSE,
  due_diligence_notes TEXT NOT NULL DEFAULT '',
  title_verification_evidence TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. PROPERTY MEDIA (Genuine property photographs & video tours)
CREATE TABLE IF NOT EXISTS public.property_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  storage_bucket TEXT NOT NULL DEFAULT 'property-media',
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  caption TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL DEFAULT '',
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PROPERTY AMENITY ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.property_amenity_assignments (
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  amenity_id UUID NOT NULL REFERENCES public.property_amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (property_id, amenity_id)
);

-- 12. SELLER ENQUIRIES ("Sell With Us" inbound submissions — never auto-published)
CREATE TABLE IF NOT EXISTS public.seller_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  seller_id UUID REFERENCES public.sellers(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  property_category TEXT NOT NULL,
  property_location TEXT NOT NULL,
  approximate_address TEXT NOT NULL,
  asking_price_ngn NUMERIC(18,2) CHECK (asking_price_ngn IS NULL OR asking_price_ngn > 0),
  property_description TEXT NOT NULL,
  ownership_status TEXT NOT NULL,
  preferred_contact_method TEXT NOT NULL CHECK (preferred_contact_method IN ('phone', 'whatsapp', 'email')),
  supporting_information TEXT NOT NULL DEFAULT '',
  consent_to_contact BOOLEAN NOT NULL CHECK (consent_to_contact = TRUE),
  pipeline_stage TEXT NOT NULL DEFAULT 'new_seller_lead' CHECK (
    pipeline_stage IN (
      'new_seller_lead',
      'contacted',
      'property_information_received',
      'ownership_and_authority_review',
      'due_diligence',
      'mandate_pending',
      'mandate_signed',
      'property_approved',
      'active_listing',
      'rejected_or_closed'
    )
  ),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. SELLER MANDATES (Written marketing authority & agreed commission terms)
CREATE TABLE IF NOT EXISTS public.seller_mandates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  mandate_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    mandate_status IN ('pending', 'under_legal_review', 'signed', 'active', 'expired', 'revoked')
  ),
  agreed_commission_percentage NUMERIC(5,2) NOT NULL DEFAULT 10.00 CHECK (agreed_commission_percentage > 0 AND agreed_commission_percentage <= 100),
  deposit_trigger_percentage NUMERIC(5,2) NOT NULL DEFAULT 30.00 CHECK (deposit_trigger_percentage > 0 AND deposit_trigger_percentage <= 100),
  mandate_start_date DATE,
  mandate_expiry_date DATE,
  requires_legal_review BOOLEAN NOT NULL DEFAULT TRUE,
  legal_review_completed BOOLEAN NOT NULL DEFAULT FALSE,
  signed_date DATE,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. SELLER DOCUMENTS (Private storage only — served solely via short-lived signed URLs)
CREATE TABLE IF NOT EXISTS public.seller_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES public.sellers(id) ON DELETE CASCADE,
  seller_enquiry_id UUID REFERENCES public.seller_enquiries(id) ON DELETE CASCADE,
  seller_mandate_id UUID REFERENCES public.seller_mandates(id) ON DELETE SET NULL,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL CHECK (
    document_type IN ('ownership_title', 'identity_authority', 'signed_mandate', 'survey_or_approval', 'supporting_document', 'deposit_receipt_evidence')
  ),
  file_name TEXT NOT NULL,
  storage_bucket TEXT NOT NULL DEFAULT 'private-documents',
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. BUYER ENQUIRIES (Private Property Enquiries & Buyer CRM pipeline)
CREATE TABLE IF NOT EXISTS public.buyer_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  preferred_contact_method TEXT NOT NULL CHECK (preferred_contact_method IN ('whatsapp', 'phone', 'email')),
  property_category TEXT NOT NULL,
  preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_budget_ngn NUMERIC(18,2) CHECK (min_budget_ngn IS NULL OR min_budget_ngn >= 0),
  max_budget_ngn NUMERIC(18,2) CHECK (max_budget_ngn IS NULL OR max_budget_ngn >= 0),
  bedrooms INTEGER CHECK (bedrooms IS NULL OR bedrooms >= 0),
  bathrooms INTEGER CHECK (bathrooms IS NULL OR bathrooms >= 0),
  land_size_sqm NUMERIC(12,2) CHECK (land_size_sqm IS NULL OR land_size_sqm >= 0),
  building_size_sqm NUMERIC(12,2) CHECK (building_size_sqm IS NULL OR building_size_sqm >= 0),
  preferred_amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  architectural_preferences TEXT NOT NULL DEFAULT '',
  additional_requirements TEXT NOT NULL DEFAULT '',
  timeline TEXT NOT NULL CHECK (
    timeline IN ('immediately', 'within_30_days', 'within_3_months', 'within_6_months', 'more_than_6_months', 'still_exploring')
  ),
  ideal_property_brief TEXT NOT NULL DEFAULT '',
  privacy_consent BOOLEAN NOT NULL CHECK (privacy_consent = TRUE),
  source_property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  pipeline_stage TEXT NOT NULL DEFAULT 'new_enquiry' CHECK (
    pipeline_stage IN (
      'new_enquiry',
      'contacted',
      'qualified',
      'property_matching',
      'inspection_scheduled',
      'offer_submitted',
      'negotiation',
      'successful',
      'lost_or_closed'
    )
  ),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. ENQUIRY NOTES (Strictly internal CRM notes)
CREATE TABLE IF NOT EXISTS public.enquiry_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('buyer_enquiry', 'seller_enquiry', 'seller', 'property', 'inspection', 'transaction')),
  entity_id UUID NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. ENQUIRY ACTIVITIES (CRM follow-ups & pipeline logs)
CREATE TABLE IF NOT EXISTS public.enquiry_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('buyer_enquiry', 'seller_enquiry', 'seller', 'property', 'inspection', 'transaction')),
  entity_id UUID NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. INSPECTIONS
CREATE TABLE IF NOT EXISTS public.inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  buyer_enquiry_id UUID REFERENCES public.buyer_enquiries(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'scheduled', 'confirmed', 'completed', 'rescheduled', 'cancelled')
  ),
  attendance_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    attendance_status IN ('pending', 'attended', 'did_not_attend', 'rescheduled')
  ),
  inspection_notes TEXT NOT NULL DEFAULT '',
  next_steps TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. OFFERS
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  buyer_enquiry_id UUID REFERENCES public.buyer_enquiries(id) ON DELETE SET NULL,
  buyer_name TEXT NOT NULL,
  offer_amount_ngn NUMERIC(18,2) NOT NULL CHECK (offer_amount_ngn > 0),
  offer_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'under_review', 'countered', 'accepted', 'declined', 'withdrawn')
  ),
  notes TEXT NOT NULL DEFAULT '',
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. TRANSACTIONS (Agreed property sales & 30% deposit / 10% commission tracking)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE RESTRICT,
  seller_id UUID REFERENCES public.sellers(id) ON DELETE SET NULL,
  buyer_enquiry_id UUID REFERENCES public.buyer_enquiries(id) ON DELETE SET NULL,
  seller_name TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  agreed_price_ngn NUMERIC(18,2) NOT NULL CHECK (agreed_price_ngn > 0),
  offer_date DATE,
  agreement_date DATE,
  commission_percentage NUMERIC(5,2) NOT NULL DEFAULT 10.00 CHECK (commission_percentage > 0 AND commission_percentage <= 100),
  calculated_commission_ngn NUMERIC(18,2) NOT NULL CHECK (calculated_commission_ngn >= 0),
  deposit_threshold_percentage NUMERIC(5,2) NOT NULL DEFAULT 30.00 CHECK (deposit_threshold_percentage > 0 AND deposit_threshold_percentage <= 100),
  deposit_threshold_ngn NUMERIC(18,2) NOT NULL CHECK (deposit_threshold_ngn >= 0),
  verified_deposit_received_ngn NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (verified_deposit_received_ngn >= 0),
  latest_deposit_received_date DATE,
  deposit_threshold_met BOOLEAN NOT NULL DEFAULT FALSE,
  threshold_reached_date DATE,
  commission_due_status TEXT NOT NULL DEFAULT 'not_due' CHECK (
    commission_due_status IN ('not_due', 'threshold_met_pending_confirmation', 'due')
  ),
  commission_due_confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  commission_due_confirmed_at TIMESTAMPTZ,
  commission_invoice_reference TEXT,
  commission_payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (
    commission_payment_status IN ('unpaid', 'invoiced', 'partially_paid', 'paid')
  ),
  commission_paid_ngn NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (commission_paid_ngn >= 0),
  completion_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (
    completion_status IN ('in_progress', 'deposit_stage', 'closing', 'completed', 'cancelled')
  ),
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT commission_due_requires_admin_confirmation CHECK (
    commission_due_status <> 'due' OR (
      deposit_threshold_met = TRUE AND
      commission_due_confirmed_by IS NOT NULL AND
      commission_due_confirmed_at IS NOT NULL
    )
  )
);

-- 21. TRANSACTION DEPOSITS (Documented seller deposit receipts)
CREATE TABLE IF NOT EXISTS public.transaction_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  amount_ngn NUMERIC(18,2) NOT NULL CHECK (amount_ngn > 0),
  received_by_seller_date DATE NOT NULL,
  evidence_type TEXT NOT NULL CHECK (
    evidence_type IN ('seller_written_confirmation', 'bank_credit_advice', 'solicitor_confirmation', 'signed_acknowledgement_receipt')
  ),
  evidence_reference TEXT NOT NULL,
  evidence_document_id UUID REFERENCES public.seller_documents(id) ON DELETE SET NULL,
  admin_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. COMMISSION INVOICES
CREATE TABLE IF NOT EXISTS public.commission_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  amount_ngn NUMERIC(18,2) NOT NULL CHECK (amount_ngn > 0),
  issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'void')),
  issued_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. COMMISSION PAYMENTS (Separating gross revenue from expenses, taxes, reserves & agreed distributions)
CREATE TABLE IF NOT EXISTS public.commission_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.commission_invoices(id) ON DELETE SET NULL,
  amount_paid_ngn NUMERIC(18,2) NOT NULL CHECK (amount_paid_ngn > 0),
  payment_date DATE NOT NULL,
  payment_reference TEXT NOT NULL,
  operating_expense_allocation_ngn NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (operating_expense_allocation_ngn >= 0),
  tax_provision_allocation_ngn NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (tax_provision_allocation_ngn >= 0),
  company_reserve_allocation_ngn NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (company_reserve_allocation_ngn >= 0),
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  recipient_email TEXT,
  delivery_channel TEXT NOT NULL DEFAULT 'in_app',
  delivery_status TEXT NOT NULL CHECK (
    delivery_status IN ('recorded', 'sent', 'skipped_provider_unconfigured', 'failed')
  ),
  provider_message_id TEXT,
  related_entity_type TEXT,
  related_entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT 'system',
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_properties_status_published ON public.properties(status, asking_price_ngn DESC);
CREATE INDEX IF NOT EXISTS idx_properties_location ON public.properties(location_id, status);
CREATE INDEX IF NOT EXISTS idx_properties_category ON public.properties(category, subcategory, status);
CREATE INDEX IF NOT EXISTS idx_properties_featured ON public.properties(is_featured) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_property_media_property ON public.property_media(property_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_locations_tier_order ON public.locations(market_tier, display_order);
CREATE INDEX IF NOT EXISTS idx_buyer_enquiries_stage ON public.buyer_enquiries(pipeline_stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_enquiries_stage ON public.seller_enquiries(pipeline_stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sellers_stage ON public.sellers(pipeline_stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inspections_schedule ON public.inspections(scheduled_at ASC, status);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(commission_due_status, commission_payment_status);
CREATE INDEX IF NOT EXISTS idx_enquiry_notes_entity ON public.enquiry_notes(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiry_activities_entity ON public.enquiry_activities(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- UPDATED_AT TRIGGERS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'local_auth_accounts',
    'founder_profiles',
    'site_settings',
    'internal_business_settings',
    'locations',
    'sellers',
    'properties',
    'seller_enquiries',
    'seller_mandates',
    'buyer_enquiries',
    'inspections',
    'offers',
    'transactions',
    'commission_invoices'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END
$$;
