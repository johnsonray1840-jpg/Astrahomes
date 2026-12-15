import { PRICE_SEGMENTS, PROPERTY_SUBCATEGORIES } from '@/lib/domain/constants';
import type { PriceSegmentDefinition } from '@/lib/domain/constants';
import type { PropertySubcategory } from '@/types/domain';

const ngnFormatter = new Intl.NumberFormat('en-NG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formats an integer or numeric Naira value consistently as `₦140,000,000`.
 * Uses explicit `₦` prefix so rendering is deterministic across server & browser ICU builds.
 */
export function formatNaira(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') {
    return 'Price upon private application';
  }
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) {
    return 'Price upon private application';
  }
  const rounded = Math.round(numeric);
  if (rounded < 0) {
    return `-₦${ngnFormatter.format(Math.abs(rounded))}`;
  }
  return `₦${ngnFormatter.format(rounded)}`;
}

/**
 * Formats compact Naira figures for concise badges where helpful (e.g. `₦140m`, `₦1.25bn`),
 * while preserving exact `formatNaira` for all primary prices and financial tables.
 */
export function formatCompactNaira(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  if (amount >= 1_000_000_000) {
    const billions = amount / 1_000_000_000;
    return `₦${Number.isInteger(billions) ? billions.toFixed(0) : billions.toFixed(2).replace(/\.?0+$/, '')}bn`;
  }
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    return `₦${Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1).replace(/\.0$/, '')}m`;
  }
  return formatNaira(amount);
}

export function classifyPriceSegment(askingPriceNgn: number): PriceSegmentDefinition | null {
  for (const seg of PRICE_SEGMENTS) {
    const meetsMin = askingPriceNgn >= seg.minNgn;
    const meetsMax = seg.maxExclusiveNgn === null || askingPriceNgn < seg.maxExclusiveNgn;
    if (meetsMin && meetsMax) {
      return seg;
    }
  }
  return null;
}

export function getSubcategoryLabel(sub: PropertySubcategory | string): string {
  return PROPERTY_SUBCATEGORIES.find((item) => item.value === sub)?.label ?? sub;
}

export function formatAreaSqm(sqm: number | null | undefined): string {
  if (sqm === null || sqm === undefined || !Number.isFinite(Number(sqm))) {
    return '—';
  }
  return `${ngnFormatter.format(Number(sqm))} sqm`;
}

export function formatDateDisplay(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeDisplay(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function generateReferenceCode(prefix: 'AH-PRP' | 'AH-BUY' | 'AH-SEL' | 'AH-MND' | 'AH-INS' | 'AH-TXN' | 'AH-INV' | 'AH-OFR'): string {
  const now = new Date();
  const y = String(now.getUTCFullYear()).slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function buildWhatsAppUrl(rawPhone: string | null | undefined, message: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const normalized = digits.startsWith('0') && digits.length === 11 ? `234${digits.slice(1)}` : digits;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}
