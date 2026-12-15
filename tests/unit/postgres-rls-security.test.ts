import { describe, expect, it } from 'vitest';
import {
  createIsolatedTestPg,
  withAnonRls,
  withAuthenticatedRls,
} from '@/lib/db/postgres';

describe('Astra Homes — PostgreSQL Schema Invariants & Row Level Security (RLS)', () => {
  it('seeds all 16 Lagos locations, 2 equal-ownership founders, and zero fabricated listings', async () => {
    const pg = await createIsolatedTestPg();

    const result = await withAnonRls(async (db) => {
      const locs = await db.query(`SELECT slug, market_tier FROM public.locations`);
      const founders = await db.query(
        `SELECT full_name, ownership_percentage FROM public.founder_profiles ORDER BY display_order ASC`
      );
      const props = await db.query(`SELECT id FROM public.properties`);
      return {
        locationCount: locs.rows.length,
        founders: founders.rows,
        propertyCount: props.rows.length,
      };
    }, pg);

    expect(result.locationCount).toBe(16);
    expect(result.founders).toHaveLength(2);
    expect(result.founders[0]?.full_name).toBe('Divine Ahaiwe Chinwendu');
    expect(Number(result.founders[0]?.ownership_percentage)).toBe(50);
    expect(result.founders[1]?.full_name).toBe('Praise Godswill Sunday');
    expect(Number(result.founders[1]?.ownership_percentage)).toBe(50);
    expect(result.propertyCount).toBe(0);
    await pg.close();
  });

  it('enforces RLS so anon only sees published properties and is blocked from all private CRM/transaction tables', async () => {
    const pg = await createIsolatedTestPg();

    // Create founder profile as superuser
    const founderRes = await pg.query<{ id: string }>(
      `INSERT INTO public.profiles (email, full_name, title, role, is_active)
       VALUES ('divine@astrahomes.test', 'Divine', 'Co-Founder', 'founder', TRUE)
       RETURNING id`
    );
    const founderId = founderRes.rows[0]!.id;

    const locRes = await pg.query<{ id: string }>(
      `SELECT id FROM public.locations WHERE slug = 'old-ikoyi' LIMIT 1`
    );
    const locationId = locRes.rows[0]!.id;

    // As authenticated founder, create 1 draft property, 1 published property, and 1 buyer enquiry
    await withAuthenticatedRls(
      founderId,
      async (db) => {
        await db.query(
          `INSERT INTO public.properties (
            reference_code, slug, title, category, subcategory, location_id,
            asking_price_ngn, status, description
          ) VALUES (
            'AH-PRP-DRAFT1', 'draft-ikoyi-residence', 'Draft Ikoyi Residence',
            'residential', 'detached_duplex', $1, 450000000, 'draft', 'Verified draft description.'
          )`,
          [locationId]
        );

        const pubRes = await db.query<{ id: string }>(
          `INSERT INTO public.properties (
            reference_code, slug, title, category, subcategory, location_id,
            asking_price_ngn, status, description,
            written_authority_confirmed, seller_identity_confirmed, property_info_reviewed,
            documentation_checked, genuine_media_confirmed, asking_price_approved, admin_approved
          ) VALUES (
            'AH-PRP-PUB1', 'published-ikoyi-mansion', 'Published Ikoyi Mansion',
            'residential', 'luxury_detached_mansion', $1, 950000000, 'published',
            'Verified published description.',
            TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE
          ) RETURNING id`,
          [locationId]
        );

        await db.query(
          `INSERT INTO public.property_private_records (property_id, confidential_exact_address)
           VALUES ($1, 'Confidential Plot 14, Old Ikoyi')`,
          [pubRes.rows[0]!.id]
        );

        await db.query(
          `INSERT INTO public.buyer_enquiries (
            reference_code, full_name, email, phone, preferred_contact_method,
            property_category, preferred_locations, timeline, privacy_consent
          ) VALUES (
            'AH-BUY-TEST1', 'Private Buyer', 'buyer@example.com', '+2348011112222',
            'whatsapp', 'Residential', '["Old Ikoyi"]'::jsonb, 'immediately', TRUE
          )`
        );
      },
      pg
    );

    // Verify anon can ONLY see the published property
    const anonVisibleProps = await withAnonRls(async (db) => {
      const res = await db.query<{ slug: string }>(`SELECT slug FROM public.properties`);
      return res.rows.map((r) => r.slug);
    }, pg);
    expect(anonVisibleProps).toEqual(['published-ikoyi-mansion']);

    // Verify anon is completely denied access to private tables
    await expect(
      withAnonRls(async (db) => {
        await db.query(`SELECT * FROM public.buyer_enquiries`);
      }, pg)
    ).rejects.toThrow();

    await expect(
      withAnonRls(async (db) => {
        await db.query(`SELECT * FROM public.property_private_records`);
      }, pg)
    ).rejects.toThrow();

    await expect(
      withAnonRls(async (db) => {
        await db.query(`SELECT * FROM public.internal_business_settings`);
      }, pg)
    ).rejects.toThrow();

    await expect(
      withAnonRls(async (db) => {
        await db.query(`SELECT * FROM public.transactions`);
      }, pg)
    ).rejects.toThrow();

    // Verify PostgreSQL CHECK constraint rejects publishing an unapproved property at SQL level
    await expect(
      withAuthenticatedRls(
        founderId,
        async (db) => {
          await db.query(
            `UPDATE public.properties SET status = 'published' WHERE reference_code = 'AH-PRP-DRAFT1'`
          );
        },
        pg
      )
    ).rejects.toThrow();

    await pg.close();
  });
});
