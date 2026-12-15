export type UserRole = 'founder' | 'admin' | 'advisor';

export type PropertyCategory = 'residential' | 'land' | 'commercial';

export type PropertySubcategory =
  | 'detached_duplex'
  | 'luxury_detached_mansion'
  | 'terraced_house'
  | 'townhouse'
  | 'luxury_apartment'
  | 'penthouse'
  | 'residential_land'
  | 'premium_estate_plot'
  | 'commercial_land'
  | 'commercial_building'
  | 'office_building'
  | 'investment_commercial';

export type PropertyStatus =
  | 'draft'
  | 'due_diligence'
  | 'approved'
  | 'published'
  | 'under_offer'
  | 'sold'
  | 'withdrawn';

export type LocationMarketTier =
  | 'ultra_premium'
  | 'prime_lagos'
  | 'emerging_luxury'
  | 'premium_mainland';

export type PriceSegmentKey =
  | 'upper_middle'
  | 'premium'
  | 'luxury'
  | 'ultra_luxury';

export type BuyerPipelineStage =
  | 'new_enquiry'
  | 'contacted'
  | 'qualified'
  | 'property_matching'
  | 'inspection_scheduled'
  | 'offer_submitted'
  | 'negotiation'
  | 'successful'
  | 'lost_or_closed';

export type SellerPipelineStage =
  | 'new_seller_lead'
  | 'contacted'
  | 'property_information_received'
  | 'ownership_and_authority_review'
  | 'due_diligence'
  | 'mandate_pending'
  | 'mandate_signed'
  | 'property_approved'
  | 'active_listing'
  | 'rejected_or_closed';

export type MandateStatus =
  | 'pending'
  | 'under_legal_review'
  | 'signed'
  | 'active'
  | 'expired'
  | 'revoked';

export type InspectionStatus =
  | 'requested'
  | 'scheduled'
  | 'confirmed'
  | 'completed'
  | 'rescheduled'
  | 'cancelled';

export type AttendanceStatus =
  | 'pending'
  | 'attended'
  | 'did_not_attend'
  | 'rescheduled';

export type BuyerTimeline =
  | 'immediately'
  | 'within_30_days'
  | 'within_3_months'
  | 'within_6_months'
  | 'more_than_6_months'
  | 'still_exploring';

export type PreferredContactMethod = 'whatsapp' | 'phone' | 'email';

export type CommissionDueStatus =
  | 'not_due'
  | 'threshold_met_pending_confirmation'
  | 'due';

export type CommissionPaymentStatus =
  | 'unpaid'
  | 'invoiced'
  | 'partially_paid'
  | 'paid';

export type TransactionCompletionStatus =
  | 'in_progress'
  | 'deposit_stage'
  | 'closing'
  | 'completed'
  | 'cancelled';

export type DepositEvidenceType =
  | 'seller_written_confirmation'
  | 'bank_credit_advice'
  | 'solicitor_confirmation'
  | 'signed_acknowledgement_receipt';

export type SellerDocumentType =
  | 'ownership_title'
  | 'identity_authority'
  | 'signed_mandate'
  | 'survey_or_approval'
  | 'supporting_document'
  | 'deposit_receipt_evidence';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  title: string;
  role: UserRole;
  is_active: boolean;
  mfa_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface FounderProfile {
  id: string;
  slug: string;
  full_name: string;
  legal_name_note: string;
  title: string;
  ownership_percentage: number;
  biography: string;
  responsibilities: string[];
  portrait_url: string | null;
  portrait_initials: string;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: string;
  brand_name: string;
  is_provisional_brand: boolean;
  legal_company_name: string | null;
  legal_status_disclaimer: string;
  company_structure_note: string;
  positioning_statement: string;
  hero_eyebrow: string;
  hero_headline: string;
  hero_supporting_text: string;
  official_phone: string | null;
  official_email: string | null;
  whatsapp_number: string | null;
  office_location_label: string;
  office_address: string | null;
  updated_at: string;
}

export interface InternalBusinessSettings {
  id: string;
  default_commission_percentage: number;
  deposit_trigger_percentage: number;
  commission_policy_legal_notice: string;
  notification_recipients: string[];
  personal_data_retention_days: number;
  updated_at: string;
}

export interface LocationRecord {
  id: string;
  slug: string;
  name: string;
  market_tier: LocationMarketTier;
  tier_label: string;
  short_summary: string;
  editorial_intro: string;
  lifestyle_positioning: string;
  relevant_categories: string[];
  editorial_image_url: string;
  editorial_image_alt: string;
  editorial_image_register_id: string;
  seo_title: string;
  seo_description: string;
  display_order: number;
  is_active: boolean;
  published_property_count?: number;
}

export interface PropertyMedia {
  id: string;
  property_id: string;
  media_type: 'image' | 'video';
  storage_bucket: string;
  storage_path: string;
  public_url: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  caption: string;
  alt_text: string;
  is_cover: boolean;
  sort_order: number;
  created_at: string;
}

export interface PropertyAmenity {
  id: string;
  slug: string;
  name: string;
  category_group: string;
}

export interface PropertyComplianceChecklist {
  written_authority_confirmed: boolean;
  seller_identity_confirmed: boolean;
  property_info_reviewed: boolean;
  documentation_checked: boolean;
  genuine_media_confirmed: boolean;
  asking_price_approved: boolean;
  admin_approved: boolean;
}

export interface PropertyRecord extends PropertyComplianceChecklist {
  id: string;
  reference_code: string;
  slug: string;
  title: string;
  category: PropertyCategory;
  subcategory: PropertySubcategory;
  listing_type: 'sale';
  location_id: string;
  location_name?: string;
  location_slug?: string;
  location_tier_label?: string;
  seller_id: string | null;
  seller_name?: string | null;
  asking_price_ngn: number;
  status: PropertyStatus;
  availability_note: string;
  summary: string;
  description: string;
  architectural_style: string;
  bedrooms: number | null;
  bathrooms: number | null;
  toilets: number | null;
  parking_spaces: number | null;
  land_area_sqm: number | null;
  building_area_sqm: number | null;
  display_location_label: string;
  published_address: string | null;
  publish_exact_address_authorised: boolean;
  video_tour_url: string | null;
  specifications: Record<string, string>;
  is_featured: boolean;
  title_document_type: string;
  title_verified: boolean;
  approved_by: string | null;
  approved_at: string | null;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  media: PropertyMedia[];
  amenities: PropertyAmenity[];
  private_record?: {
    confidential_exact_address: string;
    owner_address_disclosure_authorised: boolean;
    company_address_disclosure_approved: boolean;
    due_diligence_notes: string;
    title_verification_evidence: string;
  };
}

export interface BuyerEnquiryRecord {
  id: string;
  reference_code: string;
  full_name: string;
  email: string;
  phone: string;
  preferred_contact_method: PreferredContactMethod;
  property_category: string;
  preferred_locations: string[];
  min_budget_ngn: number | null;
  max_budget_ngn: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  land_size_sqm: number | null;
  building_size_sqm: number | null;
  preferred_amenities: string[];
  architectural_preferences: string;
  additional_requirements: string;
  timeline: BuyerTimeline;
  ideal_property_brief: string;
  privacy_consent: boolean;
  source_property_id: string | null;
  source_property_title?: string | null;
  pipeline_stage: BuyerPipelineStage;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SellerRecord {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  preferred_contact_method: PreferredContactMethod;
  ownership_status: string;
  identity_verified: boolean;
  identity_verified_at: string | null;
  verification_notes: string;
  pipeline_stage: SellerPipelineStage;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SellerEnquiryRecord {
  id: string;
  reference_code: string;
  seller_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  property_category: string;
  property_location: string;
  approximate_address: string;
  asking_price_ngn: number | null;
  property_description: string;
  ownership_status: string;
  preferred_contact_method: PreferredContactMethod;
  supporting_information: string;
  consent_to_contact: boolean;
  pipeline_stage: SellerPipelineStage;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  related_property_id: string | null;
  related_property_title?: string | null;
  documents?: SellerDocumentRecord[];
  created_at: string;
  updated_at: string;
}

export interface SellerMandateRecord {
  id: string;
  reference_code: string;
  seller_id: string;
  seller_name?: string;
  property_id: string | null;
  property_title?: string | null;
  mandate_status: MandateStatus;
  agreed_commission_percentage: number;
  deposit_trigger_percentage: number;
  mandate_start_date: string | null;
  mandate_expiry_date: string | null;
  requires_legal_review: boolean;
  legal_review_completed: boolean;
  signed_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SellerDocumentRecord {
  id: string;
  seller_id: string | null;
  seller_enquiry_id: string | null;
  seller_mandate_id: string | null;
  property_id: string | null;
  document_type: SellerDocumentType;
  file_name: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}

export interface CrmNoteRecord {
  id: string;
  entity_type: string;
  entity_id: string;
  author_id: string | null;
  author_name: string;
  note: string;
  created_at: string;
}

export interface CrmActivityRecord {
  id: string;
  entity_type: string;
  entity_id: string;
  actor_id: string | null;
  actor_name: string;
  activity_type: string;
  summary: string;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface InspectionRecord {
  id: string;
  reference_code: string;
  property_id: string;
  property_title?: string;
  property_reference?: string;
  buyer_enquiry_id: string | null;
  buyer_reference?: string | null;
  client_name: string;
  client_email: string;
  client_phone: string;
  scheduled_at: string;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  status: InspectionStatus;
  attendance_status: AttendanceStatus;
  inspection_notes: string;
  next_steps: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionDepositRecord {
  id: string;
  transaction_id: string;
  amount_ngn: number;
  received_by_seller_date: string;
  evidence_type: DepositEvidenceType;
  evidence_reference: string;
  evidence_document_id: string | null;
  admin_verified: boolean;
  verified_by: string | null;
  verified_by_name?: string | null;
  verified_at: string | null;
  notes: string;
  created_at: string;
}

export interface CommissionInvoiceRecord {
  id: string;
  invoice_number: string;
  transaction_id: string;
  amount_ngn: number;
  issued_date: string;
  due_date: string | null;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'void';
  notes: string;
  created_at: string;
}

export interface CommissionPaymentRecord {
  id: string;
  transaction_id: string;
  invoice_id: string | null;
  amount_paid_ngn: number;
  payment_date: string;
  payment_reference: string;
  operating_expense_allocation_ngn: number;
  tax_provision_allocation_ngn: number;
  company_reserve_allocation_ngn: number;
  notes: string;
  created_at: string;
}

export interface TransactionRecord {
  id: string;
  reference_code: string;
  property_id: string;
  property_title?: string;
  property_reference?: string;
  seller_id: string | null;
  buyer_enquiry_id: string | null;
  seller_name: string;
  buyer_name: string;
  agreed_price_ngn: number;
  offer_date: string | null;
  agreement_date: string | null;
  commission_percentage: number;
  calculated_commission_ngn: number;
  deposit_threshold_percentage: number;
  deposit_threshold_ngn: number;
  verified_deposit_received_ngn: number;
  latest_deposit_received_date: string | null;
  deposit_threshold_met: boolean;
  threshold_reached_date: string | null;
  commission_due_status: CommissionDueStatus;
  commission_due_confirmed_by: string | null;
  commission_due_confirmed_by_name?: string | null;
  commission_due_confirmed_at: string | null;
  commission_invoice_reference: string | null;
  commission_payment_status: CommissionPaymentStatus;
  commission_paid_ngn: number;
  outstanding_commission_ngn: number;
  completion_status: TransactionCompletionStatus;
  notes: string;
  deposits: TransactionDepositRecord[];
  invoices: CommissionInvoiceRecord[];
  payments: CommissionPaymentRecord[];
  created_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  event_type: string;
  title: string;
  body: string;
  recipient_email: string | null;
  delivery_channel: string;
  delivery_status: 'recorded' | 'sent' | 'skipped_provider_unconfigured' | 'failed';
  related_entity_type: string | null;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_id: string | null;
  actor_email: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface DashboardOverviewMetrics {
  totalProperties: number;
  publishedProperties: number;
  draftProperties: number;
  underReviewProperties: number;
  underOfferProperties: number;
  soldProperties: number;
  newBuyerEnquiries: number;
  totalBuyerEnquiries: number;
  newSellerEnquiries: number;
  totalSellerEnquiries: number;
  upcomingInspections: number;
  activeSellerMandates: number;
  transactionsInProgress: number;
  outstandingCommissionsNgn: number;
  collectedCommissionsNgn: number;
}
