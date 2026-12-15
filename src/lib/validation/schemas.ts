import { z } from 'zod';

/**
 * Strips control characters, HTML script/tag injections, and excess whitespace.
 */
export function sanitizePlainText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .trim();
}

const cleanString = (minLen: number, maxLen: number, label: string) =>
  z
    .string({ required_error: `${label} is required.` })
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(minLen, `${label} must be at least ${minLen} characters.`)
        .max(maxLen, `${label} must not exceed ${maxLen} characters.`)
    );

const optionalCleanString = (maxLen: number) =>
  z
    .string()
    .optional()
    .default('')
    .transform((v) => sanitizePlainText(v ?? '').slice(0, maxLen));

const optionalNullableNumber = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₦,\s]/g, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? val : parsed;
  }
  return val;
}, z.number().nonnegative('Value cannot be negative.').nullable());

const positiveNairaAmount = (label: string) =>
  z.preprocess(
    (val) => {
      if (typeof val === 'string') {
        const cleaned = val.replace(/[₦,\s]/g, '');
        return cleaned ? Number(cleaned) : NaN;
      }
      return val;
    },
    z
      .number({ invalid_type_error: `${label} must be a valid number in Naira.` })
      .positive(`${label} must be greater than ₦0.`)
      .max(500_000_000_000, `${label} exceeds permissible range.`)
  );

export const nigerianPhoneSchema = z
  .string({ required_error: 'Telephone number is required.' })
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .refine(
    (v) => /^(\+?234|0)[789][01]\d{8}$/.test(v) || /^\+?[1-9]\d{7,14}$/.test(v),
    'Enter a valid Nigerian telephone number (e.g. +2348012345678 or 08012345678).'
  );

// 1. PRIVATE BUYER ENQUIRY SCHEMA (Section 10)
export const buyerEnquirySchema = z
  .object({
    full_name: cleanString(2, 120, 'Full name'),
    email: z
      .string({ required_error: 'Email address is required.' })
      .trim()
      .toLowerCase()
      .email('Enter a valid email address.')
      .max(160),
    phone: nigerianPhoneSchema,
    preferred_contact_method: z.enum(['whatsapp', 'phone', 'email']),
    property_category: cleanString(2, 80, 'Property category'),
    preferred_locations: z
      .array(z.string().transform(sanitizePlainText))
      .min(1, 'Select at least one preferred Lagos neighbourhood.'),
    min_budget_ngn: optionalNullableNumber,
    max_budget_ngn: optionalNullableNumber,
    bedrooms: optionalNullableNumber,
    bathrooms: optionalNullableNumber,
    land_size_sqm: optionalNullableNumber,
    building_size_sqm: optionalNullableNumber,
    preferred_amenities: z.array(z.string().transform(sanitizePlainText)).default([]),
    architectural_preferences: optionalCleanString(600),
    additional_requirements: optionalCleanString(1200),
    timeline: z.enum([
      'immediately',
      'within_30_days',
      'within_3_months',
      'within_6_months',
      'more_than_6_months',
      'still_exploring',
    ]),
    ideal_property_brief: optionalCleanString(2500),
    privacy_consent: z.literal(true, {
      errorMap: () => ({
        message: 'You must confirm consent to our Privacy Notice before submitting your brief.',
      }),
    }),
    source_property_id: z.string().uuid().nullable().optional().default(null),
    honeypot: z.string().optional().default(''),
    turnstile_token: z.string().optional().default(''),
  })
  .refine(
    (data) => {
      if (data.min_budget_ngn !== null && data.max_budget_ngn !== null) {
        return data.max_budget_ngn >= data.min_budget_ngn;
      }
      return true;
    },
    {
      message: 'Maximum budget must be equal to or greater than minimum budget.',
      path: ['max_budget_ngn'],
    }
  );

export type BuyerEnquiryInput = z.infer<typeof buyerEnquirySchema>;

// 2. SELLER / PROPERTY OWNER SUBMISSION SCHEMA (Section 9E & Section 13)
export const sellerEnquirySchema = z.object({
  full_name: cleanString(2, 120, 'Full name'),
  email: z
    .string({ required_error: 'Email address is required.' })
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(160),
  phone: nigerianPhoneSchema,
  property_category: cleanString(2, 80, 'Property category'),
  property_location: cleanString(2, 120, 'Property location'),
  approximate_address: cleanString(3, 240, 'Property address or approximate location'),
  asking_price_ngn: optionalNullableNumber,
  property_description: cleanString(15, 3000, 'Property description'),
  ownership_status: z.enum([
    'owner',
    'authorised_representative',
    'family_estate_representative',
    'corporate_owner',
    'other',
  ]),
  preferred_contact_method: z.enum(['phone', 'whatsapp', 'email']),
  supporting_information: optionalCleanString(1500),
  consent_to_contact: z.literal(true, {
    errorMap: () => ({
      message:
        'Please confirm consent to be contacted and acknowledge that written mandate & due diligence precede publication.',
    }),
  }),
  honeypot: z.string().optional().default(''),
  turnstile_token: z.string().optional().default(''),
});

export type SellerEnquiryInput = z.infer<typeof sellerEnquirySchema>;

// 3. PUBLIC INSPECTION REQUEST SCHEMA
export const publicInspectionRequestSchema = z.object({
  property_id: z.string().uuid('Valid property selection is required.'),
  client_name: cleanString(2, 120, 'Full name'),
  client_email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  client_phone: nigerianPhoneSchema,
  preferred_date: z.string().min(8, 'Select a preferred inspection date and time.'),
  notes: optionalCleanString(1000),
  privacy_consent: z.literal(true, {
    errorMap: () => ({ message: 'Privacy consent is required to request a private viewing.' }),
  }),
  honeypot: z.string().optional().default(''),
});

// 4. GENERAL CONSULTATION / CONTACT FORM SCHEMA
export const contactEnquirySchema = z.object({
  full_name: cleanString(2, 120, 'Full name'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  phone: nigerianPhoneSchema,
  enquiry_topic: z.enum([
    'private_acquisition_consultation',
    'property_owner_representation',
    'commercial_advisory',
    'general_enquiry',
  ]),
  preferred_contact_method: z.enum(['whatsapp', 'phone', 'email']),
  message: cleanString(10, 2000, 'Consultation message'),
  privacy_consent: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm consent to our Privacy Notice.' }),
  }),
  honeypot: z.string().optional().default(''),
});

// 5. ADMIN PROPERTY CREATE / UPDATE SCHEMA
export const adminPropertySchema = z.object({
  title: cleanString(4, 160, 'Property title'),
  category: z.enum(['residential', 'land', 'commercial']),
  subcategory: z.enum([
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
    'investment_commercial',
  ]),
  location_id: z.string().uuid('Select a valid Lagos neighbourhood.'),
  seller_id: z.string().uuid().nullable().optional().default(null),
  asking_price_ngn: positiveNairaAmount('Asking price'),
  status: z.enum([
    'draft',
    'due_diligence',
    'approved',
    'published',
    'under_offer',
    'sold',
    'withdrawn',
  ]),
  availability_note: optionalCleanString(120),
  summary: optionalCleanString(320),
  description: cleanString(20, 6000, 'Property description'),
  architectural_style: optionalCleanString(120),
  bedrooms: optionalNullableNumber,
  bathrooms: optionalNullableNumber,
  toilets: optionalNullableNumber,
  parking_spaces: optionalNullableNumber,
  land_area_sqm: optionalNullableNumber,
  building_area_sqm: optionalNullableNumber,
  display_location_label: optionalCleanString(160),
  confidential_exact_address: optionalCleanString(300),
  owner_address_disclosure_authorised: z.boolean().default(false),
  company_address_disclosure_approved: z.boolean().default(false),
  video_tour_url: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), 'Video tour URL must start with http:// or https://'),
  specifications: z.record(z.string(), z.string()).default({}),
  amenity_ids: z.array(z.string().uuid()).default([]),
  is_featured: z.boolean().default(false),
  title_document_type: optionalCleanString(140),
  title_verified: z.boolean().default(false),
  title_verification_evidence: optionalCleanString(1000),
  due_diligence_notes: optionalCleanString(2000),
  written_authority_confirmed: z.boolean().default(false),
  seller_identity_confirmed: z.boolean().default(false),
  property_info_reviewed: z.boolean().default(false),
  documentation_checked: z.boolean().default(false),
  genuine_media_confirmed: z.boolean().default(false),
  asking_price_approved: z.boolean().default(false),
  admin_approved: z.boolean().default(false),
});

export type AdminPropertyInput = z.infer<typeof adminPropertySchema>;

// 6. ADMIN TRANSACTION & DEPOSIT SCHEMAS
export const createTransactionSchema = z.object({
  property_id: z.string().uuid('Select a property.'),
  seller_id: z.string().uuid().nullable().optional().default(null),
  buyer_enquiry_id: z.string().uuid().nullable().optional().default(null),
  seller_name: cleanString(2, 140, 'Seller name'),
  buyer_name: cleanString(2, 140, 'Buyer name'),
  agreed_price_ngn: positiveNairaAmount('Agreed property sale price'),
  offer_date: z.string().optional().nullable().default(null),
  agreement_date: z.string().optional().nullable().default(null),
  commission_percentage: z.number().min(0.5).max(50).default(10),
  deposit_threshold_percentage: z.number().min(1).max(100).default(30),
  notes: optionalCleanString(2000),
});

export const recordDepositSchema = z.object({
  transaction_id: z.string().uuid(),
  amount_ngn: positiveNairaAmount('Deposit amount received by seller'),
  received_by_seller_date: z.string().min(8, 'Date deposit received by seller is required.'),
  evidence_type: z.enum([
    'seller_written_confirmation',
    'bank_credit_advice',
    'solicitor_confirmation',
    'signed_acknowledgement_receipt',
  ]),
  evidence_reference: cleanString(3, 200, 'Receipt or confirmation reference'),
  evidence_document_id: z.string().uuid().nullable().optional().default(null),
  admin_verified: z.boolean().default(true),
  notes: optionalCleanString(1000),
});

export const issueCommissionInvoiceSchema = z.object({
  transaction_id: z.string().uuid(),
  amount_ngn: positiveNairaAmount('Invoice amount'),
  due_date: z.string().nullable().optional().default(null),
  notes: optionalCleanString(1000),
});

export const recordCommissionPaymentSchema = z.object({
  transaction_id: z.string().uuid(),
  invoice_id: z.string().uuid().nullable().optional().default(null),
  amount_paid_ngn: positiveNairaAmount('Commission payment amount'),
  payment_date: z.string().min(8, 'Payment date is required.'),
  payment_reference: cleanString(3, 180, 'Bank or payment receipt reference'),
  operating_expense_allocation_ngn: z.number().min(0).default(0),
  tax_provision_allocation_ngn: z.number().min(0).default(0),
  company_reserve_allocation_ngn: z.number().min(0).default(0),
  notes: optionalCleanString(1000),
});

// 7. SAFE FILE UPLOAD VALIDATION
export const ALLOWED_PROPERTY_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export const ALLOWED_PROPERTY_VIDEO_MIMES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const ALLOWED_PRIVATE_DOC_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB
export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_DOCUMENT_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export function validateUploadedFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  purpose: 'property_media' | 'private_document';
}): { valid: true; mediaKind: 'image' | 'video' | 'document' } | { valid: false; error: string } {
  const safeName = params.fileName.trim();
  if (!safeName || safeName.includes('..') || /[<>:"|?*\x00-\x1F]/.test(safeName)) {
    return { valid: false, error: 'Invalid file name.' };
  }
  if (params.sizeBytes <= 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }

  if (params.purpose === 'property_media') {
    if ((ALLOWED_PROPERTY_IMAGE_MIMES as readonly string[]).includes(params.mimeType)) {
      if (params.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
        return { valid: false, error: 'Property photograph exceeds the 12 MB upload limit.' };
      }
      return { valid: true, mediaKind: 'image' };
    }
    if ((ALLOWED_PROPERTY_VIDEO_MIMES as readonly string[]).includes(params.mimeType)) {
      if (params.sizeBytes > MAX_VIDEO_UPLOAD_BYTES) {
        return { valid: false, error: 'Property video tour exceeds the 50 MB upload limit.' };
      }
      return { valid: true, mediaKind: 'video' };
    }
    return {
      valid: false,
      error: 'Unsupported property media format. Accepted: JPEG, PNG, WebP, AVIF, MP4, WebM, MOV.',
    };
  }

  if ((ALLOWED_PRIVATE_DOC_MIMES as readonly string[]).includes(params.mimeType)) {
    if (params.sizeBytes > MAX_DOCUMENT_UPLOAD_BYTES) {
      return { valid: false, error: 'Supporting document exceeds the 15 MB upload limit.' };
    }
    return { valid: true, mediaKind: 'document' };
  }

  return {
    valid: false,
    error: 'Unsupported document format. Accepted: PDF, JPEG, PNG, WebP.',
  };
}
