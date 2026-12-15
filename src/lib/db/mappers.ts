import type {
  AuditLogRecord,
  BuyerEnquiryRecord,
  CommissionInvoiceRecord,
  CommissionPaymentRecord,
  CrmActivityRecord,
  CrmNoteRecord,
  FounderProfile,
  InspectionRecord,
  InternalBusinessSettings,
  LocationRecord,
  NotificationRecord,
  PropertyAmenity,
  PropertyMedia,
  PropertyRecord,
  SellerDocumentRecord,
  SellerEnquiryRecord,
  SellerMandateRecord,
  SellerRecord,
  SiteSettings,
  TransactionDepositRecord,
  TransactionRecord,
} from '@/types/domain';

export function toNum(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function toNullableNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function toStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((item) => String(item));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    } catch {
      return [];
    }
  }
  return [];
}

export function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

export function toNullableDateString(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val);
}

export function mapSiteSettingsRow(row: Record<string, unknown>): SiteSettings {
  return {
    id: String(row.id ?? 'default'),
    brand_name: String(row.brand_name ?? 'ASTRA HOMES'),
    is_provisional_brand: Boolean(row.is_provisional_brand ?? true),
    legal_company_name: row.legal_company_name ? String(row.legal_company_name) : null,
    legal_status_disclaimer: String(row.legal_status_disclaimer ?? ''),
    company_structure_note: String(row.company_structure_note ?? ''),
    positioning_statement: String(
      row.positioning_statement ?? 'Exceptional properties. Thoughtfully represented.'
    ),
    hero_eyebrow: String(row.hero_eyebrow ?? ''),
    hero_headline: String(row.hero_headline ?? 'Spaces That Define A Legacy.'),
    hero_supporting_text: String(row.hero_supporting_text ?? ''),
    official_phone: row.official_phone ? String(row.official_phone) : null,
    official_email: row.official_email ? String(row.official_email) : null,
    whatsapp_number: row.whatsapp_number ? String(row.whatsapp_number) : null,
    office_location_label: String(row.office_location_label ?? 'Lagos, Nigeria'),
    office_address: row.office_address ? String(row.office_address) : null,
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapInternalSettingsRow(row: Record<string, unknown>): InternalBusinessSettings {
  return {
    id: String(row.id ?? 'default'),
    default_commission_percentage: toNum(row.default_commission_percentage, 10),
    deposit_trigger_percentage: toNum(row.deposit_trigger_percentage, 30),
    commission_policy_legal_notice: String(row.commission_policy_legal_notice ?? ''),
    notification_recipients: toStringArray(row.notification_recipients),
    personal_data_retention_days: toNum(row.personal_data_retention_days, 730),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapFounderRow(row: Record<string, unknown>): FounderProfile {
  return {
    id: String(row.id),
    slug: String(row.slug),
    full_name: String(row.full_name),
    legal_name_note: String(row.legal_name_note ?? ''),
    title: String(row.title),
    ownership_percentage: toNum(row.ownership_percentage, 50),
    biography: String(row.biography),
    responsibilities: toStringArray(row.responsibilities),
    portrait_url: row.portrait_url ? String(row.portrait_url) : null,
    portrait_initials: String(row.portrait_initials ?? 'A'),
    display_order: toNum(row.display_order, 1),
    is_visible: Boolean(row.is_visible ?? true),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapLocationRow(row: Record<string, unknown>): LocationRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    market_tier: row.market_tier as LocationRecord['market_tier'],
    tier_label: String(row.tier_label),
    short_summary: String(row.short_summary),
    editorial_intro: String(row.editorial_intro),
    lifestyle_positioning: String(row.lifestyle_positioning),
    relevant_categories: toStringArray(row.relevant_categories),
    editorial_image_url: String(row.editorial_image_url),
    editorial_image_alt: String(row.editorial_image_alt),
    editorial_image_register_id: String(row.editorial_image_register_id),
    seo_title: String(row.seo_title),
    seo_description: String(row.seo_description),
    display_order: toNum(row.display_order, 1),
    is_active: Boolean(row.is_active ?? true),
    published_property_count:
      row.published_property_count !== undefined
        ? toNum(row.published_property_count, 0)
        : undefined,
  };
}

export function mapPropertyMediaRow(row: Record<string, unknown>): PropertyMedia {
  return {
    id: String(row.id),
    property_id: String(row.property_id),
    media_type: (row.media_type as 'image' | 'video') ?? 'image',
    storage_bucket: String(row.storage_bucket ?? 'property-media'),
    storage_path: String(row.storage_path),
    public_url: String(row.public_url),
    file_name: String(row.file_name),
    mime_type: String(row.mime_type),
    file_size_bytes: toNum(row.file_size_bytes, 0),
    caption: String(row.caption ?? ''),
    alt_text: String(row.alt_text ?? ''),
    is_cover: Boolean(row.is_cover),
    sort_order: toNum(row.sort_order, 0),
    created_at: toIsoString(row.created_at),
  };
}

export function mapAmenityRow(row: Record<string, unknown>): PropertyAmenity {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category_group: String(row.category_group ?? 'general'),
  };
}

export function mapPropertyRow(
  row: Record<string, unknown>,
  media: PropertyMedia[] = [],
  amenities: PropertyAmenity[] = [],
  privateRecord?: PropertyRecord['private_record']
): PropertyRecord {
  let specifications: Record<string, string> = {};
  if (row.specifications && typeof row.specifications === 'object') {
    specifications = Object.fromEntries(
      Object.entries(row.specifications as Record<string, unknown>).map(([k, v]) => [k, String(v)])
    );
  } else if (typeof row.specifications === 'string') {
    try {
      specifications = JSON.parse(row.specifications) as Record<string, string>;
    } catch {
      specifications = {};
    }
  }

  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    slug: String(row.slug),
    title: String(row.title),
    category: row.category as PropertyRecord['category'],
    subcategory: row.subcategory as PropertyRecord['subcategory'],
    listing_type: 'sale',
    location_id: String(row.location_id),
    location_name: row.location_name ? String(row.location_name) : undefined,
    location_slug: row.location_slug ? String(row.location_slug) : undefined,
    location_tier_label: row.location_tier_label ? String(row.location_tier_label) : undefined,
    seller_id: row.seller_id ? String(row.seller_id) : null,
    seller_name: row.seller_name ? String(row.seller_name) : null,
    asking_price_ngn: toNum(row.asking_price_ngn, 0),
    status: row.status as PropertyRecord['status'],
    availability_note: String(row.availability_note ?? 'Available for Private Viewing'),
    summary: String(row.summary ?? ''),
    description: String(row.description ?? ''),
    architectural_style: String(row.architectural_style ?? ''),
    bedrooms: toNullableNum(row.bedrooms),
    bathrooms: toNullableNum(row.bathrooms),
    toilets: toNullableNum(row.toilets),
    parking_spaces: toNullableNum(row.parking_spaces),
    land_area_sqm: toNullableNum(row.land_area_sqm),
    building_area_sqm: toNullableNum(row.building_area_sqm),
    display_location_label: String(row.display_location_label ?? ''),
    published_address: row.published_address ? String(row.published_address) : null,
    publish_exact_address_authorised: Boolean(row.publish_exact_address_authorised),
    video_tour_url: row.video_tour_url ? String(row.video_tour_url) : null,
    specifications,
    is_featured: Boolean(row.is_featured),
    title_document_type: String(row.title_document_type ?? ''),
    title_verified: Boolean(row.title_verified),
    written_authority_confirmed: Boolean(row.written_authority_confirmed),
    seller_identity_confirmed: Boolean(row.seller_identity_confirmed),
    property_info_reviewed: Boolean(row.property_info_reviewed),
    documentation_checked: Boolean(row.documentation_checked),
    genuine_media_confirmed: Boolean(row.genuine_media_confirmed),
    asking_price_approved: Boolean(row.asking_price_approved),
    admin_approved: Boolean(row.admin_approved),
    approved_by: row.approved_by ? String(row.approved_by) : null,
    approved_at: row.approved_at ? toIsoString(row.approved_at) : null,
    published_at: row.published_at ? toIsoString(row.published_at) : null,
    archived_at: row.archived_at ? toIsoString(row.archived_at) : null,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
    media,
    amenities,
    private_record: privateRecord,
  };
}

export function mapBuyerEnquiryRow(row: Record<string, unknown>): BuyerEnquiryRecord {
  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    full_name: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    preferred_contact_method: row.preferred_contact_method as BuyerEnquiryRecord['preferred_contact_method'],
    property_category: String(row.property_category),
    preferred_locations: toStringArray(row.preferred_locations),
    min_budget_ngn: toNullableNum(row.min_budget_ngn),
    max_budget_ngn: toNullableNum(row.max_budget_ngn),
    bedrooms: toNullableNum(row.bedrooms),
    bathrooms: toNullableNum(row.bathrooms),
    land_size_sqm: toNullableNum(row.land_size_sqm),
    building_size_sqm: toNullableNum(row.building_size_sqm),
    preferred_amenities: toStringArray(row.preferred_amenities),
    architectural_preferences: String(row.architectural_preferences ?? ''),
    additional_requirements: String(row.additional_requirements ?? ''),
    timeline: row.timeline as BuyerEnquiryRecord['timeline'],
    ideal_property_brief: String(row.ideal_property_brief ?? ''),
    privacy_consent: Boolean(row.privacy_consent),
    source_property_id: row.source_property_id ? String(row.source_property_id) : null,
    source_property_title: row.source_property_title ? String(row.source_property_title) : null,
    pipeline_stage: row.pipeline_stage as BuyerEnquiryRecord['pipeline_stage'],
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    assigned_to_name: row.assigned_to_name ? String(row.assigned_to_name) : null,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapSellerRow(row: Record<string, unknown>): SellerRecord {
  return {
    id: String(row.id),
    full_name: String(row.full_name),
    email: row.email ? String(row.email) : null,
    phone: String(row.phone),
    preferred_contact_method: row.preferred_contact_method as SellerRecord['preferred_contact_method'],
    ownership_status: String(row.ownership_status),
    identity_verified: Boolean(row.identity_verified),
    identity_verified_at: row.identity_verified_at ? toIsoString(row.identity_verified_at) : null,
    verification_notes: String(row.verification_notes ?? ''),
    pipeline_stage: row.pipeline_stage as SellerRecord['pipeline_stage'],
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    assigned_to_name: row.assigned_to_name ? String(row.assigned_to_name) : null,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapSellerDocumentRow(row: Record<string, unknown>): SellerDocumentRecord {
  return {
    id: String(row.id),
    seller_id: row.seller_id ? String(row.seller_id) : null,
    seller_enquiry_id: row.seller_enquiry_id ? String(row.seller_enquiry_id) : null,
    seller_mandate_id: row.seller_mandate_id ? String(row.seller_mandate_id) : null,
    property_id: row.property_id ? String(row.property_id) : null,
    document_type: row.document_type as SellerDocumentRecord['document_type'],
    file_name: String(row.file_name),
    storage_bucket: String(row.storage_bucket ?? 'private-documents'),
    storage_path: String(row.storage_path),
    mime_type: String(row.mime_type),
    file_size_bytes: toNum(row.file_size_bytes, 0),
    created_at: toIsoString(row.created_at),
  };
}

export function mapSellerEnquiryRow(
  row: Record<string, unknown>,
  documents: SellerDocumentRecord[] = []
): SellerEnquiryRecord {
  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    seller_id: row.seller_id ? String(row.seller_id) : null,
    full_name: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    property_category: String(row.property_category),
    property_location: String(row.property_location),
    approximate_address: String(row.approximate_address),
    asking_price_ngn: toNullableNum(row.asking_price_ngn),
    property_description: String(row.property_description),
    ownership_status: String(row.ownership_status),
    preferred_contact_method: row.preferred_contact_method as SellerEnquiryRecord['preferred_contact_method'],
    supporting_information: String(row.supporting_information ?? ''),
    consent_to_contact: Boolean(row.consent_to_contact),
    pipeline_stage: row.pipeline_stage as SellerEnquiryRecord['pipeline_stage'],
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    assigned_to_name: row.assigned_to_name ? String(row.assigned_to_name) : null,
    related_property_id: row.related_property_id ? String(row.related_property_id) : null,
    related_property_title: row.related_property_title ? String(row.related_property_title) : null,
    documents,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapSellerMandateRow(row: Record<string, unknown>): SellerMandateRecord {
  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    seller_id: String(row.seller_id),
    seller_name: row.seller_name ? String(row.seller_name) : undefined,
    property_id: row.property_id ? String(row.property_id) : null,
    property_title: row.property_title ? String(row.property_title) : null,
    mandate_status: row.mandate_status as SellerMandateRecord['mandate_status'],
    agreed_commission_percentage: toNum(row.agreed_commission_percentage, 10),
    deposit_trigger_percentage: toNum(row.deposit_trigger_percentage, 30),
    mandate_start_date: toNullableDateString(row.mandate_start_date),
    mandate_expiry_date: toNullableDateString(row.mandate_expiry_date),
    requires_legal_review: Boolean(row.requires_legal_review ?? true),
    legal_review_completed: Boolean(row.legal_review_completed),
    signed_date: toNullableDateString(row.signed_date),
    notes: String(row.notes ?? ''),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapInspectionRow(row: Record<string, unknown>): InspectionRecord {
  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    property_id: String(row.property_id),
    property_title: row.property_title ? String(row.property_title) : undefined,
    property_reference: row.property_reference ? String(row.property_reference) : undefined,
    buyer_enquiry_id: row.buyer_enquiry_id ? String(row.buyer_enquiry_id) : null,
    buyer_reference: row.buyer_reference ? String(row.buyer_reference) : null,
    client_name: String(row.client_name),
    client_email: String(row.client_email),
    client_phone: String(row.client_phone),
    scheduled_at: toIsoString(row.scheduled_at),
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    assigned_to_name: row.assigned_to_name ? String(row.assigned_to_name) : null,
    status: row.status as InspectionRecord['status'],
    attendance_status: row.attendance_status as InspectionRecord['attendance_status'],
    inspection_notes: String(row.inspection_notes ?? ''),
    next_steps: String(row.next_steps ?? ''),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapDepositRow(row: Record<string, unknown>): TransactionDepositRecord {
  return {
    id: String(row.id),
    transaction_id: String(row.transaction_id),
    amount_ngn: toNum(row.amount_ngn, 0),
    received_by_seller_date: toNullableDateString(row.received_by_seller_date) ?? '',
    evidence_type: row.evidence_type as TransactionDepositRecord['evidence_type'],
    evidence_reference: String(row.evidence_reference),
    evidence_document_id: row.evidence_document_id ? String(row.evidence_document_id) : null,
    admin_verified: Boolean(row.admin_verified),
    verified_by: row.verified_by ? String(row.verified_by) : null,
    verified_by_name: row.verified_by_name ? String(row.verified_by_name) : null,
    verified_at: row.verified_at ? toIsoString(row.verified_at) : null,
    notes: String(row.notes ?? ''),
    created_at: toIsoString(row.created_at),
  };
}

export function mapInvoiceRow(row: Record<string, unknown>): CommissionInvoiceRecord {
  return {
    id: String(row.id),
    invoice_number: String(row.invoice_number),
    transaction_id: String(row.transaction_id),
    amount_ngn: toNum(row.amount_ngn, 0),
    issued_date: toNullableDateString(row.issued_date) ?? '',
    due_date: toNullableDateString(row.due_date),
    status: row.status as CommissionInvoiceRecord['status'],
    notes: String(row.notes ?? ''),
    created_at: toIsoString(row.created_at),
  };
}

export function mapPaymentRow(row: Record<string, unknown>): CommissionPaymentRecord {
  return {
    id: String(row.id),
    transaction_id: String(row.transaction_id),
    invoice_id: row.invoice_id ? String(row.invoice_id) : null,
    amount_paid_ngn: toNum(row.amount_paid_ngn, 0),
    payment_date: toNullableDateString(row.payment_date) ?? '',
    payment_reference: String(row.payment_reference),
    operating_expense_allocation_ngn: toNum(row.operating_expense_allocation_ngn, 0),
    tax_provision_allocation_ngn: toNum(row.tax_provision_allocation_ngn, 0),
    company_reserve_allocation_ngn: toNum(row.company_reserve_allocation_ngn, 0),
    notes: String(row.notes ?? ''),
    created_at: toIsoString(row.created_at),
  };
}

export function mapTransactionRow(
  row: Record<string, unknown>,
  deposits: TransactionDepositRecord[] = [],
  invoices: CommissionInvoiceRecord[] = [],
  payments: CommissionPaymentRecord[] = []
): TransactionRecord {
  const calculatedCommission = toNum(row.calculated_commission_ngn, 0);
  const commissionPaid = toNum(row.commission_paid_ngn, 0);

  return {
    id: String(row.id),
    reference_code: String(row.reference_code),
    property_id: String(row.property_id),
    property_title: row.property_title ? String(row.property_title) : undefined,
    property_reference: row.property_reference ? String(row.property_reference) : undefined,
    seller_id: row.seller_id ? String(row.seller_id) : null,
    buyer_enquiry_id: row.buyer_enquiry_id ? String(row.buyer_enquiry_id) : null,
    seller_name: String(row.seller_name),
    buyer_name: String(row.buyer_name),
    agreed_price_ngn: toNum(row.agreed_price_ngn, 0),
    offer_date: toNullableDateString(row.offer_date),
    agreement_date: toNullableDateString(row.agreement_date),
    commission_percentage: toNum(row.commission_percentage, 10),
    calculated_commission_ngn: calculatedCommission,
    deposit_threshold_percentage: toNum(row.deposit_threshold_percentage, 30),
    deposit_threshold_ngn: toNum(row.deposit_threshold_ngn, 0),
    verified_deposit_received_ngn: toNum(row.verified_deposit_received_ngn, 0),
    latest_deposit_received_date: toNullableDateString(row.latest_deposit_received_date),
    deposit_threshold_met: Boolean(row.deposit_threshold_met),
    threshold_reached_date: toNullableDateString(row.threshold_reached_date),
    commission_due_status: row.commission_due_status as TransactionRecord['commission_due_status'],
    commission_due_confirmed_by: row.commission_due_confirmed_by
      ? String(row.commission_due_confirmed_by)
      : null,
    commission_due_confirmed_by_name: row.commission_due_confirmed_by_name
      ? String(row.commission_due_confirmed_by_name)
      : null,
    commission_due_confirmed_at: row.commission_due_confirmed_at
      ? toIsoString(row.commission_due_confirmed_at)
      : null,
    commission_invoice_reference: row.commission_invoice_reference
      ? String(row.commission_invoice_reference)
      : null,
    commission_payment_status:
      row.commission_payment_status as TransactionRecord['commission_payment_status'],
    commission_paid_ngn: commissionPaid,
    outstanding_commission_ngn: Math.max(0, calculatedCommission - commissionPaid),
    completion_status: row.completion_status as TransactionRecord['completion_status'],
    notes: String(row.notes ?? ''),
    deposits,
    invoices,
    payments,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapCrmNoteRow(row: Record<string, unknown>): CrmNoteRecord {
  return {
    id: String(row.id),
    entity_type: String(row.entity_type),
    entity_id: String(row.entity_id),
    author_id: row.author_id ? String(row.author_id) : null,
    author_name: String(row.author_name),
    note: String(row.note),
    created_at: toIsoString(row.created_at),
  };
}

export function mapCrmActivityRow(row: Record<string, unknown>): CrmActivityRecord {
  return {
    id: String(row.id),
    entity_type: String(row.entity_type),
    entity_id: String(row.entity_id),
    actor_id: row.actor_id ? String(row.actor_id) : null,
    actor_name: String(row.actor_name),
    activity_type: String(row.activity_type),
    summary: String(row.summary),
    due_at: row.due_at ? toIsoString(row.due_at) : null,
    completed_at: row.completed_at ? toIsoString(row.completed_at) : null,
    created_at: toIsoString(row.created_at),
  };
}

export function mapNotificationRow(row: Record<string, unknown>): NotificationRecord {
  return {
    id: String(row.id),
    event_type: String(row.event_type),
    title: String(row.title),
    body: String(row.body),
    recipient_email: row.recipient_email ? String(row.recipient_email) : null,
    delivery_channel: String(row.delivery_channel),
    delivery_status: row.delivery_status as NotificationRecord['delivery_status'],
    related_entity_type: row.related_entity_type ? String(row.related_entity_type) : null,
    related_entity_id: row.related_entity_id ? String(row.related_entity_id) : null,
    is_read: Boolean(row.is_read),
    created_at: toIsoString(row.created_at),
  };
}

export function mapAuditLogRow(row: Record<string, unknown>): AuditLogRecord {
  let metadata: Record<string, unknown> = {};
  if (row.metadata && typeof row.metadata === 'object') {
    metadata = row.metadata as Record<string, unknown>;
  } else if (typeof row.metadata === 'string') {
    try {
      metadata = JSON.parse(row.metadata) as Record<string, unknown>;
    } catch {
      metadata = {};
    }
  }
  return {
    id: String(row.id),
    actor_id: row.actor_id ? String(row.actor_id) : null,
    actor_email: String(row.actor_email ?? 'system'),
    actor_role: String(row.actor_role ?? 'system'),
    action: String(row.action),
    entity_type: String(row.entity_type),
    entity_id: String(row.entity_id),
    summary: String(row.summary),
    metadata,
    ip_address: row.ip_address ? String(row.ip_address) : null,
    created_at: toIsoString(row.created_at),
  };
}
