import type { CommissionDueStatus, CommissionPaymentStatus } from '@/types/domain';

export interface CommissionCalculationInput {
  agreedPriceNgn: number;
  commissionPercentage?: number;
  depositThresholdPercentage?: number;
  verifiedDeposits: Array<{
    amountNgn: number;
    receivedBySellerDate: string;
    adminVerified: boolean;
  }>;
  adminConfirmedCommissionDue: boolean;
  commissionPaymentsNgn?: number;
  hasIssuedInvoice?: boolean;
}

export interface CommissionCalculationSummary {
  agreedPriceNgn: number;
  commissionPercentage: number;
  /**
   * 10% of the final agreed property sale price (NEVER 10% of the deposit).
   * Example: ₦140,000,000 agreed price -> ₦14,000,000 company commission.
   */
  calculatedCommissionNgn: number;
  depositThresholdPercentage: number;
  /**
   * 30% of the final agreed property purchase price.
   * Example: ₦140,000,000 agreed price -> ₦42,000,000 deposit threshold.
   */
  depositThresholdNgn: number;
  verifiedDepositReceivedNgn: number;
  unverifiedDepositRecordedNgn: number;
  depositProgressRatio: number;
  remainingDepositToTriggerNgn: number;
  depositThresholdMet: boolean;
  thresholdReachedDate: string | null;
  latestVerifiedDepositDate: string | null;
  commissionDueStatus: CommissionDueStatus;
  commissionPaymentStatus: CommissionPaymentStatus;
  commissionPaidNgn: number;
  outstandingCommissionNgn: number;
}

/**
 * Implements Section 6 & Section 15 Commission and Deposit Trigger Business Rules:
 * - Company charges seller a fixed 10% (configurable internal policy) of the FINAL AGREED PROPERTY SALE PRICE.
 * - Never calculates commission as 10% of the deposit.
 * - Full 10% commission becomes eligible when the seller has ACTUALLY RECEIVED verified buyer deposit(s)
 *   >= 30% of the agreed purchase price.
 * - Unverified promises or unverified deposit entries do NOT satisfy the trigger.
 * - Even after >= 30% verified deposit is reached, administrative confirmation is required before marking
 *   commission_due_status as 'due'.
 * - Commission payment status ('unpaid' | 'invoiced' | 'partially_paid' | 'paid') is strictly independent
 *   of commission due status.
 */
export function calculateCommissionAndDepositState(
  input: CommissionCalculationInput
): CommissionCalculationSummary {
  if (!Number.isFinite(input.agreedPriceNgn) || input.agreedPriceNgn <= 0) {
    throw new Error('Agreed property sale price must be greater than zero.');
  }

  const commissionPercentage = input.commissionPercentage ?? 10;
  const depositThresholdPercentage = input.depositThresholdPercentage ?? 30;

  if (commissionPercentage <= 0 || commissionPercentage > 100) {
    throw new Error('Commission percentage must be between 0 and 100.');
  }
  if (depositThresholdPercentage <= 0 || depositThresholdPercentage > 100) {
    throw new Error('Deposit threshold percentage must be between 0 and 100.');
  }

  // Exact integer kobo arithmetic to eliminate IEEE-754 floating-point drift
  const agreedPriceKobo = Math.round(input.agreedPriceNgn * 100);
  const calculatedCommissionKobo = Math.round((agreedPriceKobo * commissionPercentage) / 100);
  const depositThresholdKobo = Math.round((agreedPriceKobo * depositThresholdPercentage) / 100);

  const sortedDeposits = [...input.verifiedDeposits].sort((a, b) =>
    a.receivedBySellerDate.localeCompare(b.receivedBySellerDate)
  );

  let verifiedDepositKobo = 0;
  let unverifiedDepositKobo = 0;
  let thresholdReachedDate: string | null = null;
  let latestVerifiedDepositDate: string | null = null;

  for (const dep of sortedDeposits) {
    if (!Number.isFinite(dep.amountNgn) || dep.amountNgn <= 0) continue;
    const depKobo = Math.round(dep.amountNgn * 100);
    if (dep.adminVerified) {
      verifiedDepositKobo += depKobo;
      latestVerifiedDepositDate = dep.receivedBySellerDate;
      if (thresholdReachedDate === null && verifiedDepositKobo >= depositThresholdKobo) {
        thresholdReachedDate = dep.receivedBySellerDate;
      }
    } else {
      unverifiedDepositKobo += depKobo;
    }
  }

  const depositThresholdMet = verifiedDepositKobo >= depositThresholdKobo;

  let commissionDueStatus: CommissionDueStatus = 'not_due';
  if (depositThresholdMet) {
    commissionDueStatus = input.adminConfirmedCommissionDue
      ? 'due'
      : 'threshold_met_pending_confirmation';
  }

  const commissionPaidKobo = Math.max(0, Math.round((input.commissionPaymentsNgn ?? 0) * 100));
  const outstandingCommissionKobo = Math.max(0, calculatedCommissionKobo - commissionPaidKobo);

  let commissionPaymentStatus: CommissionPaymentStatus = 'unpaid';
  if (commissionPaidKobo >= calculatedCommissionKobo && calculatedCommissionKobo > 0) {
    commissionPaymentStatus = 'paid';
  } else if (commissionPaidKobo > 0) {
    commissionPaymentStatus = 'partially_paid';
  } else if (input.hasIssuedInvoice) {
    commissionPaymentStatus = 'invoiced';
  }

  const remainingToTriggerKobo = Math.max(0, depositThresholdKobo - verifiedDepositKobo);

  return {
    agreedPriceNgn: agreedPriceKobo / 100,
    commissionPercentage,
    calculatedCommissionNgn: calculatedCommissionKobo / 100,
    depositThresholdPercentage,
    depositThresholdNgn: depositThresholdKobo / 100,
    verifiedDepositReceivedNgn: verifiedDepositKobo / 100,
    unverifiedDepositRecordedNgn: unverifiedDepositKobo / 100,
    depositProgressRatio:
      depositThresholdKobo > 0 ? Math.min(1, verifiedDepositKobo / depositThresholdKobo) : 0,
    remainingDepositToTriggerNgn: remainingToTriggerKobo / 100,
    depositThresholdMet,
    thresholdReachedDate,
    latestVerifiedDepositDate,
    commissionDueStatus,
    commissionPaymentStatus,
    commissionPaidNgn: commissionPaidKobo / 100,
    outstandingCommissionNgn: outstandingCommissionKobo / 100,
  };
}

export interface NetCompanyDistributionBreakdown {
  grossCollectedCommissionNgn: number;
  operatingExpensesNgn: number;
  taxProvisionNgn: number;
  companyReservesNgn: number;
  netDistributablePoolNgn: number;
}

/**
 * Implements Section 6 accounting safeguard:
 * 50/50 founder ownership does NOT automatically split gross commission.
 * Properly deducts operating expenses, taxes, and company reserves before determining
 * any distributable corporate surplus.
 */
export function calculateNetCompanyCommissionAccounting(params: {
  grossCollectedCommissionNgn: number;
  operatingExpensesNgn: number;
  taxProvisionNgn: number;
  companyReservesNgn: number;
}): NetCompanyDistributionBreakdown {
  const gross = Math.max(0, params.grossCollectedCommissionNgn);
  const expenses = Math.max(0, params.operatingExpensesNgn);
  const tax = Math.max(0, params.taxProvisionNgn);
  const reserves = Math.max(0, params.companyReservesNgn);
  const netPool = Math.max(0, gross - expenses - tax - reserves);

  return {
    grossCollectedCommissionNgn: gross,
    operatingExpensesNgn: expenses,
    taxProvisionNgn: tax,
    companyReservesNgn: reserves,
    netDistributablePoolNgn: netPool,
  };
}
