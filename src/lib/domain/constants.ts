import type {
  BuyerPipelineStage,
  BuyerTimeline,
  CommissionDueStatus,
  CommissionPaymentStatus,
  DepositEvidenceType,
  InspectionStatus,
  LocationMarketTier,
  MandateStatus,
  PriceSegmentKey,
  PropertyCategory,
  PropertyStatus,
  PropertySubcategory,
  SellerDocumentType,
  SellerPipelineStage,
  TransactionCompletionStatus,
} from '@/types/domain';

export const PROPERTY_CATEGORIES: Record<
  PropertyCategory,
  { label: string; headline: string; description: string }
> = {
  residential: {
    label: 'Residential Property',
    headline: 'Distinguished Private Residences',
    description:
      'Detached duplexes, contemporary mansions, terraced houses, townhouses, luxury apartments, and penthouses available exclusively for sale.',
  },
  land: {
    label: 'Land & Estate Plots',
    headline: 'Verified Land & Estate Plots',
    description:
      'Residential plots, gated estate parcels, and strategic commercial land in established and emerging Lagos corridors.',
  },
  commercial: {
    label: 'Commercial Property',
    headline: 'Commercial & Corporate Assets',
    description:
      'Purpose-built office buildings, commercial premises, and investment-grade commercial properties represented under written owner mandate.',
  },
};

export const PROPERTY_SUBCATEGORIES: Array<{
  value: PropertySubcategory;
  label: string;
  category: PropertyCategory;
}> = [
  { value: 'detached_duplex', label: 'Detached Duplex', category: 'residential' },
  { value: 'luxury_detached_mansion', label: 'Luxury Detached Mansion', category: 'residential' },
  { value: 'terraced_house', label: 'Terraced House', category: 'residential' },
  { value: 'townhouse', label: 'Townhouse', category: 'residential' },
  { value: 'luxury_apartment', label: 'Luxury Apartment', category: 'residential' },
  { value: 'penthouse', label: 'Penthouse', category: 'residential' },
  { value: 'residential_land', label: 'Residential Land', category: 'land' },
  { value: 'premium_estate_plot', label: 'Premium Estate Plot', category: 'land' },
  { value: 'commercial_land', label: 'Commercial Land', category: 'land' },
  { value: 'commercial_building', label: 'Commercial Building', category: 'commercial' },
  { value: 'office_building', label: 'Office Building', category: 'commercial' },
  {
    value: 'investment_commercial',
    label: 'Investment-Grade Commercial Property',
    category: 'commercial',
  },
];

export const LOCATION_TIER_METADATA: Record<
  LocationMarketTier,
  { label: string; indexLabel: string; description: string }
> = {
  ultra_premium: {
    label: 'Ultra-Premium Locations',
    indexLabel: '01 / ULTRA-PREMIUM ENCLAVES',
    description:
      'Lagos’s most secluded waterfront islands, diplomatic avenues, and master-planned coastal addresses.',
  },
  prime_lagos: {
    label: 'Prime Lagos Locations',
    indexLabel: '02 / PRIME ISLAND ADDRESSES',
    description:
      'Established residential and corporate districts at the centre of island commerce and contemporary city living.',
  },
  emerging_luxury: {
    label: 'Emerging Luxury Locations',
    indexLabel: '03 / EMERGING LUXURY CORRIDOR',
    description:
      'Growing gated residential corridors along Lekki offering contemporary family architecture and private estates.',
  },
  premium_mainland: {
    label: 'Premium Mainland Locations',
    indexLabel: '04 / MAINLAND PRESTIGE',
    description:
      'Low-density heritage estates and controlled-access residential enclaves on the Lagos Mainland.',
  },
};

export interface PriceSegmentDefinition {
  key: PriceSegmentKey;
  label: string;
  rangeLabel: string;
  minNgn: number;
  maxExclusiveNgn: number | null;
}

export const PRICE_SEGMENTS: PriceSegmentDefinition[] = [
  {
    key: 'upper_middle',
    label: 'Upper-Middle',
    rangeLabel: '₦80m to below ₦200m',
    minNgn: 80_000_000,
    maxExclusiveNgn: 200_000_000,
  },
  {
    key: 'premium',
    label: 'Premium',
    rangeLabel: '₦200m to below ₦500m',
    minNgn: 200_000_000,
    maxExclusiveNgn: 500_000_000,
  },
  {
    key: 'luxury',
    label: 'Luxury',
    rangeLabel: '₦500m to below ₦1bn',
    minNgn: 500_000_000,
    maxExclusiveNgn: 1_000_000_000,
  },
  {
    key: 'ultra_luxury',
    label: 'Ultra-Luxury',
    rangeLabel: '₦1bn and above',
    minNgn: 1_000_000_000,
    maxExclusiveNgn: null,
  },
];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  draft: 'Draft',
  due_diligence: 'Due Diligence',
  approved: 'Approved',
  published: 'Published',
  under_offer: 'Under Offer',
  sold: 'Sold',
  withdrawn: 'Withdrawn',
};

export const BUYER_PIPELINE_STAGES: Array<{ value: BuyerPipelineStage; label: string }> = [
  { value: 'new_enquiry', label: 'New Enquiry' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'property_matching', label: 'Property Matching' },
  { value: 'inspection_scheduled', label: 'Inspection Scheduled' },
  { value: 'offer_submitted', label: 'Offer Submitted' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'successful', label: 'Successful' },
  { value: 'lost_or_closed', label: 'Lost / Closed' },
];

export const SELLER_PIPELINE_STAGES: Array<{ value: SellerPipelineStage; label: string }> = [
  { value: 'new_seller_lead', label: 'New Seller Lead' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'property_information_received', label: 'Property Information Received' },
  { value: 'ownership_and_authority_review', label: 'Ownership & Authority Review' },
  { value: 'due_diligence', label: 'Due Diligence' },
  { value: 'mandate_pending', label: 'Mandate Pending' },
  { value: 'mandate_signed', label: 'Mandate Signed' },
  { value: 'property_approved', label: 'Property Approved' },
  { value: 'active_listing', label: 'Active Listing' },
  { value: 'rejected_or_closed', label: 'Rejected / Closed' },
];

export const MANDATE_STATUS_LABELS: Record<MandateStatus, string> = {
  pending: 'Mandate Pending',
  under_legal_review: 'Under Legal Review',
  signed: 'Mandate Signed',
  active: 'Active Mandate',
  expired: 'Expired',
  revoked: 'Revoked',
};

export const INSPECTION_STATUS_LABELS: Record<InspectionStatus, string> = {
  requested: 'Requested',
  scheduled: 'Scheduled',
  confirmed: 'Confirmed',
  completed: 'Completed',
  rescheduled: 'Rescheduled',
  cancelled: 'Cancelled',
};

export const BUYER_TIMELINE_LABELS: Record<BuyerTimeline, string> = {
  immediately: 'Immediately',
  within_30_days: 'Within 30 days',
  within_3_months: 'Within 3 months',
  within_6_months: 'Within 6 months',
  more_than_6_months: 'More than 6 months',
  still_exploring: 'Still exploring',
};

export const COMMISSION_DUE_STATUS_LABELS: Record<CommissionDueStatus, string> = {
  not_due: 'Not Yet Due (Below 30% Deposit Threshold)',
  threshold_met_pending_confirmation: '30% Threshold Reached — Awaiting Admin Confirmation',
  due: 'Commission Due (Confirmed)',
};

export const COMMISSION_PAYMENT_STATUS_LABELS: Record<CommissionPaymentStatus, string> = {
  unpaid: 'Unpaid',
  invoiced: 'Invoiced',
  partially_paid: 'Partially Paid',
  paid: 'Paid in Full',
};

export const TRANSACTION_COMPLETION_LABELS: Record<TransactionCompletionStatus, string> = {
  in_progress: 'In Progress',
  deposit_stage: 'Deposit Stage',
  closing: 'Closing & Documentation',
  completed: 'Completed Sale',
  cancelled: 'Cancelled',
};

export const DEPOSIT_EVIDENCE_LABELS: Record<DepositEvidenceType, string> = {
  seller_written_confirmation: 'Written Seller Receipt Confirmation',
  bank_credit_advice: 'Verified Bank Credit Advice',
  solicitor_confirmation: 'Seller Solicitor Written Confirmation',
  signed_acknowledgement_receipt: 'Signed Deposit Acknowledgement Receipt',
};

export const SELLER_DOCUMENT_TYPE_LABELS: Record<SellerDocumentType, string> = {
  ownership_title: 'Ownership / Title Document',
  identity_authority: 'Owner / Representative Identity & Authority',
  signed_mandate: 'Signed Written Seller Mandate',
  survey_or_approval: 'Survey Plan / Building Approval',
  supporting_document: 'Supporting Property Documentation',
  deposit_receipt_evidence: 'Seller Deposit Receipt Confirmation',
};

export const EDITORIAL_CATEGORY_PREVIEWS = [
  {
    index: '01 / RESIDENCES',
    kicker: 'DETACHED DUPLEXES & LUXURY MANSIONS',
    title: 'Architecture with Private Presence',
    description:
      'Composed detached residences and gated compounds across Ikoyi, Banana Island, Lekki, and Ikeja GRA.',
    imageUrl:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1500&q=85',
    imageAlt: 'Editorial architectural photograph of a contemporary detached residence with courtyard',
    registerId: 'ED-HERO-01',
    category: 'residential' as PropertyCategory,
  },
  {
    index: '02 / VERTICAL LIVING',
    kicker: 'LUXURY APARTMENTS & PENTHOUSES',
    title: 'Elevated Island Perspectives',
    description:
      'Refined single-floor apartments and duplex penthouses in Old Ikoyi, Victoria Island, and Eko Atlantic.',
    imageUrl:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Editorial interior photograph of a contemporary apartment living space',
    registerId: 'ED-INT-02',
    category: 'residential' as PropertyCategory,
  },
  {
    index: '03 / LAND HOLDINGS',
    kicker: 'RESIDENTIAL LAND & ESTATE PLOTS',
    title: 'Groundwork for Enduring Value',
    description:
      'Verified residential plots, waterfront parcels, and commercial land in established Lagos enclaves.',
    imageUrl:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Editorial landscape photograph representing open development land',
    registerId: 'ED-LAND-03',
    category: 'land' as PropertyCategory,
  },
  {
    index: '04 / TOWNHOUSES',
    kicker: 'TERRACED HOUSES & TOWNHOUSES',
    title: 'Considered Contemporary Living',
    description:
      'Thoughtfully proportioned multi-level terraces and townhouses within secure residential courts.',
    imageUrl:
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Editorial architectural photograph of contemporary terraced townhouses',
    registerId: 'ED-TOWN-04',
    category: 'residential' as PropertyCategory,
  },
  {
    index: '05 / COMMERCIAL',
    kicker: 'OFFICE & COMMERCIAL BUILDINGS',
    title: 'Built for Institutional Ambition',
    description:
      'Corporate offices, commercial buildings, and investment-grade assets in prime Lagos districts.',
    imageUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1500&q=85',
    imageAlt: 'Editorial architectural photograph of a modern glass commercial building',
    registerId: 'ED-COMM-05',
    category: 'commercial' as PropertyCategory,
  },
];
