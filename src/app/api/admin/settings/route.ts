import { NextResponse, type NextRequest } from 'next/server';
import { verifyApiStaffRequest } from '@/lib/auth/session';
import { sanitizePlainText } from '@/lib/validation/schemas';
import {
  updateFounderProfileRecord,
  updateInternalBusinessSettingsRecord,
  updateSiteSettingsRecord,
} from '@/lib/db/admin-repository';

export async function PATCH(request: NextRequest) {
  const staff = await verifyApiStaffRequest(['founder', 'admin']);
  if (!staff) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid settings payload.' }, { status: 400 });
  }

  const section = String(body.section ?? '');

  try {
    if (section === 'site_settings') {
      const updated = await updateSiteSettingsRecord(staff, {
        brand_name: sanitizePlainText(String(body.brand_name ?? 'ASTRA HOMES')) || 'ASTRA HOMES',
        is_provisional_brand: Boolean(body.is_provisional_brand),
        legal_company_name: sanitizePlainText(String(body.legal_company_name ?? '')) || null,
        legal_status_disclaimer: sanitizePlainText(String(body.legal_status_disclaimer ?? '')),
        company_structure_note: sanitizePlainText(String(body.company_structure_note ?? '')),
        positioning_statement: sanitizePlainText(String(body.positioning_statement ?? '')),
        hero_eyebrow: sanitizePlainText(String(body.hero_eyebrow ?? '')),
        hero_headline: sanitizePlainText(String(body.hero_headline ?? '')),
        hero_supporting_text: sanitizePlainText(String(body.hero_supporting_text ?? '')),
        official_phone: sanitizePlainText(String(body.official_phone ?? '')) || null,
        official_email: String(body.official_email ?? '').trim().toLowerCase() || null,
        whatsapp_number: sanitizePlainText(String(body.whatsapp_number ?? '')) || null,
        office_location_label:
          sanitizePlainText(String(body.office_location_label ?? 'Lagos, Nigeria')) ||
          'Lagos, Nigeria',
        office_address: sanitizePlainText(String(body.office_address ?? '')) || null,
      });
      return NextResponse.json({ ok: true, siteSettings: updated });
    }

    if (section === 'internal_settings') {
      const rawRecipients = Array.isArray(body.notification_recipients)
        ? body.notification_recipients.map((x) => String(x).trim().toLowerCase()).filter(Boolean)
        : String(body.notification_recipients ?? '')
            .split(',')
            .map((x) => x.trim().toLowerCase())
            .filter(Boolean);

      const updated = await updateInternalBusinessSettingsRecord(staff, {
        default_commission_percentage: Number(body.default_commission_percentage ?? 10),
        deposit_trigger_percentage: Number(body.deposit_trigger_percentage ?? 30),
        commission_policy_legal_notice: sanitizePlainText(
          String(body.commission_policy_legal_notice ?? '')
        ),
        notification_recipients: rawRecipients,
        personal_data_retention_days: Math.max(30, Number(body.personal_data_retention_days ?? 730)),
      });
      return NextResponse.json({ ok: true, internalSettings: updated });
    }

    if (section === 'founder_profile') {
      const responsibilities = Array.isArray(body.responsibilities)
        ? body.responsibilities.map((x) => sanitizePlainText(String(x))).filter(Boolean)
        : String(body.responsibilities ?? '')
            .split('\n')
            .map((x) => sanitizePlainText(x))
            .filter(Boolean);

      const updated = await updateFounderProfileRecord(staff, {
        id: String(body.id ?? ''),
        full_name: sanitizePlainText(String(body.full_name ?? '')),
        legal_name_note: sanitizePlainText(String(body.legal_name_note ?? '')),
        title: sanitizePlainText(String(body.title ?? '')),
        biography: sanitizePlainText(String(body.biography ?? '')),
        responsibilities,
        portrait_url: String(body.portrait_url ?? '').trim() || null,
        portrait_initials:
          sanitizePlainText(String(body.portrait_initials ?? 'A')).slice(0, 4) || 'A',
      });
      return NextResponse.json({ ok: true, founder: updated });
    }

    return NextResponse.json({ error: 'Unknown settings section.' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save settings.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
