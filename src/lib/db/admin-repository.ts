import { calculateCommissionAndDepositState } from '@/lib/domain/commission';
import { generateReferenceCode, slugify } from '@/lib/domain/format';
import { evaluatePublicationGate } from '@/lib/domain/publication';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { withAuthenticatedRls, type SqlClient } from '@/lib/db/postgres';
import {
  mapAmenityRow,
  mapAuditLogRow,
  mapBuyerEnquiryRow,
  mapCrmActivityRow,
  mapCrmNoteRow,
  mapDepositRow,
  mapFounderRow,
  mapInspectionRow,
  mapInternalSettingsRow,
  mapInvoiceRow,
  mapLocationRow,
  mapNotificationRow,
  mapPaymentRow,
  mapPropertyMediaRow,
  mapPropertyRow,
  mapSellerDocumentRow,
  mapSellerEnquiryRow,
  mapSellerMandateRow,
  mapSellerRow,
  mapSiteSettingsRow,
  mapTransactionRow,
  toNum,
  toNullableDateString,
} from '@/lib/db/mappers';
import type { AdminPropertyInput } from '@/lib/validation/schemas';
import type {
  AttendanceStatus,
  AuditLogRecord,
  BuyerEnquiryRecord,
  BuyerPipelineStage,
  CommissionInvoiceRecord,
  CommissionPaymentRecord,
  CrmActivityRecord,
  CrmNoteRecord,
  DashboardOverviewMetrics,
  DepositEvidenceType,
  FounderProfile,
  InspectionRecord,
  InspectionStatus,
  InternalBusinessSettings,
  LocationRecord,
  MandateStatus,
  NotificationRecord,
  Profile,
  PropertyAmenity,
  PropertyMedia,
  PropertyRecord,
  SellerDocumentRecord,
  SellerDocumentType,
  SellerEnquiryRecord,
  SellerMandateRecord,
  SellerPipelineStage,
  SellerRecord,
  SiteSettings,
  TransactionCompletionStatus,
  TransactionRecord,
} from '@/types/domain';

async function recordAuditLocal(
  db: SqlClient,
  actor: Profile,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  await db.query(
    `INSERT INTO public.audit_logs (actor_id, actor_email, actor_role, action, entity_type, entity_id, summary, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
    [actor.id, actor.email, actor.role, action, entityType, entityId, summary, JSON.stringify(metadata)]
  );
}

// ============================================================================
// 1. DASHBOARD OVERVIEW & STAFF DIRECTORY
// ============================================================================

export async function listStaffProfiles(actor: Profile): Promise<Profile[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('is_active', true)
      .order('full_name', { ascending: true });
    return (data ?? []) as Profile[];
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query<Profile>(
      `SELECT id, email, full_name, title, role, is_active, mfa_enabled,
              created_at::text, updated_at::text
       FROM public.profiles
       WHERE is_active = TRUE
       ORDER BY full_name ASC`
    );
    return res.rows;
  });
}

export async function getAdminDashboardOverview(actor: Profile): Promise<{
  metrics: DashboardOverviewMetrics;
  recentProperties: PropertyRecord[];
  recentBuyerEnquiries: BuyerEnquiryRecord[];
  recentSellerEnquiries: SellerEnquiryRecord[];
  upcomingInspectionsList: InspectionRecord[];
  recentNotifications: NotificationRecord[];
  recentAuditLogs: AuditLogRecord[];
}> {
  const [properties, buyers, sellers, mandates, inspections, transactions, notifications, audits] =
    await Promise.all([
      listAdminProperties(actor),
      listBuyerEnquiries(actor),
      listSellerEnquiries(actor),
      listSellerMandates(actor),
      listInspections(actor),
      listTransactions(actor),
      listAdminNotifications(actor, 8),
      listAuditLogs(actor, 10),
    ]);

  const activeProps = properties.filter((p) => !p.archived_at);
  const nowMs = Date.now();
  const upcoming = inspections.filter(
    (i) =>
      ['requested', 'scheduled', 'confirmed', 'rescheduled'].includes(i.status) &&
      new Date(i.scheduled_at).getTime() >= nowMs - 24 * 60 * 60 * 1000
  );

  let outstandingCommissionsNgn = 0;
  let collectedCommissionsNgn = 0;
  for (const txn of transactions) {
    collectedCommissionsNgn += txn.commission_paid_ngn;
    if (txn.commission_due_status === 'due') {
      outstandingCommissionsNgn += txn.outstanding_commission_ngn;
    }
  }

  const metrics: DashboardOverviewMetrics = {
    totalProperties: activeProps.length,
    publishedProperties: activeProps.filter((p) => p.status === 'published').length,
    draftProperties: activeProps.filter((p) => p.status === 'draft').length,
    underReviewProperties: activeProps.filter((p) =>
      ['due_diligence', 'approved'].includes(p.status)
    ).length,
    underOfferProperties: activeProps.filter((p) => p.status === 'under_offer').length,
    soldProperties: activeProps.filter((p) => p.status === 'sold').length,
    newBuyerEnquiries: buyers.filter((b) => b.pipeline_stage === 'new_enquiry').length,
    totalBuyerEnquiries: buyers.length,
    newSellerEnquiries: sellers.filter((s) => s.pipeline_stage === 'new_seller_lead').length,
    totalSellerEnquiries: sellers.length,
    upcomingInspections: upcoming.length,
    activeSellerMandates: mandates.filter((m) => ['signed', 'active'].includes(m.mandate_status))
      .length,
    transactionsInProgress: transactions.filter((t) =>
      ['in_progress', 'deposit_stage', 'closing'].includes(t.completion_status)
    ).length,
    outstandingCommissionsNgn,
    collectedCommissionsNgn,
  };

  return {
    metrics,
    recentProperties: activeProps.slice(0, 5),
    recentBuyerEnquiries: buyers.slice(0, 5),
    recentSellerEnquiries: sellers.slice(0, 5),
    upcomingInspectionsList: upcoming.slice(0, 5),
    recentNotifications: notifications,
    recentAuditLogs: audits,
  };
}

// ============================================================================
// 2. PROPERTY & MEDIA MANAGEMENT + 7-POINT PUBLICATION GATE
// ============================================================================

export async function listAdminLocationsAndAmenities(actor: Profile): Promise<{
  locations: LocationRecord[];
  amenities: PropertyAmenity[];
  sellers: SellerRecord[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [locRes, amRes, selRes] = await Promise.all([
      supabase.from('locations').select('*').order('display_order', { ascending: true }),
      supabase.from('property_amenities').select('*').order('name', { ascending: true }),
      supabase.from('sellers').select('*').order('created_at', { ascending: false }),
    ]);
    return {
      locations: (locRes.data ?? []).map((r) => mapLocationRow(r as Record<string, unknown>)),
      amenities: (amRes.data ?? []).map((r) => mapAmenityRow(r as Record<string, unknown>)),
      sellers: (selRes.data ?? []).map((r) => mapSellerRow(r as Record<string, unknown>)),
    };
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const [locRes, amRes, selRes] = await Promise.all([
      db.query(`SELECT * FROM public.locations ORDER BY display_order ASC`),
      db.query(`SELECT * FROM public.property_amenities ORDER BY name ASC`),
      db.query(`SELECT * FROM public.sellers ORDER BY created_at DESC`),
    ]);
    return {
      locations: locRes.rows.map(mapLocationRow),
      amenities: amRes.rows.map(mapAmenityRow),
      sellers: selRes.rows.map(mapSellerRow),
    };
  });
}

export async function listAdminProperties(actor: Profile): Promise<PropertyRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('properties')
      .select(
        `*, locations(name, slug, tier_label), sellers(full_name), property_private_records(*), property_media(*), property_amenity_assignments(property_amenities(*))`
      )
      .is('archived_at', null)
      .order('updated_at', { ascending: false });

    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const loc = (r.locations ?? {}) as Record<string, unknown>;
      const sel = (r.sellers ?? {}) as Record<string, unknown>;
      const priv = (Array.isArray(r.property_private_records)
        ? r.property_private_records[0]
        : r.property_private_records) as Record<string, unknown> | undefined;
      const media = Array.isArray(r.property_media)
        ? (r.property_media as Record<string, unknown>[])
            .map(mapPropertyMediaRow)
            .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
        : [];
      const amenities = Array.isArray(r.property_amenity_assignments)
        ? (r.property_amenity_assignments as Array<Record<string, unknown>>)
            .map((j) => j.property_amenities as Record<string, unknown> | null)
            .filter((x): x is Record<string, unknown> => Boolean(x))
            .map(mapAmenityRow)
        : [];
      return mapPropertyRow(
        {
          ...r,
          location_name: loc.name,
          location_slug: loc.slug,
          location_tier_label: loc.tier_label,
          seller_name: sel.full_name,
        },
        media,
        amenities,
        priv
          ? {
              confidential_exact_address: String(priv.confidential_exact_address ?? ''),
              owner_address_disclosure_authorised: Boolean(
                priv.owner_address_disclosure_authorised
              ),
              company_address_disclosure_approved: Boolean(
                priv.company_address_disclosure_approved
              ),
              due_diligence_notes: String(priv.due_diligence_notes ?? ''),
              title_verification_evidence: String(priv.title_verification_evidence ?? ''),
            }
          : undefined
      );
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT p.*,
              l.name AS location_name,
              l.slug AS location_slug,
              l.tier_label AS location_tier_label,
              s.full_name AS seller_name,
              pr.confidential_exact_address,
              pr.owner_address_disclosure_authorised,
              pr.company_address_disclosure_approved,
              pr.due_diligence_notes,
              pr.title_verification_evidence
       FROM public.properties p
       JOIN public.locations l ON l.id = p.location_id
       LEFT JOIN public.sellers s ON s.id = p.seller_id
       LEFT JOIN public.property_private_records pr ON pr.property_id = p.id
       WHERE p.archived_at IS NULL
       ORDER BY p.updated_at DESC`
    );

    if (res.rows.length === 0) return [];
    const ids = res.rows.map((r) => String(r.id));

    const [mediaRes, amRes] = await Promise.all([
      db.query(
        `SELECT * FROM public.property_media
         WHERE property_id = ANY($1::uuid[])
         ORDER BY is_cover DESC, sort_order ASC, created_at ASC`,
        [ids]
      ),
      db.query(
        `SELECT paa.property_id, pa.*
         FROM public.property_amenity_assignments paa
         JOIN public.property_amenities pa ON pa.id = paa.amenity_id
         WHERE paa.property_id = ANY($1::uuid[])
         ORDER BY pa.name ASC`,
        [ids]
      ),
    ]);

    const mediaByProp = new Map<string, PropertyMedia[]>();
    for (const m of mediaRes.rows) {
      const mapped = mapPropertyMediaRow(m);
      const arr = mediaByProp.get(mapped.property_id) ?? [];
      arr.push(mapped);
      mediaByProp.set(mapped.property_id, arr);
    }

    const amByProp = new Map<string, PropertyAmenity[]>();
    for (const a of amRes.rows) {
      const pid = String(a.property_id);
      const arr = amByProp.get(pid) ?? [];
      arr.push(mapAmenityRow(a));
      amByProp.set(pid, arr);
    }

    return res.rows.map((r) =>
      mapPropertyRow(
        r,
        mediaByProp.get(String(r.id)) ?? [],
        amByProp.get(String(r.id)) ?? [],
        {
          confidential_exact_address: String(r.confidential_exact_address ?? ''),
          owner_address_disclosure_authorised: Boolean(r.owner_address_disclosure_authorised),
          company_address_disclosure_approved: Boolean(r.company_address_disclosure_approved),
          due_diligence_notes: String(r.due_diligence_notes ?? ''),
          title_verification_evidence: String(r.title_verification_evidence ?? ''),
        }
      )
    );
  });
}

export async function getAdminPropertyById(
  actor: Profile,
  propertyId: string
): Promise<PropertyRecord | null> {
  const all = await listAdminProperties(actor);
  return all.find((p) => p.id === propertyId) ?? null;
}

export async function upsertAdminProperty(
  actor: Profile,
  input: AdminPropertyInput,
  propertyId?: string
): Promise<PropertyRecord> {
  // Server-side address disclosure safeguard (Section 9C):
  // Exact address is ONLY published when BOTH owner and company explicitly authorise disclosure.
  const canPublishExactAddress =
    input.owner_address_disclosure_authorised &&
    input.company_address_disclosure_approved &&
    Boolean(input.confidential_exact_address.trim());
  const publishedAddress = canPublishExactAddress ? input.confidential_exact_address.trim() : null;

  // Title verification safeguard (Section 11):
  // Do not label a property title as verified unless actual due diligence evidence is documented.
  if (input.title_verified && !input.title_verification_evidence.trim()) {
    throw new Error(
      'Cannot mark property title as verified without documenting title verification evidence.'
    );
  }

  let existingMediaCount = 0;
  if (propertyId) {
    const existing = await getAdminPropertyById(actor, propertyId);
    existingMediaCount = existing?.media.length ?? 0;
  }

  if (input.status === 'published') {
    const gate = evaluatePublicationGate({
      written_authority_confirmed: input.written_authority_confirmed,
      seller_identity_confirmed: input.seller_identity_confirmed,
      property_info_reviewed: input.property_info_reviewed,
      documentation_checked: input.documentation_checked,
      genuine_media_confirmed: input.genuine_media_confirmed,
      asking_price_approved: input.asking_price_approved,
      admin_approved: input.admin_approved,
      askingPriceNgn: input.asking_price_ngn,
      mediaCount: existingMediaCount,
    });

    if (!gate.canPublish) {
      throw new Error(`Publication blocked: ${gate.missingRequirements.join(' ')}`);
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const referenceCode = propertyId ? undefined : generateReferenceCode('AH-PRP');
    const baseSlug = slugify(input.title);
    const slug = propertyId
      ? undefined
      : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    const payload: Record<string, unknown> = {
      title: input.title,
      category: input.category,
      subcategory: input.subcategory,
      location_id: input.location_id,
      seller_id: input.seller_id || null,
      asking_price_ngn: input.asking_price_ngn,
      status: input.status,
      availability_note: input.availability_note || 'Available for Private Viewing',
      summary: input.summary,
      description: input.description,
      architectural_style: input.architectural_style,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      toilets: input.toilets,
      parking_spaces: input.parking_spaces,
      land_area_sqm: input.land_area_sqm,
      building_area_sqm: input.building_area_sqm,
      display_location_label: input.display_location_label,
      published_address: publishedAddress,
      publish_exact_address_authorised: canPublishExactAddress,
      video_tour_url: input.video_tour_url || null,
      specifications: input.specifications,
      is_featured: input.is_featured,
      title_document_type: input.title_document_type,
      title_verified: input.title_verified,
      written_authority_confirmed: input.written_authority_confirmed,
      seller_identity_confirmed: input.seller_identity_confirmed,
      property_info_reviewed: input.property_info_reviewed,
      documentation_checked: input.documentation_checked,
      genuine_media_confirmed: input.genuine_media_confirmed,
      asking_price_approved: input.asking_price_approved,
      admin_approved: input.admin_approved,
    };

    if (input.admin_approved) {
      payload.approved_by = actor.id;
      payload.approved_at = new Date().toISOString();
    }
    if (input.status === 'published') {
      payload.published_at = new Date().toISOString();
    }

    let savedId = propertyId;
    if (propertyId) {
      const { error } = await supabase.from('properties').update(payload).eq('id', propertyId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await supabase
        .from('properties')
        .insert({
          ...payload,
          reference_code: referenceCode,
          slug,
          created_by: actor.id,
        })
        .select('id')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create property.');
      savedId = String((data as Record<string, unknown>).id);
    }

    await supabase.from('property_private_records').upsert({
      property_id: savedId,
      confidential_exact_address: input.confidential_exact_address,
      owner_address_disclosure_authorised: input.owner_address_disclosure_authorised,
      company_address_disclosure_approved: input.company_address_disclosure_approved,
      due_diligence_notes: input.due_diligence_notes,
      title_verification_evidence: input.title_verification_evidence,
      updated_by: actor.id,
    });

    await supabase.from('property_amenity_assignments').delete().eq('property_id', savedId!);
    if (input.amenity_ids.length > 0) {
      await supabase.from('property_amenity_assignments').insert(
        input.amenity_ids.map((aid) => ({
          property_id: savedId,
          amenity_id: aid,
        }))
      );
    }

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: propertyId ? 'property.updated' : 'property.created',
      entity_type: 'property',
      entity_id: savedId,
      summary: `${propertyId ? 'Updated' : 'Created'} property "${input.title}" (status: ${input.status}).`,
    });

    const refreshed = await getAdminPropertyById(actor, savedId!);
    if (!refreshed) throw new Error('Unable to reload property.');
    return refreshed;
  }

  const savedId = await withAuthenticatedRls(actor.id, async (db) => {
    let targetId = propertyId;

    if (targetId) {
      await db.query(
        `UPDATE public.properties SET
          title = $1, category = $2, subcategory = $3, location_id = $4, seller_id = $5,
          asking_price_ngn = $6, status = $7, availability_note = $8, summary = $9,
          description = $10, architectural_style = $11, bedrooms = $12, bathrooms = $13,
          toilets = $14, parking_spaces = $15, land_area_sqm = $16, building_area_sqm = $17,
          display_location_label = $18, published_address = $19, publish_exact_address_authorised = $20,
          video_tour_url = $21, specifications = $22::jsonb, is_featured = $23,
          title_document_type = $24, title_verified = $25,
          written_authority_confirmed = $26, seller_identity_confirmed = $27,
          property_info_reviewed = $28, documentation_checked = $29,
          genuine_media_confirmed = $30, asking_price_approved = $31, admin_approved = $32,
          approved_by = CASE WHEN $32 = TRUE THEN $33::uuid ELSE approved_by END,
          approved_at = CASE WHEN $32 = TRUE THEN COALESCE(approved_at, NOW()) ELSE approved_at END,
          published_at = CASE WHEN $7 = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END
         WHERE id = $34`,
        [
          input.title,
          input.category,
          input.subcategory,
          input.location_id,
          input.seller_id || null,
          input.asking_price_ngn,
          input.status,
          input.availability_note || 'Available for Private Viewing',
          input.summary,
          input.description,
          input.architectural_style,
          input.bedrooms,
          input.bathrooms,
          input.toilets,
          input.parking_spaces,
          input.land_area_sqm,
          input.building_area_sqm,
          input.display_location_label,
          publishedAddress,
          canPublishExactAddress,
          input.video_tour_url || null,
          JSON.stringify(input.specifications),
          input.is_featured,
          input.title_document_type,
          input.title_verified,
          input.written_authority_confirmed,
          input.seller_identity_confirmed,
          input.property_info_reviewed,
          input.documentation_checked,
          input.genuine_media_confirmed,
          input.asking_price_approved,
          input.admin_approved,
          actor.id,
          targetId,
        ]
      );
    } else {
      const referenceCode = generateReferenceCode('AH-PRP');
      const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
      const insertRes = await db.query<{ id: string }>(
        `INSERT INTO public.properties (
          reference_code, slug, title, category, subcategory, location_id, seller_id,
          asking_price_ngn, status, availability_note, summary, description, architectural_style,
          bedrooms, bathrooms, toilets, parking_spaces, land_area_sqm, building_area_sqm,
          display_location_label, published_address, publish_exact_address_authorised,
          video_tour_url, specifications, is_featured, title_document_type, title_verified,
          written_authority_confirmed, seller_identity_confirmed, property_info_reviewed,
          documentation_checked, genuine_media_confirmed, asking_price_approved, admin_approved,
          approved_by, approved_at, published_at, created_by
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18, $19,
          $20, $21, $22,
          $23, $24::jsonb, $25, $26, $27,
          $28, $29, $30,
          $31, $32, $33, $34,
          CASE WHEN $34 = TRUE THEN $35::uuid ELSE NULL END,
          CASE WHEN $34 = TRUE THEN NOW() ELSE NULL END,
          CASE WHEN $9 = 'published' THEN NOW() ELSE NULL END,
          $35::uuid
        ) RETURNING id`,
        [
          referenceCode,
          slug,
          input.title,
          input.category,
          input.subcategory,
          input.location_id,
          input.seller_id || null,
          input.asking_price_ngn,
          input.status,
          input.availability_note || 'Available for Private Viewing',
          input.summary,
          input.description,
          input.architectural_style,
          input.bedrooms,
          input.bathrooms,
          input.toilets,
          input.parking_spaces,
          input.land_area_sqm,
          input.building_area_sqm,
          input.display_location_label,
          publishedAddress,
          canPublishExactAddress,
          input.video_tour_url || null,
          JSON.stringify(input.specifications),
          input.is_featured,
          input.title_document_type,
          input.title_verified,
          input.written_authority_confirmed,
          input.seller_identity_confirmed,
          input.property_info_reviewed,
          input.documentation_checked,
          input.genuine_media_confirmed,
          input.asking_price_approved,
          input.admin_approved,
          actor.id,
        ]
      );
      targetId = insertRes.rows[0]!.id;
    }

    await db.query(
      `INSERT INTO public.property_private_records (
        property_id, confidential_exact_address, owner_address_disclosure_authorised,
        company_address_disclosure_approved, due_diligence_notes, title_verification_evidence, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (property_id) DO UPDATE SET
        confidential_exact_address = EXCLUDED.confidential_exact_address,
        owner_address_disclosure_authorised = EXCLUDED.owner_address_disclosure_authorised,
        company_address_disclosure_approved = EXCLUDED.company_address_disclosure_approved,
        due_diligence_notes = EXCLUDED.due_diligence_notes,
        title_verification_evidence = EXCLUDED.title_verification_evidence,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()`,
      [
        targetId,
        input.confidential_exact_address,
        input.owner_address_disclosure_authorised,
        input.company_address_disclosure_approved,
        input.due_diligence_notes,
        input.title_verification_evidence,
        actor.id,
      ]
    );

    await db.query(`DELETE FROM public.property_amenity_assignments WHERE property_id = $1`, [
      targetId,
    ]);
    for (const amenityId of input.amenity_ids) {
      await db.query(
        `INSERT INTO public.property_amenity_assignments (property_id, amenity_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [targetId, amenityId]
      );
    }

    await recordAuditLocal(
      db,
      actor,
      propertyId ? 'property.updated' : 'property.created',
      'property',
      targetId!,
      `${propertyId ? 'Updated' : 'Created'} property "${input.title}" (status: ${input.status}).`,
      { status: input.status, asking_price_ngn: input.asking_price_ngn }
    );

    return targetId!;
  });

  const refreshed = await getAdminPropertyById(actor, savedId);
  if (!refreshed) throw new Error('Unable to reload saved property.');
  return refreshed;
}

export async function archivePropertyRecord(actor: Profile, propertyId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('properties')
      .update({ status: 'withdrawn', archived_at: new Date().toISOString() })
      .eq('id', propertyId);
    if (error) throw new Error(error.message);
    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'property.archived',
      entity_type: 'property',
      entity_id: propertyId,
      summary: `Archived & withdrew property ${propertyId}.`,
    });
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `UPDATE public.properties
       SET status = CASE WHEN status = 'published' THEN 'withdrawn' ELSE status END,
           archived_at = NOW()
       WHERE id = $1`,
      [propertyId]
    );
    await recordAuditLocal(
      db,
      actor,
      'property.archived',
      'property',
      propertyId,
      `Archived property record ${propertyId}.`
    );
  });
}

export async function addPropertyMediaRecord(
  actor: Profile,
  params: {
    propertyId: string;
    mediaType: 'image' | 'video';
    storagePath: string;
    publicUrl: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    caption: string;
    altText: string;
    setAsCover?: boolean;
  }
): Promise<PropertyMedia> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { count } = await supabase
      .from('property_media')
      .select('*', { count: 'exact', head: true })
      .eq('property_id', params.propertyId);

    const makeCover = Boolean(params.setAsCover || (count ?? 0) === 0);
    if (makeCover) {
      await supabase
        .from('property_media')
        .update({ is_cover: false })
        .eq('property_id', params.propertyId);
    }

    const { data, error } = await supabase
      .from('property_media')
      .insert({
        property_id: params.propertyId,
        media_type: params.mediaType,
        storage_bucket: 'property-media',
        storage_path: params.storagePath,
        public_url: params.publicUrl,
        file_name: params.fileName,
        mime_type: params.mimeType,
        file_size_bytes: params.fileSizeBytes,
        caption: params.caption,
        alt_text: params.altText || params.caption || params.fileName,
        is_cover: makeCover,
        sort_order: count ?? 0,
        uploaded_by: actor.id,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message ?? 'Failed to save media record.');
    return mapPropertyMediaRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const countRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public.property_media WHERE property_id = $1`,
      [params.propertyId]
    );
    const existingCount = Number(countRes.rows[0]?.count ?? '0');
    const makeCover = Boolean(params.setAsCover || existingCount === 0);

    if (makeCover) {
      await db.query(`UPDATE public.property_media SET is_cover = FALSE WHERE property_id = $1`, [
        params.propertyId,
      ]);
    }

    const res = await db.query(
      `INSERT INTO public.property_media (
        property_id, media_type, storage_bucket, storage_path, public_url,
        file_name, mime_type, file_size_bytes, caption, alt_text,
        is_cover, sort_order, uploaded_by
      ) VALUES ($1, $2, 'property-media', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        params.propertyId,
        params.mediaType,
        params.storagePath,
        params.publicUrl,
        params.fileName,
        params.mimeType,
        params.fileSizeBytes,
        params.caption,
        params.altText || params.caption || params.fileName,
        makeCover,
        existingCount,
        actor.id,
      ]
    );

    await recordAuditLocal(
      db,
      actor,
      'property_media.uploaded',
      'property',
      params.propertyId,
      `Uploaded ${params.mediaType} "${params.fileName}" to property ${params.propertyId}.`
    );

    return mapPropertyMediaRow(res.rows[0]!);
  });
}

export async function updatePropertyMediaGallery(
  actor: Profile,
  params: {
    propertyId: string;
    coverMediaId?: string;
    orderedMediaIds?: string[];
    captionUpdates?: Array<{ mediaId: string; caption: string; altText: string }>;
  }
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (params.coverMediaId) {
      await supabase
        .from('property_media')
        .update({ is_cover: false })
        .eq('property_id', params.propertyId);
      await supabase
        .from('property_media')
        .update({ is_cover: true })
        .eq('id', params.coverMediaId)
        .eq('property_id', params.propertyId);
    }
    if (params.orderedMediaIds) {
      for (let i = 0; i < params.orderedMediaIds.length; i++) {
        await supabase
          .from('property_media')
          .update({ sort_order: i })
          .eq('id', params.orderedMediaIds[i]!)
          .eq('property_id', params.propertyId);
      }
    }
    if (params.captionUpdates) {
      for (const item of params.captionUpdates) {
        await supabase
          .from('property_media')
          .update({ caption: item.caption, alt_text: item.altText })
          .eq('id', item.mediaId)
          .eq('property_id', params.propertyId);
      }
    }
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    if (params.coverMediaId) {
      await db.query(`UPDATE public.property_media SET is_cover = FALSE WHERE property_id = $1`, [
        params.propertyId,
      ]);
      await db.query(
        `UPDATE public.property_media SET is_cover = TRUE WHERE id = $1 AND property_id = $2`,
        [params.coverMediaId, params.propertyId]
      );
    }
    if (params.orderedMediaIds) {
      for (let i = 0; i < params.orderedMediaIds.length; i++) {
        await db.query(
          `UPDATE public.property_media SET sort_order = $1 WHERE id = $2 AND property_id = $3`,
          [i, params.orderedMediaIds[i], params.propertyId]
        );
      }
    }
    if (params.captionUpdates) {
      for (const item of params.captionUpdates) {
        await db.query(
          `UPDATE public.property_media SET caption = $1, alt_text = $2 WHERE id = $3 AND property_id = $4`,
          [item.caption, item.altText, item.mediaId, params.propertyId]
        );
      }
    }
    await recordAuditLocal(
      db,
      actor,
      'property_media.updated',
      'property',
      params.propertyId,
      `Updated gallery cover/order for property ${params.propertyId}.`
    );
  });
}

export async function deletePropertyMediaRecord(
  actor: Profile,
  mediaId: string
): Promise<{ storagePath: string } | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from('property_media')
      .select('*')
      .eq('id', mediaId)
      .maybeSingle();
    if (!existing) return null;
    const row = existing as Record<string, unknown>;
    const propertyId = String(row.property_id);

    const { count } = await supabase
      .from('property_media')
      .select('*', { count: 'exact', head: true })
      .eq('property_id', propertyId);

    const { data: prop } = await supabase
      .from('properties')
      .select('status')
      .eq('id', propertyId)
      .maybeSingle();
    if (
      (prop as Record<string, unknown> | null)?.status === 'published' &&
      (count ?? 0) <= 1
    ) {
      throw new Error(
        'A published property must retain at least one genuine photograph. Unpublish the property first before removing its last image.'
      );
    }

    await supabase.from('property_media').delete().eq('id', mediaId);
    return { storagePath: String(row.storage_path) };
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT pm.*, p.status AS property_status
       FROM public.property_media pm
       JOIN public.properties p ON p.id = pm.property_id
       WHERE pm.id = $1`,
      [mediaId]
    );
    const row = res.rows[0];
    if (!row) return null;

    const countRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public.property_media WHERE property_id = $1`,
      [row.property_id]
    );
    if (row.property_status === 'published' && Number(countRes.rows[0]?.count ?? '0') <= 1) {
      throw new Error(
        'A published property must retain at least one genuine photograph. Unpublish the property first before removing its last image.'
      );
    }

    await db.query(`DELETE FROM public.property_media WHERE id = $1`, [mediaId]);
    await recordAuditLocal(
      db,
      actor,
      'property_media.deleted',
      'property',
      String(row.property_id),
      `Removed media "${String(row.file_name)}".`
    );

    return { storagePath: String(row.storage_path) };
  });
}

// ============================================================================
// 3. BUYER CRM, SELLER CRM, MANDATES & CONFIDENTIAL DOCUMENTS
// ============================================================================

export async function listBuyerEnquiries(actor: Profile): Promise<BuyerEnquiryRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('buyer_enquiries')
      .select('*, profiles(full_name), properties(title)')
      .order('created_at', { ascending: false });
    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const prof = (r.profiles ?? {}) as Record<string, unknown>;
      const prop = (r.properties ?? {}) as Record<string, unknown>;
      return mapBuyerEnquiryRow({
        ...r,
        assigned_to_name: prof.full_name,
        source_property_title: prop.title,
      });
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT b.*,
              pr.full_name AS assigned_to_name,
              p.title AS source_property_title
       FROM public.buyer_enquiries b
       LEFT JOIN public.profiles pr ON pr.id = b.assigned_to
       LEFT JOIN public.properties p ON p.id = b.source_property_id
       ORDER BY b.created_at DESC`
    );
    return res.rows.map(mapBuyerEnquiryRow);
  });
}

export async function updateBuyerEnquiryPipeline(
  actor: Profile,
  params: {
    enquiryId: string;
    pipelineStage: BuyerPipelineStage;
    assignedTo: string | null;
  }
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('buyer_enquiries')
      .update({
        pipeline_stage: params.pipelineStage,
        assigned_to: params.assignedTo || null,
      })
      .eq('id', params.enquiryId);
    if (error) throw new Error(error.message);
    await Promise.all([
      supabase.from('enquiry_activities').insert({
        entity_type: 'buyer_enquiry',
        entity_id: params.enquiryId,
        actor_id: actor.id,
        actor_name: actor.full_name,
        activity_type: 'stage_change',
        summary: `Updated pipeline stage to "${params.pipelineStage}".`,
      }),
      supabase.from('audit_logs').insert({
        actor_id: actor.id,
        actor_email: actor.email,
        actor_role: actor.role,
        action: 'buyer_enquiry.updated',
        entity_type: 'buyer_enquiry',
        entity_id: params.enquiryId,
        summary: `Updated buyer enquiry stage to ${params.pipelineStage}.`,
      }),
    ]);
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `UPDATE public.buyer_enquiries
       SET pipeline_stage = $1, assigned_to = $2
       WHERE id = $3`,
      [params.pipelineStage, params.assignedTo || null, params.enquiryId]
    );
    await db.query(
      `INSERT INTO public.enquiry_activities (entity_type, entity_id, actor_id, actor_name, activity_type, summary)
       VALUES ('buyer_enquiry', $1, $2, $3, 'stage_change', $4)`,
      [
        params.enquiryId,
        actor.id,
        actor.full_name,
        `Updated buyer pipeline stage to ${params.pipelineStage}.`,
      ]
    );
    await recordAuditLocal(
      db,
      actor,
      'buyer_enquiry.updated',
      'buyer_enquiry',
      params.enquiryId,
      `Updated buyer enquiry stage to ${params.pipelineStage}.`
    );
  });
}

export async function listSellerEnquiries(actor: Profile): Promise<SellerEnquiryRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('seller_enquiries')
      .select('*, profiles(full_name), properties(title), seller_documents(*)')
      .order('created_at', { ascending: false });
    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const prof = (r.profiles ?? {}) as Record<string, unknown>;
      const prop = (r.properties ?? {}) as Record<string, unknown>;
      const docs = Array.isArray(r.seller_documents)
        ? (r.seller_documents as Record<string, unknown>[]).map(mapSellerDocumentRow)
        : [];
      return mapSellerEnquiryRow(
        {
          ...r,
          assigned_to_name: prof.full_name,
          related_property_title: prop.title,
        },
        docs
      );
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const [enqRes, docRes] = await Promise.all([
      db.query(
        `SELECT se.*,
                pr.full_name AS assigned_to_name,
                p.title AS related_property_title
         FROM public.seller_enquiries se
         LEFT JOIN public.profiles pr ON pr.id = se.assigned_to
         LEFT JOIN public.properties p ON p.id = se.related_property_id
         ORDER BY se.created_at DESC`
      ),
      db.query(`SELECT * FROM public.seller_documents ORDER BY created_at DESC`),
    ]);

    const docsByEnquiry = new Map<string, SellerDocumentRecord[]>();
    for (const d of docRes.rows) {
      const mapped = mapSellerDocumentRow(d);
      if (mapped.seller_enquiry_id) {
        const list = docsByEnquiry.get(mapped.seller_enquiry_id) ?? [];
        list.push(mapped);
        docsByEnquiry.set(mapped.seller_enquiry_id, list);
      }
    }

    return enqRes.rows.map((r) =>
      mapSellerEnquiryRow(r, docsByEnquiry.get(String(r.id)) ?? [])
    );
  });
}

export async function updateSellerEnquiryPipeline(
  actor: Profile,
  params: {
    sellerEnquiryId: string;
    pipelineStage: SellerPipelineStage;
    assignedTo: string | null;
    relatedPropertyId?: string | null;
  }
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: row } = await supabase
      .from('seller_enquiries')
      .select('seller_id')
      .eq('id', params.sellerEnquiryId)
      .maybeSingle();

    await supabase
      .from('seller_enquiries')
      .update({
        pipeline_stage: params.pipelineStage,
        assigned_to: params.assignedTo || null,
        related_property_id: params.relatedPropertyId ?? null,
      })
      .eq('id', params.sellerEnquiryId);

    const sellerId = (row as Record<string, unknown> | null)?.seller_id;
    if (sellerId) {
      await supabase
        .from('sellers')
        .update({
          pipeline_stage: params.pipelineStage,
          assigned_to: params.assignedTo || null,
        })
        .eq('id', String(sellerId));
    }

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'seller_enquiry.updated',
      entity_type: 'seller_enquiry',
      entity_id: params.sellerEnquiryId,
      summary: `Updated seller pipeline stage to ${params.pipelineStage}.`,
    });
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    const updated = await db.query<{ seller_id: string | null }>(
      `UPDATE public.seller_enquiries
       SET pipeline_stage = $1,
           assigned_to = $2,
           related_property_id = COALESCE($3, related_property_id)
       WHERE id = $4
       RETURNING seller_id`,
      [
        params.pipelineStage,
        params.assignedTo || null,
        params.relatedPropertyId ?? null,
        params.sellerEnquiryId,
      ]
    );
    const sellerId = updated.rows[0]?.seller_id;
    if (sellerId) {
      await db.query(
        `UPDATE public.sellers SET pipeline_stage = $1, assigned_to = $2 WHERE id = $3`,
        [params.pipelineStage, params.assignedTo || null, sellerId]
      );
    }

    await db.query(
      `INSERT INTO public.enquiry_activities (entity_type, entity_id, actor_id, actor_name, activity_type, summary)
       VALUES ('seller_enquiry', $1, $2, $3, 'stage_change', $4)`,
      [
        params.sellerEnquiryId,
        actor.id,
        actor.full_name,
        `Updated seller submission stage to ${params.pipelineStage}.`,
      ]
    );

    await recordAuditLocal(
      db,
      actor,
      'seller_enquiry.updated',
      'seller_enquiry',
      params.sellerEnquiryId,
      `Updated seller submission stage to ${params.pipelineStage}.`
    );
  });
}

export async function listSellerMandates(actor: Profile): Promise<SellerMandateRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('seller_mandates')
      .select('*, sellers(full_name), properties(title)')
      .order('created_at', { ascending: false });
    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const sel = (r.sellers ?? {}) as Record<string, unknown>;
      const prop = (r.properties ?? {}) as Record<string, unknown>;
      return mapSellerMandateRow({
        ...r,
        seller_name: sel.full_name,
        property_title: prop.title,
      });
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT sm.*,
              s.full_name AS seller_name,
              p.title AS property_title
       FROM public.seller_mandates sm
       JOIN public.sellers s ON s.id = sm.seller_id
       LEFT JOIN public.properties p ON p.id = sm.property_id
       ORDER BY sm.created_at DESC`
    );
    return res.rows.map(mapSellerMandateRow);
  });
}

export async function upsertSellerMandate(
  actor: Profile,
  params: {
    mandateId?: string;
    sellerId: string;
    propertyId?: string | null;
    mandateStatus: MandateStatus;
    agreedCommissionPercentage: number;
    depositTriggerPercentage: number;
    mandateStartDate?: string | null;
    mandateExpiryDate?: string | null;
    legalReviewCompleted: boolean;
    signedDate?: string | null;
    notes: string;
  }
): Promise<SellerMandateRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const payload = {
      seller_id: params.sellerId,
      property_id: params.propertyId || null,
      mandate_status: params.mandateStatus,
      agreed_commission_percentage: params.agreedCommissionPercentage,
      deposit_trigger_percentage: params.depositTriggerPercentage,
      mandate_start_date: params.mandateStartDate || null,
      mandate_expiry_date: params.mandateExpiryDate || null,
      requires_legal_review: true,
      legal_review_completed: params.legalReviewCompleted,
      signed_date: params.signedDate || null,
      recorded_by: actor.id,
      notes: params.notes,
    };

    let data: unknown;
    if (params.mandateId) {
      const res = await supabase
        .from('seller_mandates')
        .update(payload)
        .eq('id', params.mandateId)
        .select('*')
        .single();
      if (res.error) throw new Error(res.error.message);
      data = res.data;
    } else {
      const res = await supabase
        .from('seller_mandates')
        .insert({ ...payload, reference_code: generateReferenceCode('AH-MND') })
        .select('*')
        .single();
      if (res.error) throw new Error(res.error.message);
      data = res.data;
    }

    return mapSellerMandateRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    let row: Record<string, unknown>;
    if (params.mandateId) {
      const res = await db.query(
        `UPDATE public.seller_mandates SET
          seller_id = $1, property_id = $2, mandate_status = $3,
          agreed_commission_percentage = $4, deposit_trigger_percentage = $5,
          mandate_start_date = $6, mandate_expiry_date = $7,
          legal_review_completed = $8, signed_date = $9, notes = $10
         WHERE id = $11
         RETURNING *`,
        [
          params.sellerId,
          params.propertyId || null,
          params.mandateStatus,
          params.agreedCommissionPercentage,
          params.depositTriggerPercentage,
          params.mandateStartDate || null,
          params.mandateExpiryDate || null,
          params.legalReviewCompleted,
          params.signedDate || null,
          params.notes,
          params.mandateId,
        ]
      );
      row = res.rows[0]!;
    } else {
      const ref = generateReferenceCode('AH-MND');
      const res = await db.query(
        `INSERT INTO public.seller_mandates (
          reference_code, seller_id, property_id, mandate_status,
          agreed_commission_percentage, deposit_trigger_percentage,
          mandate_start_date, mandate_expiry_date, requires_legal_review,
          legal_review_completed, signed_date, recorded_by, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, $9, $10, $11, $12)
        RETURNING *`,
        [
          ref,
          params.sellerId,
          params.propertyId || null,
          params.mandateStatus,
          params.agreedCommissionPercentage,
          params.depositTriggerPercentage,
          params.mandateStartDate || null,
          params.mandateExpiryDate || null,
          params.legalReviewCompleted,
          params.signedDate || null,
          actor.id,
          params.notes,
        ]
      );
      row = res.rows[0]!;
    }

    await recordAuditLocal(
      db,
      actor,
      params.mandateId ? 'seller_mandate.updated' : 'seller_mandate.created',
      'seller_mandate',
      String(row.id),
      `Recorded seller mandate ${String(row.reference_code)} (${params.mandateStatus}).`
    );

    return mapSellerMandateRow(row);
  });
}

export async function updateSellerIdentityVerification(
  actor: Profile,
  params: { sellerId: string; verified: boolean; verificationNotes: string }
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase
      .from('sellers')
      .update({
        identity_verified: params.verified,
        identity_verified_by: params.verified ? actor.id : null,
        identity_verified_at: params.verified ? new Date().toISOString() : null,
        verification_notes: params.verificationNotes,
      })
      .eq('id', params.sellerId);
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `UPDATE public.sellers
       SET identity_verified = $1,
           identity_verified_by = CASE WHEN $1 = TRUE THEN $2::uuid ELSE NULL END,
           identity_verified_at = CASE WHEN $1 = TRUE THEN NOW() ELSE NULL END,
           verification_notes = $3
       WHERE id = $4`,
      [params.verified, actor.id, params.verificationNotes, params.sellerId]
    );
    await recordAuditLocal(
      db,
      actor,
      'seller.identity_verification',
      'seller',
      params.sellerId,
      `Seller identity verification set to ${params.verified}.`
    );
  });
}

export async function getPrivateDocumentById(
  actor: Profile,
  documentId: string
): Promise<SellerDocumentRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('seller_documents')
      .select('*')
      .eq('id', documentId)
      .maybeSingle();
    return data ? mapSellerDocumentRow(data as Record<string, unknown>) : null;
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(`SELECT * FROM public.seller_documents WHERE id = $1`, [
      documentId,
    ]);
    return res.rows[0] ? mapSellerDocumentRow(res.rows[0]) : null;
  });
}

export async function attachAdminPrivateDocument(
  actor: Profile,
  params: {
    sellerId?: string | null;
    sellerEnquiryId?: string | null;
    sellerMandateId?: string | null;
    propertyId?: string | null;
    documentType: SellerDocumentType;
    fileName: string;
    storagePath: string;
    mimeType: string;
    fileSizeBytes: number;
  }
): Promise<SellerDocumentRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('seller_documents')
      .insert({
        seller_id: params.sellerId || null,
        seller_enquiry_id: params.sellerEnquiryId || null,
        seller_mandate_id: params.sellerMandateId || null,
        property_id: params.propertyId || null,
        document_type: params.documentType,
        file_name: params.fileName,
        storage_bucket: 'private-documents',
        storage_path: params.storagePath,
        mime_type: params.mimeType,
        file_size_bytes: params.fileSizeBytes,
        uploaded_by: actor.id,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to record document.');
    return mapSellerDocumentRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `INSERT INTO public.seller_documents (
        seller_id, seller_enquiry_id, seller_mandate_id, property_id,
        document_type, file_name, storage_bucket, storage_path,
        mime_type, file_size_bytes, uploaded_by
      ) VALUES ($1, $2, $3, $4, $5, $6, 'private-documents', $7, $8, $9, $10)
      RETURNING *`,
      [
        params.sellerId || null,
        params.sellerEnquiryId || null,
        params.sellerMandateId || null,
        params.propertyId || null,
        params.documentType,
        params.fileName,
        params.storagePath,
        params.mimeType,
        params.fileSizeBytes,
        actor.id,
      ]
    );
    const doc = mapSellerDocumentRow(res.rows[0]!);
    await recordAuditLocal(
      db,
      actor,
      'private_document.uploaded',
      'seller_document',
      doc.id,
      `Uploaded confidential document "${params.fileName}" (${params.documentType}).`
    );
    return doc;
  });
}

// CRM Notes & Follow-Up Activities
export async function addEntityCrmNote(
  actor: Profile,
  params: {
    entityType: 'buyer_enquiry' | 'seller_enquiry' | 'seller' | 'property' | 'inspection' | 'transaction';
    entityId: string;
    note: string;
  }
): Promise<CrmNoteRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('enquiry_notes')
      .insert({
        entity_type: params.entityType,
        entity_id: params.entityId,
        author_id: actor.id,
        author_name: actor.full_name,
        note: params.note,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to save note.');
    return mapCrmNoteRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `INSERT INTO public.enquiry_notes (entity_type, entity_id, author_id, author_name, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [params.entityType, params.entityId, actor.id, actor.full_name, params.note]
    );
    return mapCrmNoteRow(res.rows[0]!);
  });
}

export async function addEntityFollowUpActivity(
  actor: Profile,
  params: {
    entityType: 'buyer_enquiry' | 'seller_enquiry' | 'seller' | 'property' | 'inspection' | 'transaction';
    entityId: string;
    activityType: string;
    summary: string;
    dueAt?: string | null;
  }
): Promise<CrmActivityRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('enquiry_activities')
      .insert({
        entity_type: params.entityType,
        entity_id: params.entityId,
        actor_id: actor.id,
        actor_name: actor.full_name,
        activity_type: params.activityType,
        summary: params.summary,
        due_at: params.dueAt || null,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to record activity.');
    return mapCrmActivityRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `INSERT INTO public.enquiry_activities (entity_type, entity_id, actor_id, actor_name, activity_type, summary, due_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        params.entityType,
        params.entityId,
        actor.id,
        actor.full_name,
        params.activityType,
        params.summary,
        params.dueAt || null,
      ]
    );
    return mapCrmActivityRow(res.rows[0]!);
  });
}

export async function getEntityCrmHistory(
  actor: Profile,
  entityType: string,
  entityId: string
): Promise<{ notes: CrmNoteRecord[]; activities: CrmActivityRecord[] }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [notesRes, actRes] = await Promise.all([
      supabase
        .from('enquiry_notes')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('created_at', { ascending: false }),
      supabase
        .from('enquiry_activities')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('created_at', { ascending: false }),
    ]);
    return {
      notes: (notesRes.data ?? []).map((r) => mapCrmNoteRow(r as Record<string, unknown>)),
      activities: (actRes.data ?? []).map((r) => mapCrmActivityRow(r as Record<string, unknown>)),
    };
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const [notesRes, actRes] = await Promise.all([
      db.query(
        `SELECT * FROM public.enquiry_notes WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC`,
        [entityType, entityId]
      ),
      db.query(
        `SELECT * FROM public.enquiry_activities WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC`,
        [entityType, entityId]
      ),
    ]);
    return {
      notes: notesRes.rows.map(mapCrmNoteRow),
      activities: actRes.rows.map(mapCrmActivityRow),
    };
  });
}

// ============================================================================
// 4. INSPECTION MANAGEMENT
// ============================================================================

export async function listInspections(actor: Profile): Promise<InspectionRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('inspections')
      .select('*, properties(title, reference_code), buyer_enquiries(reference_code), profiles(full_name)')
      .order('scheduled_at', { ascending: true });
    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const prop = (r.properties ?? {}) as Record<string, unknown>;
      const buyer = (r.buyer_enquiries ?? {}) as Record<string, unknown>;
      const prof = (r.profiles ?? {}) as Record<string, unknown>;
      return mapInspectionRow({
        ...r,
        property_title: prop.title,
        property_reference: prop.reference_code,
        buyer_reference: buyer.reference_code,
        assigned_to_name: prof.full_name,
      });
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT i.*,
              p.title AS property_title,
              p.reference_code AS property_reference,
              b.reference_code AS buyer_reference,
              pr.full_name AS assigned_to_name
       FROM public.inspections i
       JOIN public.properties p ON p.id = i.property_id
       LEFT JOIN public.buyer_enquiries b ON b.id = i.buyer_enquiry_id
       LEFT JOIN public.profiles pr ON pr.id = i.assigned_to
       ORDER BY i.scheduled_at ASC`
    );
    return res.rows.map(mapInspectionRow);
  });
}

export async function upsertInspection(
  actor: Profile,
  params: {
    inspectionId?: string;
    propertyId: string;
    buyerEnquiryId?: string | null;
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    scheduledAt: string;
    assignedTo?: string | null;
    status: InspectionStatus;
    attendanceStatus: AttendanceStatus;
    inspectionNotes: string;
    nextSteps: string;
  }
): Promise<InspectionRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const payload = {
      property_id: params.propertyId,
      buyer_enquiry_id: params.buyerEnquiryId || null,
      client_name: params.clientName,
      client_email: params.clientEmail,
      client_phone: params.clientPhone,
      scheduled_at: params.scheduledAt,
      assigned_to: params.assignedTo || null,
      status: params.status,
      attendance_status: params.attendanceStatus,
      inspection_notes: params.inspectionNotes,
      next_steps: params.nextSteps,
    };

    let data: unknown;
    if (params.inspectionId) {
      const res = await supabase
        .from('inspections')
        .update(payload)
        .eq('id', params.inspectionId)
        .select('*')
        .single();
      if (res.error) throw new Error(res.error.message);
      data = res.data;
    } else {
      const res = await supabase
        .from('inspections')
        .insert({ ...payload, reference_code: generateReferenceCode('AH-INS') })
        .select('*')
        .single();
      if (res.error) throw new Error(res.error.message);
      data = res.data;
    }
    return mapInspectionRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    let row: Record<string, unknown>;
    if (params.inspectionId) {
      const res = await db.query(
        `UPDATE public.inspections SET
          property_id = $1, buyer_enquiry_id = $2, client_name = $3,
          client_email = $4, client_phone = $5, scheduled_at = $6,
          assigned_to = $7, status = $8, attendance_status = $9,
          inspection_notes = $10, next_steps = $11
         WHERE id = $12
         RETURNING *`,
        [
          params.propertyId,
          params.buyerEnquiryId || null,
          params.clientName,
          params.clientEmail,
          params.clientPhone,
          params.scheduledAt,
          params.assignedTo || null,
          params.status,
          params.attendanceStatus,
          params.inspectionNotes,
          params.nextSteps,
          params.inspectionId,
        ]
      );
      row = res.rows[0]!;
    } else {
      const ref = generateReferenceCode('AH-INS');
      const res = await db.query(
        `INSERT INTO public.inspections (
          reference_code, property_id, buyer_enquiry_id, client_name,
          client_email, client_phone, scheduled_at, assigned_to,
          status, attendance_status, inspection_notes, next_steps
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          ref,
          params.propertyId,
          params.buyerEnquiryId || null,
          params.clientName,
          params.clientEmail,
          params.clientPhone,
          params.scheduledAt,
          params.assignedTo || null,
          params.status,
          params.attendanceStatus,
          params.inspectionNotes,
          params.nextSteps,
        ]
      );
      row = res.rows[0]!;
    }

    await recordAuditLocal(
      db,
      actor,
      params.inspectionId ? 'inspection.updated' : 'inspection.scheduled',
      'inspection',
      String(row.id),
      `${params.inspectionId ? 'Updated' : 'Scheduled'} inspection ${String(row.reference_code)} (${params.status}).`
    );

    return mapInspectionRow(row);
  });
}

// ============================================================================
// 5. SALES, TRANSACTIONS & 30% DEPOSIT / 10% COMMISSION ENGINE
// ============================================================================

export async function listTransactions(actor: Profile): Promise<TransactionRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('transactions')
      .select(
        `*, properties(title, reference_code), transaction_deposits(*), commission_invoices(*), commission_payments(*)`
      )
      .order('created_at', { ascending: false });

    return (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const prop = (r.properties ?? {}) as Record<string, unknown>;
      const deposits = Array.isArray(r.transaction_deposits)
        ? (r.transaction_deposits as Record<string, unknown>[]).map(mapDepositRow)
        : [];
      const invoices = Array.isArray(r.commission_invoices)
        ? (r.commission_invoices as Record<string, unknown>[]).map(mapInvoiceRow)
        : [];
      const payments = Array.isArray(r.commission_payments)
        ? (r.commission_payments as Record<string, unknown>[]).map(mapPaymentRow)
        : [];
      return mapTransactionRow(
        {
          ...r,
          property_title: prop.title,
          property_reference: prop.reference_code,
        },
        deposits,
        invoices,
        payments
      );
    });
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const [txnRes, depRes, invRes, payRes] = await Promise.all([
      db.query(
        `SELECT t.*,
                p.title AS property_title,
                p.reference_code AS property_reference,
                pr.full_name AS commission_due_confirmed_by_name
         FROM public.transactions t
         JOIN public.properties p ON p.id = t.property_id
         LEFT JOIN public.profiles pr ON pr.id = t.commission_due_confirmed_by
         ORDER BY t.created_at DESC`
      ),
      db.query(
        `SELECT d.*, pr.full_name AS verified_by_name
         FROM public.transaction_deposits d
         LEFT JOIN public.profiles pr ON pr.id = d.verified_by
         ORDER BY d.received_by_seller_date ASC, d.created_at ASC`
      ),
      db.query(`SELECT * FROM public.commission_invoices ORDER BY created_at DESC`),
      db.query(`SELECT * FROM public.commission_payments ORDER BY payment_date DESC, created_at DESC`),
    ]);

    const depsByTxn = new Map<string, ReturnType<typeof mapDepositRow>[]>();
    for (const d of depRes.rows) {
      const mapped = mapDepositRow(d);
      const list = depsByTxn.get(mapped.transaction_id) ?? [];
      list.push(mapped);
      depsByTxn.set(mapped.transaction_id, list);
    }

    const invByTxn = new Map<string, CommissionInvoiceRecord[]>();
    for (const inv of invRes.rows) {
      const mapped = mapInvoiceRow(inv);
      const list = invByTxn.get(mapped.transaction_id) ?? [];
      list.push(mapped);
      invByTxn.set(mapped.transaction_id, list);
    }

    const payByTxn = new Map<string, CommissionPaymentRecord[]>();
    for (const pay of payRes.rows) {
      const mapped = mapPaymentRow(pay);
      const list = payByTxn.get(mapped.transaction_id) ?? [];
      list.push(mapped);
      payByTxn.set(mapped.transaction_id, list);
    }

    return txnRes.rows.map((r) =>
      mapTransactionRow(
        r,
        depsByTxn.get(String(r.id)) ?? [],
        invByTxn.get(String(r.id)) ?? [],
        payByTxn.get(String(r.id)) ?? []
      )
    );
  });
}

async function recalculateAndSyncTransactionLocal(
  db: SqlClient,
  transactionId: string
): Promise<void> {
  const txnRes = await db.query(`SELECT * FROM public.transactions WHERE id = $1`, [transactionId]);
  const txn = txnRes.rows[0];
  if (!txn) return;

  const [depRes, invRes, payRes] = await Promise.all([
    db.query(`SELECT * FROM public.transaction_deposits WHERE transaction_id = $1`, [
      transactionId,
    ]),
    db.query(
      `SELECT * FROM public.commission_invoices WHERE transaction_id = $1 AND status <> 'void'`,
      [transactionId]
    ),
    db.query(`SELECT * FROM public.commission_payments WHERE transaction_id = $1`, [
      transactionId,
    ]),
  ]);

  const totalPayments = payRes.rows.reduce((sum, r) => sum + toNum(r.amount_paid_ngn, 0), 0);
  const alreadyConfirmedDue = Boolean(
    txn.commission_due_confirmed_by && txn.commission_due_confirmed_at
  );

  const calc = calculateCommissionAndDepositState({
    agreedPriceNgn: toNum(txn.agreed_price_ngn),
    commissionPercentage: toNum(txn.commission_percentage, 10),
    depositThresholdPercentage: toNum(txn.deposit_threshold_percentage, 30),
    verifiedDeposits: depRes.rows.map((d) => ({
      amountNgn: toNum(d.amount_ngn, 0),
      receivedBySellerDate: toNullableDateString(d.received_by_seller_date) ?? '',
      adminVerified: Boolean(d.admin_verified),
    })),
    adminConfirmedCommissionDue: alreadyConfirmedDue,
    commissionPaymentsNgn: totalPayments,
    hasIssuedInvoice: invRes.rows.length > 0,
  });

  await db.query(
    `UPDATE public.transactions SET
      calculated_commission_ngn = $1,
      deposit_threshold_ngn = $2,
      verified_deposit_received_ngn = $3,
      latest_deposit_received_date = $4,
      deposit_threshold_met = $5,
      threshold_reached_date = $6,
      commission_due_status = $7,
      commission_due_confirmed_by = CASE WHEN $5 = FALSE THEN NULL ELSE commission_due_confirmed_by END,
      commission_due_confirmed_at = CASE WHEN $5 = FALSE THEN NULL ELSE commission_due_confirmed_at END,
      commission_payment_status = $8,
      commission_paid_ngn = $9
     WHERE id = $10`,
    [
      calc.calculatedCommissionNgn,
      calc.depositThresholdNgn,
      calc.verifiedDepositReceivedNgn,
      calc.latestVerifiedDepositDate,
      calc.depositThresholdMet,
      calc.thresholdReachedDate,
      calc.commissionDueStatus,
      calc.commissionPaymentStatus,
      calc.commissionPaidNgn,
      transactionId,
    ]
  );
}

export async function createTransactionRecord(
  actor: Profile,
  params: {
    propertyId: string;
    sellerId?: string | null;
    buyerEnquiryId?: string | null;
    sellerName: string;
    buyerName: string;
    agreedPriceNgn: number;
    offerDate?: string | null;
    agreementDate?: string | null;
    commissionPercentage: number;
    depositThresholdPercentage: number;
    notes: string;
  }
): Promise<TransactionRecord> {
  const initialCalc = calculateCommissionAndDepositState({
    agreedPriceNgn: params.agreedPriceNgn,
    commissionPercentage: params.commissionPercentage,
    depositThresholdPercentage: params.depositThresholdPercentage,
    verifiedDeposits: [],
    adminConfirmedCommissionDue: false,
  });

  const referenceCode = generateReferenceCode('AH-TXN');

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        reference_code: referenceCode,
        property_id: params.propertyId,
        seller_id: params.sellerId || null,
        buyer_enquiry_id: params.buyerEnquiryId || null,
        seller_name: params.sellerName,
        buyer_name: params.buyerName,
        agreed_price_ngn: params.agreedPriceNgn,
        offer_date: params.offerDate || null,
        agreement_date: params.agreementDate || null,
        commission_percentage: params.commissionPercentage,
        calculated_commission_ngn: initialCalc.calculatedCommissionNgn,
        deposit_threshold_percentage: params.depositThresholdPercentage,
        deposit_threshold_ngn: initialCalc.depositThresholdNgn,
        commission_due_status: 'not_due',
        commission_payment_status: 'unpaid',
        completion_status: 'in_progress',
        notes: params.notes,
        created_by: actor.id,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to create transaction.');
    return mapTransactionRow(data as Record<string, unknown>);
  }

  const createdId = await withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query<{ id: string }>(
      `INSERT INTO public.transactions (
        reference_code, property_id, seller_id, buyer_enquiry_id,
        seller_name, buyer_name, agreed_price_ngn, offer_date, agreement_date,
        commission_percentage, calculated_commission_ngn,
        deposit_threshold_percentage, deposit_threshold_ngn,
        commission_due_status, commission_payment_status, completion_status,
        notes, created_by
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        $10, $11,
        $12, $13,
        'not_due', 'unpaid', 'in_progress',
        $14, $15
      ) RETURNING id`,
      [
        referenceCode,
        params.propertyId,
        params.sellerId || null,
        params.buyerEnquiryId || null,
        params.sellerName,
        params.buyerName,
        params.agreedPriceNgn,
        params.offerDate || null,
        params.agreementDate || null,
        params.commissionPercentage,
        initialCalc.calculatedCommissionNgn,
        params.depositThresholdPercentage,
        initialCalc.depositThresholdNgn,
        params.notes,
        actor.id,
      ]
    );

    await db.query(
      `UPDATE public.properties
       SET status = CASE WHEN status = 'published' THEN 'under_offer' ELSE status END
       WHERE id = $1`,
      [params.propertyId]
    );

    const txnId = res.rows[0]!.id;
    await recordAuditLocal(
      db,
      actor,
      'transaction.created',
      'transaction',
      txnId,
      `Created transaction ${referenceCode} for agreed sale price ₦${params.agreedPriceNgn.toLocaleString()} (30% deposit threshold: ₦${initialCalc.depositThresholdNgn.toLocaleString()}, 10% commission: ₦${initialCalc.calculatedCommissionNgn.toLocaleString()}).`
    );
    return txnId;
  });

  const all = await listTransactions(actor);
  return all.find((t) => t.id === createdId)!;
}

export async function recordTransactionDeposit(
  actor: Profile,
  params: {
    transactionId: string;
    amountNgn: number;
    receivedBySellerDate: string;
    evidenceType: DepositEvidenceType;
    evidenceReference: string;
    evidenceDocumentId?: string | null;
    adminVerified: boolean;
    notes: string;
  }
): Promise<TransactionRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('transaction_deposits').insert({
      transaction_id: params.transactionId,
      amount_ngn: params.amountNgn,
      received_by_seller_date: params.receivedBySellerDate,
      evidence_type: params.evidenceType,
      evidence_reference: params.evidenceReference,
      evidence_document_id: params.evidenceDocumentId || null,
      admin_verified: params.adminVerified,
      verified_by: params.adminVerified ? actor.id : null,
      verified_at: params.adminVerified ? new Date().toISOString() : null,
      notes: params.notes,
    });
    if (error) throw new Error(error.message);

    // Recompute totals in Supabase mode
    const allBefore = await listTransactions(actor);
    const current = allBefore.find((t) => t.id === params.transactionId);
    if (current) {
      const calc = calculateCommissionAndDepositState({
        agreedPriceNgn: current.agreed_price_ngn,
        commissionPercentage: current.commission_percentage,
        depositThresholdPercentage: current.deposit_threshold_percentage,
        verifiedDeposits: current.deposits.map((d) => ({
          amountNgn: d.amount_ngn,
          receivedBySellerDate: d.received_by_seller_date,
          adminVerified: d.admin_verified,
        })),
        adminConfirmedCommissionDue: Boolean(current.commission_due_confirmed_by),
        commissionPaymentsNgn: current.commission_paid_ngn,
        hasIssuedInvoice: current.invoices.length > 0,
      });
      await supabase
        .from('transactions')
        .update({
          verified_deposit_received_ngn: calc.verifiedDepositReceivedNgn,
          latest_deposit_received_date: calc.latestVerifiedDepositDate,
          deposit_threshold_met: calc.depositThresholdMet,
          threshold_reached_date: calc.thresholdReachedDate,
          commission_due_status: calc.commissionDueStatus,
        })
        .eq('id', params.transactionId);
    }
    const allAfter = await listTransactions(actor);
    return allAfter.find((t) => t.id === params.transactionId)!;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `INSERT INTO public.transaction_deposits (
        transaction_id, amount_ngn, received_by_seller_date, evidence_type,
        evidence_reference, evidence_document_id, admin_verified,
        verified_by, verified_at, notes
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        CASE WHEN $7 = TRUE THEN $8::uuid ELSE NULL END,
        CASE WHEN $7 = TRUE THEN NOW() ELSE NULL END,
        $9
      )`,
      [
        params.transactionId,
        params.amountNgn,
        params.receivedBySellerDate,
        params.evidenceType,
        params.evidenceReference,
        params.evidenceDocumentId || null,
        params.adminVerified,
        actor.id,
        params.notes,
      ]
    );

    await recalculateAndSyncTransactionLocal(db, params.transactionId);

    await recordAuditLocal(
      db,
      actor,
      'transaction.deposit_recorded',
      'transaction',
      params.transactionId,
      `Recorded seller deposit receipt of ₦${params.amountNgn.toLocaleString()} (verified: ${params.adminVerified}, evidence: ${params.evidenceReference}).`
    );
  });

  const all = await listTransactions(actor);
  return all.find((t) => t.id === params.transactionId)!;
}

/**
 * Explicit administrative confirmation required to transition a transaction whose
 * >=30% verified deposit threshold has been met into `commission_due_status = 'due'`.
 * Never marks commission as paid!
 */
export async function confirmTransactionCommissionDue(
  actor: Profile,
  transactionId: string
): Promise<TransactionRecord> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator can confirm commission due status.');
  }

  const allBefore = await listTransactions(actor);
  const current = allBefore.find((t) => t.id === transactionId);
  if (!current) {
    throw new Error('Transaction not found.');
  }
  if (!current.deposit_threshold_met) {
    throw new Error(
      `Cannot mark commission as due: verified seller deposit (₦${current.verified_deposit_received_ngn.toLocaleString()}) has not reached the 30% deposit threshold (₦${current.deposit_threshold_ngn.toLocaleString()}).`
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('transactions')
      .update({
        commission_due_status: 'due',
        commission_due_confirmed_by: actor.id,
        commission_due_confirmed_at: new Date().toISOString(),
      })
      .eq('id', transactionId);
    if (error) throw new Error(error.message);
    const refreshed = await listTransactions(actor);
    return refreshed.find((t) => t.id === transactionId)!;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `UPDATE public.transactions
       SET commission_due_status = 'due',
           commission_due_confirmed_by = $1,
           commission_due_confirmed_at = NOW()
       WHERE id = $2`,
      [actor.id, transactionId]
    );

    await db.query(
      `INSERT INTO public.notifications (
        event_type, title, body, delivery_channel, delivery_status, related_entity_type, related_entity_id
      ) VALUES (
        'commission_payment_due',
        $1,
        $2,
        'in_app',
        'recorded',
        'transaction',
        $3
      )`,
      [
        `Commission Confirmed Due · ${current.reference_code}`,
        `10% seller commission (₦${current.calculated_commission_ngn.toLocaleString()}) confirmed due by ${actor.full_name}.`,
        transactionId,
      ]
    );

    await recordAuditLocal(
      db,
      actor,
      'transaction.commission_confirmed_due',
      'transaction',
      transactionId,
      `${actor.full_name} confirmed ₦${current.calculated_commission_ngn.toLocaleString()} commission due following verified >=30% deposit receipt.`
    );
  });

  const allAfter = await listTransactions(actor);
  return allAfter.find((t) => t.id === transactionId)!;
}

export async function issueCommissionInvoiceRecord(
  actor: Profile,
  params: {
    transactionId: string;
    amountNgn: number;
    dueDate?: string | null;
    notes: string;
  }
): Promise<TransactionRecord> {
  const invoiceNumber = generateReferenceCode('AH-INV');

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('commission_invoices').insert({
      invoice_number: invoiceNumber,
      transaction_id: params.transactionId,
      amount_ngn: params.amountNgn,
      due_date: params.dueDate || null,
      status: 'issued',
      issued_by: actor.id,
      notes: params.notes,
    });
    if (error) throw new Error(error.message);
    await supabase
      .from('transactions')
      .update({
        commission_invoice_reference: invoiceNumber,
        commission_payment_status: 'invoiced',
      })
      .eq('id', params.transactionId)
      .eq('commission_payment_status', 'unpaid');
    const all = await listTransactions(actor);
    return all.find((t) => t.id === params.transactionId)!;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `INSERT INTO public.commission_invoices (
        invoice_number, transaction_id, amount_ngn, due_date, status, issued_by, notes
      ) VALUES ($1, $2, $3, $4, 'issued', $5, $6)`,
      [
        invoiceNumber,
        params.transactionId,
        params.amountNgn,
        params.dueDate || null,
        actor.id,
        params.notes,
      ]
    );
    await db.query(
      `UPDATE public.transactions SET commission_invoice_reference = $1 WHERE id = $2`,
      [invoiceNumber, params.transactionId]
    );
    await recalculateAndSyncTransactionLocal(db, params.transactionId);
    await recordAuditLocal(
      db,
      actor,
      'commission_invoice.issued',
      'transaction',
      params.transactionId,
      `Issued commission invoice ${invoiceNumber} for ₦${params.amountNgn.toLocaleString()}.`
    );
  });

  const all = await listTransactions(actor);
  return all.find((t) => t.id === params.transactionId)!;
}

export async function recordCommissionPaymentEntry(
  actor: Profile,
  params: {
    transactionId: string;
    invoiceId?: string | null;
    amountPaidNgn: number;
    paymentDate: string;
    paymentReference: string;
    operatingExpenseAllocationNgn: number;
    taxProvisionAllocationNgn: number;
    companyReserveAllocationNgn: number;
    notes: string;
  }
): Promise<TransactionRecord> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('commission_payments').insert({
      transaction_id: params.transactionId,
      invoice_id: params.invoiceId || null,
      amount_paid_ngn: params.amountPaidNgn,
      payment_date: params.paymentDate,
      payment_reference: params.paymentReference,
      operating_expense_allocation_ngn: params.operatingExpenseAllocationNgn,
      tax_provision_allocation_ngn: params.taxProvisionAllocationNgn,
      company_reserve_allocation_ngn: params.companyReserveAllocationNgn,
      recorded_by: actor.id,
      notes: params.notes,
    });
    if (error) throw new Error(error.message);

    const all = await listTransactions(actor);
    const current = all.find((t) => t.id === params.transactionId)!;
    const totalPaid = current.payments.reduce((s, p) => s + p.amount_paid_ngn, 0);
    const nextStatus =
      totalPaid >= current.calculated_commission_ngn ? 'paid' : 'partially_paid';
    await supabase
      .from('transactions')
      .update({
        commission_paid_ngn: totalPaid,
        commission_payment_status: nextStatus,
      })
      .eq('id', params.transactionId);
    const refreshed = await listTransactions(actor);
    return refreshed.find((t) => t.id === params.transactionId)!;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `INSERT INTO public.commission_payments (
        transaction_id, invoice_id, amount_paid_ngn, payment_date, payment_reference,
        operating_expense_allocation_ngn, tax_provision_allocation_ngn,
        company_reserve_allocation_ngn, recorded_by, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        params.transactionId,
        params.invoiceId || null,
        params.amountPaidNgn,
        params.paymentDate,
        params.paymentReference,
        params.operatingExpenseAllocationNgn,
        params.taxProvisionAllocationNgn,
        params.companyReserveAllocationNgn,
        actor.id,
        params.notes,
      ]
    );

    await recalculateAndSyncTransactionLocal(db, params.transactionId);
    await recordAuditLocal(
      db,
      actor,
      'commission_payment.recorded',
      'transaction',
      params.transactionId,
      `Recorded commission collection of ₦${params.amountPaidNgn.toLocaleString()} (ref: ${params.paymentReference}).`
    );
  });

  const all = await listTransactions(actor);
  return all.find((t) => t.id === params.transactionId)!;
}

export async function updateTransactionCompletion(
  actor: Profile,
  params: { transactionId: string; completionStatus: TransactionCompletionStatus }
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase
      .from('transactions')
      .update({ completion_status: params.completionStatus })
      .eq('id', params.transactionId);
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query<{ property_id: string }>(
      `UPDATE public.transactions
       SET completion_status = $1
       WHERE id = $2
       RETURNING property_id`,
      [params.completionStatus, params.transactionId]
    );
    const propId = res.rows[0]?.property_id;
    if (propId && params.completionStatus === 'completed') {
      await db.query(`UPDATE public.properties SET status = 'sold' WHERE id = $1`, [propId]);
    }
    await recordAuditLocal(
      db,
      actor,
      'transaction.completion_updated',
      'transaction',
      params.transactionId,
      `Updated transaction completion status to ${params.completionStatus}.`
    );
  });
}

// ============================================================================
// 6. SETTINGS, FOUNDERS CMS, PRIVACY CONTROLS, NOTIFICATIONS & AUDIT LOGS
// ============================================================================

export async function getAdminSettingsBundle(actor: Profile): Promise<{
  siteSettings: SiteSettings;
  internalSettings: InternalBusinessSettings;
  founders: FounderProfile[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [siteRes, intRes, fRes] = await Promise.all([
      supabase.from('site_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('internal_business_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('founder_profiles').select('*').order('display_order', { ascending: true }),
    ]);
    return {
      siteSettings: mapSiteSettingsRow((siteRes.data as Record<string, unknown> | null) ?? {}),
      internalSettings: mapInternalSettingsRow(
        (intRes.data as Record<string, unknown> | null) ?? {}
      ),
      founders: (fRes.data ?? []).map((r) => mapFounderRow(r as Record<string, unknown>)),
    };
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const [siteRes, intRes, fRes] = await Promise.all([
      db.query(`SELECT * FROM public.site_settings WHERE id = 'default'`),
      db.query(`SELECT * FROM public.internal_business_settings WHERE id = 'default'`),
      db.query(`SELECT * FROM public.founder_profiles ORDER BY display_order ASC`),
    ]);
    return {
      siteSettings: mapSiteSettingsRow(siteRes.rows[0] ?? {}),
      internalSettings: mapInternalSettingsRow(intRes.rows[0] ?? {}),
      founders: fRes.rows.map(mapFounderRow),
    };
  });
}

export async function updateSiteSettingsRecord(
  actor: Profile,
  params: Omit<SiteSettings, 'id' | 'updated_at'>
): Promise<SiteSettings> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may modify company & brand settings.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('site_settings')
      .update({
        ...params,
        updated_by: actor.id,
      })
      .eq('id', 'default')
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to update site settings.');
    return mapSiteSettingsRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `UPDATE public.site_settings SET
        brand_name = $1,
        is_provisional_brand = $2,
        legal_company_name = $3,
        legal_status_disclaimer = $4,
        company_structure_note = $5,
        positioning_statement = $6,
        hero_eyebrow = $7,
        hero_headline = $8,
        hero_supporting_text = $9,
        official_phone = $10,
        official_email = $11,
        whatsapp_number = $12,
        office_location_label = $13,
        office_address = $14,
        updated_by = $15
       WHERE id = 'default'
       RETURNING *`,
      [
        params.brand_name,
        params.is_provisional_brand,
        params.legal_company_name || null,
        params.legal_status_disclaimer,
        params.company_structure_note,
        params.positioning_statement,
        params.hero_eyebrow,
        params.hero_headline,
        params.hero_supporting_text,
        params.official_phone || null,
        params.official_email || null,
        params.whatsapp_number || null,
        params.office_location_label,
        params.office_address || null,
        actor.id,
      ]
    );
    await recordAuditLocal(
      db,
      actor,
      'site_settings.updated',
      'site_settings',
      'default',
      'Updated public brand, legal disclaimer, and contact settings.'
    );
    return mapSiteSettingsRow(res.rows[0]!);
  });
}

export async function updateInternalBusinessSettingsRecord(
  actor: Profile,
  params: {
    default_commission_percentage: number;
    deposit_trigger_percentage: number;
    commission_policy_legal_notice: string;
    notification_recipients: string[];
    personal_data_retention_days: number;
  }
): Promise<InternalBusinessSettings> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may modify commercial policy settings.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('internal_business_settings')
      .update({
        ...params,
        updated_by: actor.id,
      })
      .eq('id', 'default')
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to update internal settings.');
    return mapInternalSettingsRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `UPDATE public.internal_business_settings SET
        default_commission_percentage = $1,
        deposit_trigger_percentage = $2,
        commission_policy_legal_notice = $3,
        notification_recipients = $4::jsonb,
        personal_data_retention_days = $5,
        updated_by = $6
       WHERE id = 'default'
       RETURNING *`,
      [
        params.default_commission_percentage,
        params.deposit_trigger_percentage,
        params.commission_policy_legal_notice,
        JSON.stringify(params.notification_recipients),
        params.personal_data_retention_days,
        actor.id,
      ]
    );
    await recordAuditLocal(
      db,
      actor,
      'internal_business_settings.updated',
      'internal_business_settings',
      'default',
      `Updated internal commercial rules (commission: ${params.default_commission_percentage}%, deposit trigger: ${params.deposit_trigger_percentage}%).`
    );
    return mapInternalSettingsRow(res.rows[0]!);
  });
}

export async function updateFounderProfileRecord(
  actor: Profile,
  params: {
    id: string;
    full_name: string;
    legal_name_note: string;
    title: string;
    biography: string;
    responsibilities: string[];
    portrait_url: string | null;
    portrait_initials: string;
  }
): Promise<FounderProfile> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may modify founder profiles.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('founder_profiles')
      .update({
        full_name: params.full_name,
        legal_name_note: params.legal_name_note,
        title: params.title,
        biography: params.biography,
        responsibilities: params.responsibilities,
        portrait_url: params.portrait_url || null,
        portrait_initials: params.portrait_initials,
      })
      .eq('id', params.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Unable to update founder profile.');
    return mapFounderRow(data as Record<string, unknown>);
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `UPDATE public.founder_profiles SET
        full_name = $1,
        legal_name_note = $2,
        title = $3,
        biography = $4,
        responsibilities = $5::jsonb,
        portrait_url = $6,
        portrait_initials = $7
       WHERE id = $8
       RETURNING *`,
      [
        params.full_name,
        params.legal_name_note,
        params.title,
        params.biography,
        JSON.stringify(params.responsibilities),
        params.portrait_url || null,
        params.portrait_initials,
        params.id,
      ]
    );
    await recordAuditLocal(
      db,
      actor,
      'founder_profile.updated',
      'founder_profile',
      params.id,
      `Updated founder profile for ${params.full_name}.`
    );
    return mapFounderRow(res.rows[0]!);
  });
}

export async function updateBuyerPersonalData(
  actor: Profile,
  params: {
    enquiryId: string;
    fullName: string;
    email: string;
    phone: string;
  }
): Promise<void> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may correct personal data.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('buyer_enquiries')
      .update({
        full_name: params.fullName,
        email: params.email,
        phone: params.phone,
      })
      .eq('id', params.enquiryId);
    if (error) throw new Error(error.message);
    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'privacy.personal_data_corrected',
      entity_type: 'buyer_enquiry',
      entity_id: params.enquiryId,
      summary: `Corrected buyer enquiry contact details for ${params.fullName}.`,
    });
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `UPDATE public.buyer_enquiries
       SET full_name = $1, email = $2, phone = $3
       WHERE id = $4`,
      [params.fullName, params.email, params.phone, params.enquiryId]
    );
    await recordAuditLocal(
      db,
      actor,
      'privacy.personal_data_corrected',
      'buyer_enquiry',
      params.enquiryId,
      `Corrected buyer enquiry contact details for ${params.fullName}.`
    );
  });
}

export async function updateSellerEnquiryPersonalData(
  actor: Profile,
  params: {
    sellerEnquiryId: string;
    fullName: string;
    email: string;
    phone: string;
  }
): Promise<void> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may correct personal data.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: row, error } = await supabase
      .from('seller_enquiries')
      .update({
        full_name: params.fullName,
        email: params.email,
        phone: params.phone,
      })
      .eq('id', params.sellerEnquiryId)
      .select('seller_id')
      .single();
    if (error) throw new Error(error.message);

    const sellerId = (row as Record<string, unknown> | null)?.seller_id;
    if (sellerId) {
      await supabase
        .from('sellers')
        .update({
          full_name: params.fullName,
          email: params.email,
          phone: params.phone,
        })
        .eq('id', String(sellerId));
    }
    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'privacy.personal_data_corrected',
      entity_type: 'seller_enquiry',
      entity_id: params.sellerEnquiryId,
      summary: `Corrected seller enquiry contact details for ${params.fullName}.`,
    });
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query<{ seller_id: string | null }>(
      `UPDATE public.seller_enquiries
       SET full_name = $1, email = $2, phone = $3
       WHERE id = $4
       RETURNING seller_id`,
      [params.fullName, params.email, params.phone, params.sellerEnquiryId]
    );
    const sellerId = res.rows[0]?.seller_id;
    if (sellerId) {
      await db.query(
        `UPDATE public.sellers SET full_name = $1, email = $2, phone = $3 WHERE id = $4`,
        [params.fullName, params.email, params.phone, sellerId]
      );
    }
    await recordAuditLocal(
      db,
      actor,
      'privacy.personal_data_corrected',
      'seller_enquiry',
      params.sellerEnquiryId,
      `Corrected seller enquiry contact details for ${params.fullName}.`
    );
  });
}

/**
 * Privacy & NDPA personal data deletion control (Section 17):
 * Allows founders/administrators to erase a buyer or seller enquiry's personal data upon valid request.
 */
export async function deletePersonalDataSubjectRecord(
  actor: Profile,
  params: { entityType: 'buyer_enquiry' | 'seller_enquiry'; entityId: string; reason: string }
): Promise<void> {
  if (!['founder', 'admin'].includes(actor.role)) {
    throw new Error('Only a Founder or Administrator may execute personal data erasure.');
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const table = params.entityType === 'buyer_enquiry' ? 'buyer_enquiries' : 'seller_enquiries';
    const { error } = await supabase.from(table).delete().eq('id', params.entityId);
    if (error) throw new Error(error.message);
    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'privacy.personal_data_erased',
      entity_type: params.entityType,
      entity_id: params.entityId,
      summary: `Executed personal data deletion (${params.reason}).`,
    });
    return;
  }

  await withAuthenticatedRls(actor.id, async (db) => {
    await db.query(
      `DELETE FROM public.enquiry_notes WHERE entity_type = $1 AND entity_id = $2`,
      [params.entityType, params.entityId]
    );
    await db.query(
      `DELETE FROM public.enquiry_activities WHERE entity_type = $1 AND entity_id = $2`,
      [params.entityType, params.entityId]
    );

    if (params.entityType === 'buyer_enquiry') {
      await db.query(`DELETE FROM public.buyer_enquiries WHERE id = $1`, [params.entityId]);
    } else {
      await db.query(`DELETE FROM public.seller_enquiries WHERE id = $1`, [params.entityId]);
    }

    await recordAuditLocal(
      db,
      actor,
      'privacy.personal_data_erased',
      params.entityType,
      params.entityId,
      `Executed personal data deletion (${params.reason}).`
    );
  });
}

export async function listAdminNotifications(
  actor: Profile,
  limit = 30
): Promise<NotificationRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    return (data ?? []).map((r) => mapNotificationRow(r as Record<string, unknown>));
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT * FROM public.notifications ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapNotificationRow);
  });
}

export async function listAuditLogs(actor: Profile, limit = 100): Promise<AuditLogRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    return (data ?? []).map((r) => mapAuditLogRow(r as Record<string, unknown>));
  }

  return withAuthenticatedRls(actor.id, async (db) => {
    const res = await db.query(
      `SELECT * FROM public.audit_logs ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapAuditLogRow);
  });
}
