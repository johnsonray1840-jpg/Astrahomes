import { PRICE_SEGMENTS } from '@/lib/domain/constants';
import { generateReferenceCode } from '@/lib/domain/format';
import { dispatchOutboundNotification } from '@/lib/notifications/service';
import { isSupabaseConfigured, isSupabaseServiceConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import { withAnonRls, withSystemDb, type SqlClient } from '@/lib/db/postgres';
import {
  mapAmenityRow,
  mapFounderRow,
  mapLocationRow,
  mapPropertyMediaRow,
  mapPropertyRow,
  mapSiteSettingsRow,
  toStringArray,
} from '@/lib/db/mappers';
import type {
  BuyerEnquiryInput,
  SellerEnquiryInput,
} from '@/lib/validation/schemas';
import type {
  FounderProfile,
  LocationRecord,
  PriceSegmentKey,
  PropertyAmenity,
  PropertyCategory,
  PropertyMedia,
  PropertyRecord,
  PropertySubcategory,
  SellerDocumentType,
  SiteSettings,
} from '@/types/domain';

export interface PublicSiteContext {
  siteSettings: SiteSettings;
  founders: FounderProfile[];
  locations: LocationRecord[];
  amenities: PropertyAmenity[];
}

const FALLBACK_FOUNDERS: FounderProfile[] = [
  {
    id: 'fallback-divine',
    slug: 'divine',
    full_name: 'Divine Ahaiwe Chinwendu',
    legal_name_note: 'Intended Shareholder & Director (subject to incorporation documents)',
    title: 'Co-Founder | Property Advisory & Client Relations',
    ownership_percentage: 50,
    biography:
      'Leads property sourcing, owner relationships, and private buyer advisory at Astra Homes. Focused on direct acquisition conversations with landlords, developers, and authorised property representatives, while guiding prospective buyers with discretion from initial brief through private inspection and sales negotiation.',
    responsibilities: [
      'Property sourcing and acquisition',
      'Direct prospecting',
      'Building relationships with landlords and property owners',
      'Building partnerships with developers and property representatives',
      "Identifying properties suitable for the company's portfolio",
      'Understanding client property requirements',
      'Buyer relationship management',
      'Property tours and inspection coordination',
      'Sales negotiations and follow-up',
      'Client acquisition and commercial relationships',
    ],
    portrait_url: '/images/founders/divine-ahaiwe-chinwendu.jpg',
    portrait_initials: 'DAC',
    display_order: 1,
    is_visible: true,
    created_at: '2026-12-15T00:00:00.000Z',
    updated_at: '2026-12-15T00:00:00.000Z',
  },
  {
    id: 'fallback-praise',
    slug: 'praise-godswill-sunday',
    full_name: 'Praise Godswill Sunday',
    legal_name_note: 'Intended Shareholder & Director (subject to incorporation documents)',
    title: 'Co-Founder | Strategy, Technology & Brand Experience',
    ownership_percentage: 50,
    biography:
      "Leads corporate strategy, brand positioning, digital product architecture, and operational systems at Astra Homes. Focused on designing the client experience, brokerage infrastructure, administration workflows, and reporting discipline that support transparent property representation.",
    responsibilities: [
      'Company strategy and business development',
      'Brand development and positioning',
      'Technology architecture',
      'Website development and management',
      'Digital marketing infrastructure',
      'Digital operations',
      'Administration systems',
      'Client experience and digital product design',
      'Business automation',
      'Operational processes and reporting',
      'Technology-led business expansion',
    ],
    portrait_url: '/images/founders/praise-godswill-sunday.jpg',
    portrait_initials: 'PGS',
    display_order: 2,
    is_visible: true,
    created_at: '2026-12-15T00:00:00.000Z',
    updated_at: '2026-12-15T00:00:00.000Z',
  },
];

export interface PublishedPropertyFilterParams {
  query?: string;
  category?: PropertyCategory | '';
  subcategory?: PropertySubcategory | '';
  locationSlug?: string;
  priceSegment?: PriceSegmentKey | '';
  minPriceNgn?: number | null;
  maxPriceNgn?: number | null;
  minBedrooms?: number | null;
  minBathrooms?: number | null;
  featuredOnly?: boolean;
  sort?: 'newest' | 'price_desc' | 'price_asc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedPublishedProperties {
  items: PropertyRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getPublicSiteContext(): Promise<PublicSiteContext> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [settingsRes, foundersRes, locationsRes, amenitiesRes, publishedCountsRes] =
      await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 'default').maybeSingle(),
        supabase
          .from('founder_profiles')
          .select('*')
          .eq('is_visible', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('locations')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true }),
        supabase.from('property_amenities').select('*').order('name', { ascending: true }),
        supabase
          .from('properties')
          .select('location_id')
          .eq('status', 'published')
          .is('archived_at', null),
      ]);

    const countsByLocation = new Map<string, number>();
    for (const row of publishedCountsRes.data ?? []) {
      const locId = String((row as Record<string, unknown>).location_id);
      countsByLocation.set(locId, (countsByLocation.get(locId) ?? 0) + 1);
    }

    const mappedFounders = (foundersRes.data ?? []).map((r) =>
      mapFounderRow(r as Record<string, unknown>)
    );

    return {
      siteSettings: mapSiteSettingsRow(
        (settingsRes.data as Record<string, unknown> | null) ?? {}
      ),
      founders: mappedFounders.length > 0 ? mappedFounders : FALLBACK_FOUNDERS,
      locations: (locationsRes.data ?? []).map((r) => {
        const mapped = mapLocationRow(r as Record<string, unknown>);
        mapped.published_property_count = countsByLocation.get(mapped.id) ?? 0;
        return mapped;
      }),
      amenities: (amenitiesRes.data ?? []).map((r) => mapAmenityRow(r as Record<string, unknown>)),
    };
  }

  return withAnonRls(async (db) => {
    const [settingsRes, foundersRes, locationsRes, amenitiesRes] = await Promise.all([
      db.query(`SELECT * FROM public.site_settings WHERE id = 'default' LIMIT 1`),
      db.query(
        `SELECT * FROM public.founder_profiles WHERE is_visible = TRUE ORDER BY display_order ASC`
      ),
      db.query(
        `SELECT l.*,
                (
                  SELECT COUNT(*)::int
                  FROM public.properties p
                  WHERE p.location_id = l.id
                    AND p.status = 'published'
                    AND p.archived_at IS NULL
                ) AS published_property_count
         FROM public.locations l
         WHERE l.is_active = TRUE
         ORDER BY l.display_order ASC`
      ),
      db.query(`SELECT * FROM public.property_amenities ORDER BY name ASC`),
    ]);

    return {
      siteSettings: mapSiteSettingsRow(settingsRes.rows[0] ?? {}),
      founders: foundersRes.rows.map((r) => mapFounderRow(r)),
      locations: locationsRes.rows.map((r) => mapLocationRow(r)),
      amenities: amenitiesRes.rows.map((r) => mapAmenityRow(r)),
    };
  });
}

async function hydratePropertiesLocal(
  db: SqlClient,
  propertyRows: Record<string, unknown>[]
): Promise<PropertyRecord[]> {
  if (propertyRows.length === 0) return [];
  const ids = propertyRows.map((r) => String(r.id));

  const [mediaRes, amenitiesRes] = await Promise.all([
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
    const list = mediaByProp.get(mapped.property_id) ?? [];
    list.push(mapped);
    mediaByProp.set(mapped.property_id, list);
  }

  const amenitiesByProp = new Map<string, PropertyAmenity[]>();
  for (const a of amenitiesRes.rows) {
    const propId = String(a.property_id);
    const mapped = mapAmenityRow(a);
    const list = amenitiesByProp.get(propId) ?? [];
    list.push(mapped);
    amenitiesByProp.set(propId, list);
  }

  return propertyRows.map((row) =>
    mapPropertyRow(
      row,
      mediaByProp.get(String(row.id)) ?? [],
      amenitiesByProp.get(String(row.id)) ?? []
    )
  );
}

export async function listPublishedProperties(
  filters: PublishedPropertyFilterParams = {}
): Promise<PaginatedPublishedProperties> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, filters.pageSize ?? 9));

  let effectiveMinPrice = filters.minPriceNgn ?? null;
  let effectiveMaxExclusivePrice: number | null = null;
  const effectiveMaxInclusivePrice = filters.maxPriceNgn ?? null;

  if (filters.priceSegment) {
    const seg = PRICE_SEGMENTS.find((s) => s.key === filters.priceSegment);
    if (seg) {
      effectiveMinPrice =
        effectiveMinPrice !== null ? Math.max(effectiveMinPrice, seg.minNgn) : seg.minNgn;
      effectiveMaxExclusivePrice = seg.maxExclusiveNgn;
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    let locationIdFilter: string | null = null;
    if (filters.locationSlug) {
      const { data: loc } = await supabase
        .from('locations')
        .select('id')
        .eq('slug', filters.locationSlug)
        .maybeSingle();
      if (!loc) {
        return { items: [], totalCount: 0, page, pageSize, totalPages: 0 };
      }
      locationIdFilter = String((loc as Record<string, unknown>).id);
    }

    let queryBuilder = supabase
      .from('properties')
      .select(
        `*, locations!inner(name, slug, tier_label), property_media(*), property_amenity_assignments(property_amenities(*))`,
        { count: 'exact' }
      )
      .eq('status', 'published')
      .is('archived_at', null);

    if (locationIdFilter) queryBuilder = queryBuilder.eq('location_id', locationIdFilter);
    if (filters.category) queryBuilder = queryBuilder.eq('category', filters.category);
    if (filters.subcategory) queryBuilder = queryBuilder.eq('subcategory', filters.subcategory);
    if (filters.featuredOnly) queryBuilder = queryBuilder.eq('is_featured', true);
    if (effectiveMinPrice !== null) {
      queryBuilder = queryBuilder.gte('asking_price_ngn', effectiveMinPrice);
    }
    if (effectiveMaxExclusivePrice !== null) {
      queryBuilder = queryBuilder.lt('asking_price_ngn', effectiveMaxExclusivePrice);
    }
    if (effectiveMaxInclusivePrice !== null) {
      queryBuilder = queryBuilder.lte('asking_price_ngn', effectiveMaxInclusivePrice);
    }
    if (filters.minBedrooms !== null && filters.minBedrooms !== undefined) {
      queryBuilder = queryBuilder.gte('bedrooms', filters.minBedrooms);
    }
    if (filters.minBathrooms !== null && filters.minBathrooms !== undefined) {
      queryBuilder = queryBuilder.gte('bathrooms', filters.minBathrooms);
    }
    if (filters.query?.trim()) {
      const q = filters.query.trim().replace(/[%_]/g, '');
      queryBuilder = queryBuilder.or(
        `title.ilike.%${q}%,display_location_label.ilike.%${q}%,reference_code.ilike.%${q}%`
      );
    }

    if (filters.sort === 'price_asc') {
      queryBuilder = queryBuilder.order('asking_price_ngn', { ascending: true });
    } else if (filters.sort === 'price_desc') {
      queryBuilder = queryBuilder.order('asking_price_ngn', { ascending: false });
    } else {
      queryBuilder = queryBuilder.order('published_at', { ascending: false, nullsFirst: false });
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count } = await queryBuilder.range(from, to);

    const items = (data ?? []).map((raw) => {
      const r = raw as Record<string, unknown>;
      const loc = (r.locations ?? {}) as Record<string, unknown>;
      const mediaList = Array.isArray(r.property_media)
        ? (r.property_media as Record<string, unknown>[])
            .map(mapPropertyMediaRow)
            .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
        : [];
      const amenityList = Array.isArray(r.property_amenity_assignments)
        ? (r.property_amenity_assignments as Array<Record<string, unknown>>)
            .map((joinRow) => joinRow.property_amenities as Record<string, unknown> | null)
            .filter((x): x is Record<string, unknown> => Boolean(x))
            .map(mapAmenityRow)
        : [];
      return mapPropertyRow(
        {
          ...r,
          location_name: loc.name,
          location_slug: loc.slug,
          location_tier_label: loc.tier_label,
        },
        mediaList,
        amenityList
      );
    });

    const totalCount = count ?? 0;
    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    };
  }

  return withAnonRls(async (db) => {
    const conditions: string[] = [`p.status = 'published'`, `p.archived_at IS NULL`];
    const params: unknown[] = [];

    if (filters.category) {
      params.push(filters.category);
      conditions.push(`p.category = $${params.length}`);
    }
    if (filters.subcategory) {
      params.push(filters.subcategory);
      conditions.push(`p.subcategory = $${params.length}`);
    }
    if (filters.locationSlug) {
      params.push(filters.locationSlug);
      conditions.push(`l.slug = $${params.length}`);
    }
    if (filters.featuredOnly) {
      conditions.push(`p.is_featured = TRUE`);
    }
    if (effectiveMinPrice !== null) {
      params.push(effectiveMinPrice);
      conditions.push(`p.asking_price_ngn >= $${params.length}`);
    }
    if (effectiveMaxExclusivePrice !== null) {
      params.push(effectiveMaxExclusivePrice);
      conditions.push(`p.asking_price_ngn < $${params.length}`);
    }
    if (effectiveMaxInclusivePrice !== null) {
      params.push(effectiveMaxInclusivePrice);
      conditions.push(`p.asking_price_ngn <= $${params.length}`);
    }
    if (filters.minBedrooms !== null && filters.minBedrooms !== undefined) {
      params.push(filters.minBedrooms);
      conditions.push(`COALESCE(p.bedrooms, 0) >= $${params.length}`);
    }
    if (filters.minBathrooms !== null && filters.minBathrooms !== undefined) {
      params.push(filters.minBathrooms);
      conditions.push(`COALESCE(p.bathrooms, 0) >= $${params.length}`);
    }
    if (filters.query?.trim()) {
      params.push(`%${filters.query.trim()}%`);
      const pIdx = `$${params.length}`;
      conditions.push(
        `(p.title ILIKE ${pIdx} OR l.name ILIKE ${pIdx} OR p.display_location_label ILIKE ${pIdx} OR p.reference_code ILIKE ${pIdx})`
      );
    }

    const whereClause = conditions.join(' AND ');
    let orderClause = `COALESCE(p.published_at, p.created_at) DESC`;
    if (filters.sort === 'price_asc') {
      orderClause = `p.asking_price_ngn ASC`;
    } else if (filters.sort === 'price_desc') {
      orderClause = `p.asking_price_ngn DESC`;
    }

    const countRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM public.properties p
       JOIN public.locations l ON l.id = p.location_id
       WHERE ${whereClause}`,
      params
    );
    const totalCount = Number(countRes.rows[0]?.count ?? '0');

    const offset = (page - 1) * pageSize;
    const rowsRes = await db.query(
      `SELECT p.*,
              l.name AS location_name,
              l.slug AS location_slug,
              l.tier_label AS location_tier_label
       FROM public.properties p
       JOIN public.locations l ON l.id = p.location_id
       WHERE ${whereClause}
       ORDER BY ${orderClause}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, offset]
    );

    const items = await hydratePropertiesLocal(db, rowsRes.rows);
    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    };
  });
}

export async function getPublishedPropertyBySlug(slug: string): Promise<PropertyRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('properties')
      .select(
        `*, locations!inner(name, slug, tier_label), property_media(*), property_amenity_assignments(property_amenities(*))`
      )
      .eq('slug', slug)
      .eq('status', 'published')
      .is('archived_at', null)
      .maybeSingle();

    if (!data) return null;
    const r = data as Record<string, unknown>;
    const loc = (r.locations ?? {}) as Record<string, unknown>;
    const mediaList = Array.isArray(r.property_media)
      ? (r.property_media as Record<string, unknown>[])
          .map(mapPropertyMediaRow)
          .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
      : [];
    const amenityList = Array.isArray(r.property_amenity_assignments)
      ? (r.property_amenity_assignments as Array<Record<string, unknown>>)
          .map((joinRow) => joinRow.property_amenities as Record<string, unknown> | null)
          .filter((x): x is Record<string, unknown> => Boolean(x))
          .map(mapAmenityRow)
      : [];

    return mapPropertyRow(
      {
        ...r,
        location_name: loc.name,
        location_slug: loc.slug,
        location_tier_label: loc.tier_label,
      },
      mediaList,
      amenityList
    );
  }

  return withAnonRls(async (db) => {
    const res = await db.query(
      `SELECT p.*,
              l.name AS location_name,
              l.slug AS location_slug,
              l.tier_label AS location_tier_label
       FROM public.properties p
       JOIN public.locations l ON l.id = p.location_id
       WHERE p.slug = $1
         AND p.status = 'published'
         AND p.archived_at IS NULL
       LIMIT 1`,
      [slug]
    );
    if (!res.rows[0]) return null;
    const hydrated = await hydratePropertiesLocal(db, [res.rows[0]]);
    return hydrated[0] ?? null;
  });
}

export async function getLocationWithProperties(slug: string): Promise<{
  location: LocationRecord;
  properties: PropertyRecord[];
} | null> {
  const ctx = await getPublicSiteContext();
  const location = ctx.locations.find((l) => l.slug === slug);
  if (!location) return null;

  const listingResult = await listPublishedProperties({
    locationSlug: slug,
    pageSize: 24,
  });

  return {
    location,
    properties: listingResult.items,
  };
}

// ============================================================================
// SERVER-VALIDATED PUBLIC INBOUND ENQUIRY SUBMISSIONS
// ============================================================================

async function getConfiguredNotificationRecipients(): Promise<string[]> {
  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data } = await supabase
      .from('internal_business_settings')
      .select('notification_recipients')
      .eq('id', 'default')
      .maybeSingle();
    return toStringArray((data as Record<string, unknown> | null)?.notification_recipients);
  }

  return withSystemDb(async (db) => {
    const res = await db.query(
      `SELECT notification_recipients FROM public.internal_business_settings WHERE id = 'default'`
    );
    return toStringArray(res.rows[0]?.notification_recipients);
  });
}

export async function submitBuyerEnquiry(
  input: BuyerEnquiryInput,
  ipAddress: string | null
): Promise<{ referenceCode: string; enquiryId: string }> {
  const referenceCode = generateReferenceCode('AH-BUY');
  const recipients = await getConfiguredNotificationRecipients();

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase
      .from('buyer_enquiries')
      .insert({
        reference_code: referenceCode,
        full_name: input.full_name,
        email: input.email,
        phone: input.phone,
        preferred_contact_method: input.preferred_contact_method,
        property_category: input.property_category,
        preferred_locations: input.preferred_locations,
        min_budget_ngn: input.min_budget_ngn,
        max_budget_ngn: input.max_budget_ngn,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        land_size_sqm: input.land_size_sqm,
        building_size_sqm: input.building_size_sqm,
        preferred_amenities: input.preferred_amenities,
        architectural_preferences: input.architectural_preferences,
        additional_requirements: input.additional_requirements,
        timeline: input.timeline,
        ideal_property_brief: input.ideal_property_brief,
        privacy_consent: true,
        source_property_id: input.source_property_id ?? null,
        pipeline_stage: 'new_enquiry',
      })
      .select('id')
      .single();

    if (error || !data) {
      throw new Error(`Unable to record private buyer enquiry: ${error?.message ?? 'Unknown error'}`);
    }
    const enquiryId = String((data as Record<string, unknown>).id);

    const notifOutcome = await dispatchOutboundNotification({
      eventType: 'new_buyer_enquiry',
      title: `New Private Buyer Brief (${referenceCode})`,
      body: `Prospective buyer ${input.full_name} submitted a private property brief for ${input.property_category} in ${input.preferred_locations.join(', ')}.`,
      recipients,
      relatedEntityType: 'buyer_enquiry',
      relatedEntityId: enquiryId,
    });

    await Promise.all([
      supabase.from('enquiry_activities').insert({
        entity_type: 'buyer_enquiry',
        entity_id: enquiryId,
        actor_name: 'Public Website',
        activity_type: 'submission',
        summary: `Private buyer brief ${referenceCode} submitted via online enquiry form.`,
      }),
      supabase.from('notifications').insert({
        event_type: 'new_buyer_enquiry',
        title: `New Private Buyer Brief · ${referenceCode}`,
        body: `${input.full_name} (${input.property_category} · ${input.preferred_locations.join(', ')})`,
        recipient_email: recipients[0] ?? null,
        delivery_channel: notifOutcome.deliveryChannel,
        delivery_status: notifOutcome.deliveryStatus,
        provider_message_id: notifOutcome.providerMessageId,
        related_entity_type: 'buyer_enquiry',
        related_entity_id: enquiryId,
      }),
      supabase.from('audit_logs').insert({
        actor_email: 'public_visitor',
        actor_role: 'public',
        action: 'buyer_enquiry.created',
        entity_type: 'buyer_enquiry',
        entity_id: enquiryId,
        summary: `Private buyer enquiry ${referenceCode} submitted.`,
        ip_address: ipAddress,
      }),
    ]);

    return { referenceCode, enquiryId };
  }

  const notifOutcomePromise = dispatchOutboundNotification({
    eventType: 'new_buyer_enquiry',
    title: `New Private Buyer Brief (${referenceCode})`,
    body: `Prospective buyer ${input.full_name} submitted a private property brief for ${input.property_category} in ${input.preferred_locations.join(', ')}.`,
    recipients,
    relatedEntityType: 'buyer_enquiry',
  });

  return withSystemDb(async (db) => {
    const res = await db.query<{ id: string }>(
      `INSERT INTO public.buyer_enquiries (
        reference_code, full_name, email, phone, preferred_contact_method,
        property_category, preferred_locations, min_budget_ngn, max_budget_ngn,
        bedrooms, bathrooms, land_size_sqm, building_size_sqm,
        preferred_amenities, architectural_preferences, additional_requirements,
        timeline, ideal_property_brief, privacy_consent, source_property_id, pipeline_stage
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7::jsonb, $8, $9,
        $10, $11, $12, $13,
        $14::jsonb, $15, $16,
        $17, $18, TRUE, $19, 'new_enquiry'
      )
      RETURNING id`,
      [
        referenceCode,
        input.full_name,
        input.email,
        input.phone,
        input.preferred_contact_method,
        input.property_category,
        JSON.stringify(input.preferred_locations),
        input.min_budget_ngn,
        input.max_budget_ngn,
        input.bedrooms,
        input.bathrooms,
        input.land_size_sqm,
        input.building_size_sqm,
        JSON.stringify(input.preferred_amenities),
        input.architectural_preferences,
        input.additional_requirements,
        input.timeline,
        input.ideal_property_brief,
        input.source_property_id ?? null,
      ]
    );

    const enquiryId = res.rows[0]!.id;
    const notifOutcome = await notifOutcomePromise;

    await db.query(
      `INSERT INTO public.enquiry_activities (entity_type, entity_id, actor_name, activity_type, summary)
       VALUES ('buyer_enquiry', $1, 'Public Website', 'submission', $2)`,
      [enquiryId, `Private buyer brief ${referenceCode} submitted via online enquiry form.`]
    );

    await db.query(
      `INSERT INTO public.notifications (
        event_type, title, body, recipient_email, delivery_channel,
        delivery_status, provider_message_id, related_entity_type, related_entity_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'buyer_enquiry', $8)`,
      [
        'new_buyer_enquiry',
        `New Private Buyer Brief · ${referenceCode}`,
        `${input.full_name} (${input.property_category} · ${input.preferred_locations.join(', ')})`,
        recipients[0] ?? null,
        notifOutcome.deliveryChannel,
        notifOutcome.deliveryStatus,
        notifOutcome.providerMessageId,
        enquiryId,
      ]
    );

    await db.query(
      `INSERT INTO public.audit_logs (actor_email, actor_role, action, entity_type, entity_id, summary, ip_address)
       VALUES ('public_visitor', 'public', 'buyer_enquiry.created', 'buyer_enquiry', $1, $2, $3)`,
      [enquiryId, `Private buyer enquiry ${referenceCode} recorded.`, ipAddress]
    );

    return { referenceCode, enquiryId };
  });
}

export async function submitSellerEnquiry(
  input: SellerEnquiryInput,
  uploadedPrivateDocs: Array<{
    fileName: string;
    storagePath: string;
    mimeType: string;
    fileSizeBytes: number;
    documentType?: SellerDocumentType;
  }>,
  ipAddress: string | null
): Promise<{ referenceCode: string; sellerEnquiryId: string }> {
  const referenceCode = generateReferenceCode('AH-SEL');
  const recipients = await getConfiguredNotificationRecipients();

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data: sellerData, error: sellerErr } = await supabase
      .from('sellers')
      .insert({
        full_name: input.full_name,
        email: input.email,
        phone: input.phone,
        preferred_contact_method: input.preferred_contact_method,
        ownership_status: input.ownership_status,
        identity_verified: false,
        pipeline_stage: 'new_seller_lead',
      })
      .select('id')
      .single();

    if (sellerErr || !sellerData) {
      throw new Error(`Unable to record seller profile: ${sellerErr?.message ?? 'Unknown error'}`);
    }
    const sellerId = String((sellerData as Record<string, unknown>).id);

    const { data: enqData, error: enqErr } = await supabase
      .from('seller_enquiries')
      .insert({
        reference_code: referenceCode,
        seller_id: sellerId,
        full_name: input.full_name,
        email: input.email,
        phone: input.phone,
        property_category: input.property_category,
        property_location: input.property_location,
        approximate_address: input.approximate_address,
        asking_price_ngn: input.asking_price_ngn,
        property_description: input.property_description,
        ownership_status: input.ownership_status,
        preferred_contact_method: input.preferred_contact_method,
        supporting_information: input.supporting_information,
        consent_to_contact: true,
        pipeline_stage: 'new_seller_lead',
      })
      .select('id')
      .single();

    if (enqErr || !enqData) {
      throw new Error(`Unable to record seller submission: ${enqErr?.message ?? 'Unknown error'}`);
    }
    const sellerEnquiryId = String((enqData as Record<string, unknown>).id);

    if (uploadedPrivateDocs.length > 0) {
      await supabase.from('seller_documents').insert(
        uploadedPrivateDocs.map((doc) => ({
          seller_id: sellerId,
          seller_enquiry_id: sellerEnquiryId,
          document_type: doc.documentType ?? 'supporting_document',
          file_name: doc.fileName,
          storage_bucket: 'private-documents',
          storage_path: doc.storagePath,
          mime_type: doc.mimeType,
          file_size_bytes: doc.fileSizeBytes,
        }))
      );
    }

    const notifOutcome = await dispatchOutboundNotification({
      eventType: 'new_seller_submission',
      title: `New Property Owner Submission (${referenceCode})`,
      body: `${input.full_name} submitted a ${input.property_category} in ${input.property_location} for potential representation review.`,
      recipients,
      relatedEntityType: 'seller_enquiry',
      relatedEntityId: sellerEnquiryId,
    });

    await Promise.all([
      supabase.from('enquiry_activities').insert({
        entity_type: 'seller_enquiry',
        entity_id: sellerEnquiryId,
        actor_name: 'Public Website',
        activity_type: 'submission',
        summary: `Seller representation enquiry ${referenceCode} received (due diligence & written mandate required prior to listing).`,
      }),
      supabase.from('notifications').insert({
        event_type: 'new_seller_submission',
        title: `New Seller Submission · ${referenceCode}`,
        body: `${input.full_name} · ${input.property_category} in ${input.property_location}`,
        recipient_email: recipients[0] ?? null,
        delivery_channel: notifOutcome.deliveryChannel,
        delivery_status: notifOutcome.deliveryStatus,
        provider_message_id: notifOutcome.providerMessageId,
        related_entity_type: 'seller_enquiry',
        related_entity_id: sellerEnquiryId,
      }),
      supabase.from('audit_logs').insert({
        actor_email: 'public_visitor',
        actor_role: 'public',
        action: 'seller_enquiry.created',
        entity_type: 'seller_enquiry',
        entity_id: sellerEnquiryId,
        summary: `Seller submission ${referenceCode} recorded (${uploadedPrivateDocs.length} confidential attachments).`,
        ip_address: ipAddress,
      }),
    ]);

    return { referenceCode, sellerEnquiryId };
  }

  const notifOutcomePromise = dispatchOutboundNotification({
    eventType: 'new_seller_submission',
    title: `New Property Owner Submission (${referenceCode})`,
    body: `${input.full_name} submitted a ${input.property_category} in ${input.property_location} for potential representation review.`,
    recipients,
    relatedEntityType: 'seller_enquiry',
  });

  return withSystemDb(async (db) => {
    const sellerRes = await db.query<{ id: string }>(
      `INSERT INTO public.sellers (
        full_name, email, phone, preferred_contact_method, ownership_status,
        identity_verified, pipeline_stage
      ) VALUES ($1, $2, $3, $4, $5, FALSE, 'new_seller_lead')
      RETURNING id`,
      [
        input.full_name,
        input.email,
        input.phone,
        input.preferred_contact_method,
        input.ownership_status,
      ]
    );
    const sellerId = sellerRes.rows[0]!.id;

    const enqRes = await db.query<{ id: string }>(
      `INSERT INTO public.seller_enquiries (
        reference_code, seller_id, full_name, email, phone,
        property_category, property_location, approximate_address, asking_price_ngn,
        property_description, ownership_status, preferred_contact_method,
        supporting_information, consent_to_contact, pipeline_stage
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11, $12,
        $13, TRUE, 'new_seller_lead'
      )
      RETURNING id`,
      [
        referenceCode,
        sellerId,
        input.full_name,
        input.email,
        input.phone,
        input.property_category,
        input.property_location,
        input.approximate_address,
        input.asking_price_ngn,
        input.property_description,
        input.ownership_status,
        input.preferred_contact_method,
        input.supporting_information,
      ]
    );
    const sellerEnquiryId = enqRes.rows[0]!.id;

    for (const doc of uploadedPrivateDocs) {
      await db.query(
        `INSERT INTO public.seller_documents (
          seller_id, seller_enquiry_id, document_type, file_name,
          storage_bucket, storage_path, mime_type, file_size_bytes
        ) VALUES ($1, $2, $3, $4, 'private-documents', $5, $6, $7)`,
        [
          sellerId,
          sellerEnquiryId,
          doc.documentType ?? 'supporting_document',
          doc.fileName,
          doc.storagePath,
          doc.mimeType,
          doc.fileSizeBytes,
        ]
      );
    }

    const notifOutcome = await notifOutcomePromise;

    await db.query(
      `INSERT INTO public.enquiry_activities (entity_type, entity_id, actor_name, activity_type, summary)
       VALUES ('seller_enquiry', $1, 'Public Website', 'submission', $2)`,
      [
        sellerEnquiryId,
        `Seller representation enquiry ${referenceCode} received (due diligence & written mandate required prior to listing).`,
      ]
    );

    await db.query(
      `INSERT INTO public.notifications (
        event_type, title, body, recipient_email, delivery_channel,
        delivery_status, provider_message_id, related_entity_type, related_entity_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'seller_enquiry', $8)`,
      [
        'new_seller_submission',
        `New Seller Submission · ${referenceCode}`,
        `${input.full_name} · ${input.property_category} in ${input.property_location}`,
        recipients[0] ?? null,
        notifOutcome.deliveryChannel,
        notifOutcome.deliveryStatus,
        notifOutcome.providerMessageId,
        sellerEnquiryId,
      ]
    );

    await db.query(
      `INSERT INTO public.audit_logs (actor_email, actor_role, action, entity_type, entity_id, summary, ip_address)
       VALUES ('public_visitor', 'public', 'seller_enquiry.created', 'seller_enquiry', $1, $2, $3)`,
      [
        sellerEnquiryId,
        `Seller submission ${referenceCode} recorded (${uploadedPrivateDocs.length} confidential attachments).`,
        ipAddress,
      ]
    );

    return { referenceCode, sellerEnquiryId };
  });
}

export async function submitPublicInspectionRequest(
  params: {
    propertyId: string;
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    preferredDateIso: string;
    notes: string;
  },
  ipAddress: string | null
): Promise<{ referenceCode: string; inspectionId: string }> {
  const referenceCode = generateReferenceCode('AH-INS');
  const recipients = await getConfiguredNotificationRecipients();

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data: prop } = await supabase
      .from('properties')
      .select('id, title, status')
      .eq('id', params.propertyId)
      .eq('status', 'published')
      .maybeSingle();

    if (!prop) {
      throw new Error('Selected property is not available for public inspection booking.');
    }

    const { data, error } = await supabase
      .from('inspections')
      .insert({
        reference_code: referenceCode,
        property_id: params.propertyId,
        client_name: params.clientName,
        client_email: params.clientEmail,
        client_phone: params.clientPhone,
        scheduled_at: params.preferredDateIso,
        status: 'requested',
        attendance_status: 'pending',
        inspection_notes: params.notes,
      })
      .select('id')
      .single();

    if (error || !data) {
      throw new Error(`Unable to record inspection request: ${error?.message ?? 'Unknown error'}`);
    }
    const inspectionId = String((data as Record<string, unknown>).id);
    const propTitle = String((prop as Record<string, unknown>).title);

    const notifOutcome = await dispatchOutboundNotification({
      eventType: 'new_inspection_request',
      title: `Private Viewing Request (${referenceCode})`,
      body: `${params.clientName} requested an inspection for ${propTitle}.`,
      recipients,
      relatedEntityType: 'inspection',
      relatedEntityId: inspectionId,
    });

    await Promise.all([
      supabase.from('notifications').insert({
        event_type: 'new_inspection_request',
        title: `Private Viewing Requested · ${referenceCode}`,
        body: `${params.clientName} requested viewing for ${propTitle}`,
        recipient_email: recipients[0] ?? null,
        delivery_channel: notifOutcome.deliveryChannel,
        delivery_status: notifOutcome.deliveryStatus,
        provider_message_id: notifOutcome.providerMessageId,
        related_entity_type: 'inspection',
        related_entity_id: inspectionId,
      }),
      supabase.from('audit_logs').insert({
        actor_email: 'public_visitor',
        actor_role: 'public',
        action: 'inspection.requested',
        entity_type: 'inspection',
        entity_id: inspectionId,
        summary: `Public viewing request ${referenceCode} for ${propTitle}.`,
        ip_address: ipAddress,
      }),
    ]);

    return { referenceCode, inspectionId };
  }

  return withSystemDb(async (db) => {
    const propRes = await db.query<{ id: string; title: string }>(
      `SELECT id, title FROM public.properties WHERE id = $1 AND status = 'published' AND archived_at IS NULL`,
      [params.propertyId]
    );
    const prop = propRes.rows[0];
    if (!prop) {
      throw new Error('Selected property is not available for public inspection booking.');
    }

    const res = await db.query<{ id: string }>(
      `INSERT INTO public.inspections (
        reference_code, property_id, client_name, client_email, client_phone,
        scheduled_at, status, attendance_status, inspection_notes
      ) VALUES ($1, $2, $3, $4, $5, $6, 'requested', 'pending', $7)
      RETURNING id`,
      [
        referenceCode,
        params.propertyId,
        params.clientName,
        params.clientEmail,
        params.clientPhone,
        params.preferredDateIso,
        params.notes,
      ]
    );
    const inspectionId = res.rows[0]!.id;

    const notifOutcome = await dispatchOutboundNotification({
      eventType: 'new_inspection_request',
      title: `Private Viewing Request (${referenceCode})`,
      body: `${params.clientName} requested an inspection for ${prop.title}.`,
      recipients,
      relatedEntityType: 'inspection',
      relatedEntityId: inspectionId,
    });

    await db.query(
      `INSERT INTO public.notifications (
        event_type, title, body, recipient_email, delivery_channel,
        delivery_status, provider_message_id, related_entity_type, related_entity_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'inspection', $8)`,
      [
        'new_inspection_request',
        `Private Viewing Requested · ${referenceCode}`,
        `${params.clientName} requested viewing for ${prop.title}`,
        recipients[0] ?? null,
        notifOutcome.deliveryChannel,
        notifOutcome.deliveryStatus,
        notifOutcome.providerMessageId,
        inspectionId,
      ]
    );

    await db.query(
      `INSERT INTO public.audit_logs (actor_email, actor_role, action, entity_type, entity_id, summary, ip_address)
       VALUES ('public_visitor', 'public', 'inspection.requested', 'inspection', $1, $2, $3)`,
      [inspectionId, `Public viewing request ${referenceCode} for ${prop.title}.`, ipAddress]
    );

    return { referenceCode, inspectionId };
  });
}
