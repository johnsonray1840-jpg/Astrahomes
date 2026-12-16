-- ============================================================================
-- ASTRA HOMES — MIGRATION 0002: ROW LEVEL SECURITY & STORAGE POLICIES
-- Strict database-layer isolation between public visitors and authorised founders/staff
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_authorised_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = TRUE
      AND role IN ('founder', 'admin', 'advisor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_founder_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = TRUE
      AND role IN ('founder', 'admin')
  );
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_authorised_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_founder_or_admin() TO anon, authenticated;

-- Public read-only grants on strictly public tables (RLS still filters rows!)
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT SELECT ON public.founder_profiles TO anon, authenticated;
GRANT SELECT ON public.locations TO anon, authenticated;
GRANT SELECT ON public.property_amenities TO anon, authenticated;
GRANT SELECT ON public.properties TO anon, authenticated;
GRANT SELECT ON public.property_media TO anon, authenticated;
GRANT SELECT ON public.property_amenity_assignments TO anon, authenticated;

-- Authenticated operational table grants (strictly gated by RLS policies below)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.founder_profiles,
  public.site_settings,
  public.internal_business_settings,
  public.locations,
  public.property_amenities,
  public.sellers,
  public.properties,
  public.property_private_records,
  public.property_media,
  public.property_amenity_assignments,
  public.seller_enquiries,
  public.seller_mandates,
  public.seller_documents,
  public.buyer_enquiries,
  public.enquiry_notes,
  public.enquiry_activities,
  public.inspections,
  public.offers,
  public.transactions,
  public.transaction_deposits,
  public.commission_invoices,
  public.commission_payments,
  public.notifications
TO authenticated;

-- Audit logs are append/read only for authorised staff (immutable history)
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- Enable & Force RLS across EVERY single table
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
    'property_amenities',
    'sellers',
    'properties',
    'property_private_records',
    'property_media',
    'property_amenity_assignments',
    'seller_enquiries',
    'seller_mandates',
    'seller_documents',
    'buyer_enquiries',
    'enquiry_notes',
    'enquiry_activities',
    'inspections',
    'offers',
    'transactions',
    'transaction_deposits',
    'commission_invoices',
    'commission_payments',
    'notifications',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END
$$;

-- ============================================================================
-- PUBLIC-READABLE TABLES (Strictly approved/published data only)
-- ============================================================================

DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read ON public.site_settings
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS site_settings_admin_write ON public.site_settings;
CREATE POLICY site_settings_admin_write ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_founder_or_admin())
  WITH CHECK (public.is_founder_or_admin());

DROP POLICY IF EXISTS founder_profiles_public_read ON public.founder_profiles;
CREATE POLICY founder_profiles_public_read ON public.founder_profiles
  FOR SELECT TO anon, authenticated
  USING (is_visible = TRUE OR public.is_authorised_staff());

DROP POLICY IF EXISTS founder_profiles_admin_write ON public.founder_profiles;
CREATE POLICY founder_profiles_admin_write ON public.founder_profiles
  FOR ALL TO authenticated
  USING (public.is_founder_or_admin())
  WITH CHECK (public.is_founder_or_admin());

DROP POLICY IF EXISTS locations_public_read ON public.locations;
CREATE POLICY locations_public_read ON public.locations
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE OR public.is_authorised_staff());

DROP POLICY IF EXISTS locations_admin_write ON public.locations;
CREATE POLICY locations_admin_write ON public.locations
  FOR ALL TO authenticated
  USING (public.is_founder_or_admin())
  WITH CHECK (public.is_founder_or_admin());

DROP POLICY IF EXISTS amenities_public_read ON public.property_amenities;
CREATE POLICY amenities_public_read ON public.property_amenities
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS amenities_staff_write ON public.property_amenities;
CREATE POLICY amenities_staff_write ON public.property_amenities
  FOR ALL TO authenticated
  USING (public.is_authorised_staff())
  WITH CHECK (public.is_authorised_staff());

-- PROPERTIES: Public visitors can ONLY read published properties!
DROP POLICY IF EXISTS properties_public_published_only ON public.properties;
CREATE POLICY properties_public_published_only ON public.properties
  FOR SELECT TO anon
  USING (status = 'published' AND archived_at IS NULL);

DROP POLICY IF EXISTS properties_staff_all ON public.properties;
CREATE POLICY properties_staff_all ON public.properties
  FOR ALL TO authenticated
  USING (public.is_authorised_staff())
  WITH CHECK (public.is_authorised_staff());

-- PROPERTY MEDIA: Public visitors can ONLY read media belonging to published properties!
DROP POLICY IF EXISTS property_media_public_published_only ON public.property_media;
CREATE POLICY property_media_public_published_only ON public.property_media
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_media.property_id
        AND p.status = 'published'
        AND p.archived_at IS NULL
    )
  );

DROP POLICY IF EXISTS property_media_staff_all ON public.property_media;
CREATE POLICY property_media_staff_all ON public.property_media
  FOR ALL TO authenticated
  USING (public.is_authorised_staff())
  WITH CHECK (public.is_authorised_staff());

-- PROPERTY AMENITY ASSIGNMENTS: Public read only for published properties
DROP POLICY IF EXISTS property_amenity_assignments_public_read ON public.property_amenity_assignments;
CREATE POLICY property_amenity_assignments_public_read ON public.property_amenity_assignments
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_amenity_assignments.property_id
        AND p.status = 'published'
        AND p.archived_at IS NULL
    )
  );

DROP POLICY IF EXISTS property_amenity_assignments_staff_all ON public.property_amenity_assignments;
CREATE POLICY property_amenity_assignments_staff_all ON public.property_amenity_assignments
  FOR ALL TO authenticated
  USING (public.is_authorised_staff())
  WITH CHECK (public.is_authorised_staff());

-- ============================================================================
-- STRICTLY PRIVATE OPERATIONAL TABLES (ZERO anon access)
-- ============================================================================

DROP POLICY IF EXISTS profiles_staff_read ON public.profiles;
CREATE POLICY profiles_staff_read ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_authorised_staff());

DROP POLICY IF EXISTS profiles_founder_manage ON public.profiles;
CREATE POLICY profiles_founder_manage ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_founder_or_admin())
  WITH CHECK (public.is_founder_or_admin());

DROP POLICY IF EXISTS internal_settings_staff_read ON public.internal_business_settings;
CREATE POLICY internal_settings_staff_read ON public.internal_business_settings
  FOR SELECT TO authenticated
  USING (public.is_authorised_staff());

DROP POLICY IF EXISTS internal_settings_founder_write ON public.internal_business_settings;
CREATE POLICY internal_settings_founder_write ON public.internal_business_settings
  FOR ALL TO authenticated
  USING (public.is_founder_or_admin())
  WITH CHECK (public.is_founder_or_admin());

-- Operational CRM, Mandate, Inspection & Transaction tables
DO $$
DECLARE
  priv_tbl TEXT;
BEGIN
  FOREACH priv_tbl IN ARRAY ARRAY[
    'property_private_records',
    'sellers',
    'seller_enquiries',
    'seller_mandates',
    'seller_documents',
    'buyer_enquiries',
    'enquiry_notes',
    'enquiry_activities',
    'inspections',
    'offers',
    'transactions',
    'transaction_deposits',
    'commission_invoices',
    'commission_payments',
    'notifications'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_staff_only ON public.%I;', priv_tbl, priv_tbl);
    EXECUTE format(
      'CREATE POLICY %I_staff_only ON public.%I FOR ALL TO authenticated USING (public.is_authorised_staff()) WITH CHECK (public.is_authorised_staff());',
      priv_tbl,
      priv_tbl
    );
  END LOOP;
END
$$;

-- AUDIT LOGS: Read + Insert only for authorised staff (no UPDATE/DELETE policies exist)
DROP POLICY IF EXISTS audit_logs_staff_read ON public.audit_logs;
CREATE POLICY audit_logs_staff_read ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_authorised_staff());

DROP POLICY IF EXISTS audit_logs_staff_insert ON public.audit_logs;
CREATE POLICY audit_logs_staff_insert ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_authorised_staff());

-- ============================================================================
-- SUPABASE STORAGE BUCKET DEFINITIONS (Executed automatically when `storage` schema exists)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES
      (
        'property-media',
        'property-media',
        TRUE,
        52428800, -- 50 MB max for property video tours / high-res imagery
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
      ),
      (
        'private-documents',
        'private-documents',
        FALSE,
        20971520, -- 20 MB max for private PDF/image seller & transaction documents
        ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
      )
    ON CONFLICT (id) DO NOTHING;

    -- Explicit storage.objects RLS policies:
    -- 1. property-media: public read, authenticated staff upload/delete
    DROP POLICY IF EXISTS property_media_objects_public_read ON storage.objects;
    CREATE POLICY property_media_objects_public_read ON storage.objects
      FOR SELECT TO anon, authenticated
      USING (bucket_id = 'property-media');

    DROP POLICY IF EXISTS property_media_objects_staff_write ON storage.objects;
    CREATE POLICY property_media_objects_staff_write ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'property-media' AND public.is_authorised_staff())
      WITH CHECK (bucket_id = 'property-media' AND public.is_authorised_staff());

    -- 2. private-documents: ZERO anon/public access; authenticated staff only (served via short-lived signed URLs)
    DROP POLICY IF EXISTS private_documents_objects_staff_only ON storage.objects;
    CREATE POLICY private_documents_objects_staff_only ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'private-documents' AND public.is_authorised_staff())
      WITH CHECK (bucket_id = 'private-documents' AND public.is_authorised_staff());
  END IF;
END
$$;
