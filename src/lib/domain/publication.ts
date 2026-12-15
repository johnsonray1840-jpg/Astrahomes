import type { PropertyComplianceChecklist, PropertyStatus } from '@/types/domain';

export interface PublicationValidationInput extends PropertyComplianceChecklist {
  askingPriceNgn: number;
  mediaCount: number;
  hasSignedOrActiveMandate?: boolean;
}

export interface PublicationGateResult {
  canPublish: boolean;
  missingRequirements: string[];
}

/**
 * Enforces Section 11 Property Publication Workflow rules:
 * Publishing MUST require:
 * 1. Written authority to market the property.
 * 2. Seller or authorised representative identity confirmation.
 * 3. Property information review.
 * 4. Supporting documentation checks.
 * 5. Genuine property imagery (both explicit confirmation AND >= 1 uploaded media asset).
 * 6. Approved asking price.
 * 7. Administrative approval.
 */
export function evaluatePublicationGate(input: PublicationValidationInput): PublicationGateResult {
  const missing: string[] = [];

  if (!input.written_authority_confirmed) {
    missing.push('Written authority from the property owner or authorised representative is required.');
  }
  if (!input.seller_identity_confirmed) {
    missing.push('Seller or authorised representative identity confirmation is required.');
  }
  if (!input.property_info_reviewed) {
    missing.push('Property specifications and material statements must be reviewed.');
  }
  if (!input.documentation_checked) {
    missing.push('Supporting ownership and property documentation check is required.');
  }
  if (!input.genuine_media_confirmed || input.mediaCount < 1) {
    missing.push('At least one genuine property photograph must be uploaded and confirmed (stock imagery is prohibited).');
  }
  if (!input.asking_price_approved || !(input.askingPriceNgn > 0)) {
    missing.push('Approved asking price greater than ₦0 is required.');
  }
  if (!input.admin_approved) {
    missing.push('Administrative publication approval is required.');
  }

  return {
    canPublish: missing.length === 0,
    missingRequirements: missing,
  };
}

const ALLOWED_STATUS_TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  draft: ['draft', 'due_diligence', 'withdrawn'],
  due_diligence: ['draft', 'due_diligence', 'approved', 'withdrawn'],
  approved: ['due_diligence', 'approved', 'published', 'withdrawn'],
  published: ['approved', 'published', 'under_offer', 'sold', 'withdrawn'],
  under_offer: ['published', 'under_offer', 'sold', 'withdrawn'],
  sold: ['sold'],
  withdrawn: ['draft', 'due_diligence', 'withdrawn'],
};

export function canTransitionPropertyStatus(
  fromStatus: PropertyStatus,
  toStatus: PropertyStatus
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}
