#!/usr/bin/env node
/**
 * Astra Homes — Supabase Cloud Individual Founder Account Provisioning Script
 *
 * Usage:
 *   Ensure NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 *   ASTRA_FOUNDER_1_EMAIL, ASTRA_FOUNDER_1_INITIAL_PASSWORD,
 *   ASTRA_FOUNDER_2_EMAIL, and ASTRA_FOUNDER_2_INITIAL_PASSWORD
 *   are populated in .env.local, then run:
 *
 *   node --env-file=.env.local scripts/provision-founders.mjs
 */

import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceKey) {
  console.error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.'
  );
  process.exit(1);
}

const f1Email = process.env.ASTRA_FOUNDER_1_EMAIL?.trim().toLowerCase();
const f1Password = process.env.ASTRA_FOUNDER_1_INITIAL_PASSWORD;
const f2Email = process.env.ASTRA_FOUNDER_2_EMAIL?.trim().toLowerCase();
const f2Password = process.env.ASTRA_FOUNDER_2_INITIAL_PASSWORD;

if (!f1Email || !f1Password || !f2Email || !f2Password) {
  console.error(
    'Provide separate emails and strong initial passwords (>=10 chars) for both founders.'
  );
  process.exit(1);
}

if (f1Email === f2Email) {
  console.error('Shared logins are prohibited. Both founders must use separate email addresses.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const founders = [
  {
    email: f1Email,
    password: f1Password,
    fullName: 'Divine Ahaiwe Chinwendu',
    title: 'Co-Founder | Property Advisory & Client Relations',
  },
  {
    email: f2Email,
    password: f2Password,
    fullName: 'Praise Godswill Sunday',
    title: 'Co-Founder | Strategy, Technology & Brand Experience',
  },
];

for (const founder of founders) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: founder.email,
    password: founder.password,
    email_confirm: true,
    user_metadata: { full_name: founder.fullName },
  });

  if (error) {
    console.error(`Failed creating auth user for ${founder.email}:`, error.message);
    process.exit(1);
  }

  const userId = data.user.id;
  const { error: profileErr } = await supabase.from('profiles').upsert({
    id: userId,
    email: founder.email,
    full_name: founder.fullName,
    title: founder.title,
    role: 'founder',
    is_active: true,
  });

  if (profileErr) {
    console.error(`Failed creating profile row for ${founder.email}:`, profileErr.message);
    process.exit(1);
  }

  console.log(`Provisioned separate founder account: ${founder.fullName} <${founder.email}>`);
}

console.log(
  'Both founder accounts provisioned. Remove initial password variables from .env.local and enrol TOTP MFA in /admin/settings.'
);
