import { describe, expect, it } from 'vitest';
import {
  calculateCommissionAndDepositState,
  calculateNetCompanyCommissionAccounting,
} from '@/lib/domain/commission';
import { evaluatePublicationGate } from '@/lib/domain/publication';
import { classifyPriceSegment, formatNaira } from '@/lib/domain/format';
import { buyerEnquirySchema, validateUploadedFile } from '@/lib/validation/schemas';
import { computeTotpCode, generateTotpSecret, verifyTotpCode } from '@/lib/security/totp';

describe('Astra Homes — 10% Commission & 30% Deposit Threshold Engine', () => {
  it('calculates 10% commission on agreed sale price (never on deposit) and 30% deposit threshold', () => {
    const result = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      commissionPercentage: 10,
      depositThresholdPercentage: 30,
      verifiedDeposits: [],
      adminConfirmedCommissionDue: false,
    });

    expect(result.calculatedCommissionNgn).toBe(14_000_000);
    expect(result.depositThresholdNgn).toBe(42_000_000);
    expect(result.depositThresholdMet).toBe(false);
    expect(result.commissionDueStatus).toBe('not_due');
    expect(result.commissionPaymentStatus).toBe('unpaid');
  });

  it('keeps trigger unmet when seller receives ₦20,000,000 on a ₦140,000,000 sale', () => {
    const result = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      verifiedDeposits: [
        {
          amountNgn: 20_000_000,
          receivedBySellerDate: '2026-12-10',
          adminVerified: true,
        },
      ],
      adminConfirmedCommissionDue: true, // Even if passed true, threshold is NOT met!
    });

    expect(result.verifiedDepositReceivedNgn).toBe(20_000_000);
    expect(result.remainingDepositToTriggerNgn).toBe(22_000_000);
    expect(result.depositThresholdMet).toBe(false);
    expect(result.commissionDueStatus).toBe('not_due');
  });

  it('does NOT count unverified buyer deposit promises toward the 30% seller-receipt trigger', () => {
    const result = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      verifiedDeposits: [
        {
          amountNgn: 50_000_000,
          receivedBySellerDate: '2026-12-11',
          adminVerified: false,
        },
      ],
      adminConfirmedCommissionDue: false,
    });

    expect(result.verifiedDepositReceivedNgn).toBe(0);
    expect(result.unverifiedDepositRecordedNgn).toBe(50_000_000);
    expect(result.depositThresholdMet).toBe(false);
    expect(result.commissionDueStatus).toBe('not_due');
  });

  it('requires explicit administrative confirmation once >=30% verified deposit is reached, and keeps payment status separate', () => {
    const pendingAdminConfirm = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      verifiedDeposits: [
        { amountNgn: 20_000_000, receivedBySellerDate: '2026-12-01', adminVerified: true },
        { amountNgn: 22_000_000, receivedBySellerDate: '2026-12-12', adminVerified: true },
      ],
      adminConfirmedCommissionDue: false,
    });

    expect(pendingAdminConfirm.depositThresholdMet).toBe(true);
    expect(pendingAdminConfirm.thresholdReachedDate).toBe('2026-12-12');
    expect(pendingAdminConfirm.commissionDueStatus).toBe('threshold_met_pending_confirmation');
    expect(pendingAdminConfirm.commissionPaymentStatus).toBe('unpaid');

    const confirmedDueUnpaid = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      verifiedDeposits: [
        { amountNgn: 42_000_000, receivedBySellerDate: '2026-12-12', adminVerified: true },
      ],
      adminConfirmedCommissionDue: true,
      hasIssuedInvoice: true,
      commissionPaymentsNgn: 0,
    });

    expect(confirmedDueUnpaid.commissionDueStatus).toBe('due');
    expect(confirmedDueUnpaid.commissionPaymentStatus).toBe('invoiced');
    expect(confirmedDueUnpaid.outstandingCommissionNgn).toBe(14_000_000);

    const partiallyPaid = calculateCommissionAndDepositState({
      agreedPriceNgn: 140_000_000,
      verifiedDeposits: [
        { amountNgn: 42_000_000, receivedBySellerDate: '2026-12-12', adminVerified: true },
      ],
      adminConfirmedCommissionDue: true,
      hasIssuedInvoice: true,
      commissionPaymentsNgn: 6_000_000,
    });

    expect(partiallyPaid.commissionDueStatus).toBe('due');
    expect(partiallyPaid.commissionPaymentStatus).toBe('partially_paid');
    expect(partiallyPaid.outstandingCommissionNgn).toBe(8_000_000);
  });

  it('separates corporate expenses, taxes, and reserves from net distributable surplus', () => {
    const accounting = calculateNetCompanyCommissionAccounting({
      grossCollectedCommissionNgn: 14_000_000,
      operatingExpensesNgn: 1_500_000,
      taxProvisionNgn: 2_100_000,
      companyReservesNgn: 2_400_000,
    });

    expect(accounting.netDistributablePoolNgn).toBe(8_000_000);
  });
});

describe('Astra Homes — 7-Point Property Publication Gate & Currency Rules', () => {
  it('blocks publishing unless all 7 compliance checks and genuine uploaded media exist', () => {
    const blocked = evaluatePublicationGate({
      written_authority_confirmed: true,
      seller_identity_confirmed: true,
      property_info_reviewed: true,
      documentation_checked: true,
      genuine_media_confirmed: true,
      asking_price_approved: true,
      admin_approved: false,
      askingPriceNgn: 350_000_000,
      mediaCount: 0,
    });

    expect(blocked.canPublish).toBe(false);
    expect(blocked.missingRequirements.length).toBe(2);

    const approved = evaluatePublicationGate({
      written_authority_confirmed: true,
      seller_identity_confirmed: true,
      property_info_reviewed: true,
      documentation_checked: true,
      genuine_media_confirmed: true,
      asking_price_approved: true,
      admin_approved: true,
      askingPriceNgn: 350_000_000,
      mediaCount: 3,
    });

    expect(approved.canPublish).toBe(true);
    expect(approved.missingRequirements).toEqual([]);
  });

  it('formats Nigerian Naira and classifies market pricing segments accurately', () => {
    expect(formatNaira(140_000_000)).toBe('₦140,000,000');
    expect(classifyPriceSegment(140_000_000)?.key).toBe('upper_middle');
    expect(classifyPriceSegment(250_000_000)?.key).toBe('premium');
    expect(classifyPriceSegment(750_000_000)?.key).toBe('luxury');
    expect(classifyPriceSegment(1_500_000_000)?.key).toBe('ultra_luxury');
  });

  it('validates buyer enquiries, file upload MIME/sizes, and TOTP MFA codes', () => {
    const parsed = buyerEnquirySchema.safeParse({
      full_name: 'Adetola Adeyemi',
      email: 'adetola@example.com',
      phone: '+2348031234567',
      preferred_contact_method: 'whatsapp',
      property_category: 'Residential Property',
      preferred_locations: ['Old Ikoyi', 'Banana Island'],
      min_budget_ngn: 500_000_000,
      max_budget_ngn: 900_000_000,
      timeline: 'within_3_months',
      privacy_consent: true,
    });
    expect(parsed.success).toBe(true);

    const badUpload = validateUploadedFile({
      fileName: 'exploit.exe',
      mimeType: 'application/x-msdownload',
      sizeBytes: 2048,
      purpose: 'property_media',
    });
    expect(badUpload.valid).toBe(false);

    const secret = generateTotpSecret();
    const code = computeTotpCode(secret, 1_700_000_000_000);
    expect(verifyTotpCode(secret, code, 1_700_000_005_000)).toBe(true);
    expect(verifyTotpCode(secret, '000000', 1_700_000_005_000)).toBe(code === '000000');
  });
});
