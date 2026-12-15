import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { withSystemDb } from '@/lib/db/postgres';
import {
  hashOpaqueToken,
  hashPassword,
  signTokenPayload,
  verifyPassword,
  verifySignedToken,
} from '@/lib/security/crypto';
import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/lib/security/totp';
import type { Profile, UserRole } from '@/types/domain';

export const ADMIN_SESSION_COOKIE = 'astra_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface LocalSessionClaims extends Record<string, unknown> {
  sub: string;
  email: string;
  role: UserRole;
  mfaVerified: boolean;
  mfaRequired: boolean;
  exp: number;
}

export async function getActiveStaffProfileCount(): Promise<number> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
    return count ?? 0;
  }

  return withSystemDb(async (db) => {
    const res = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public.profiles WHERE is_active = TRUE`
    );
    return Number(res.rows[0]?.count ?? '0');
  });
}

export async function getAuthenticatedProfile(): Promise<{
  profile: Profile | null;
  mfaPending: boolean;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { profile: null, mfaPending: false };
    }

    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData && aalData.nextLevel === 'aal2' && aalData.currentLevel !== 'aal2') {
      const { data: partialProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .eq('is_active', true)
        .maybeSingle();
      return {
        profile: (partialProfile as Profile | null) ?? null,
        mfaPending: true,
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    return {
      profile: (profile as Profile | null) ?? null,
      mfaPending: false,
    };
  }

  // Local Embedded PostgreSQL Auth Mode
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken) {
    return { profile: null, mfaPending: false };
  }

  const claims = verifySignedToken<LocalSessionClaims>(rawToken);
  if (!claims?.sub) {
    return { profile: null, mfaPending: false };
  }

  const profile = await withSystemDb(async (db) => {
    const res = await db.query<Profile>(
      `SELECT id, email, full_name, title, role, is_active, mfa_enabled,
              created_at::text, updated_at::text
       FROM public.profiles
       WHERE id = $1 AND is_active = TRUE`,
      [claims.sub]
    );
    return res.rows[0] ?? null;
  });

  if (!profile) {
    return { profile: null, mfaPending: false };
  }

  if (profile.mfa_enabled && !claims.mfaVerified) {
    return { profile, mfaPending: true };
  }

  return { profile, mfaPending: false };
}

export async function requireAuthenticatedStaff(allowedRoles?: UserRole[]): Promise<Profile> {
  const { profile, mfaPending } = await getAuthenticatedProfile();
  if (!profile) {
    redirect('/admin/login');
  }
  if (mfaPending) {
    redirect('/admin/login?mfa=required');
  }
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    throw new Error('Forbidden: insufficient administrative permissions for this action.');
  }
  return profile;
}

export async function verifyApiStaffRequest(allowedRoles?: UserRole[]): Promise<Profile | null> {
  const { profile, mfaPending } = await getAuthenticatedProfile();
  if (!profile || mfaPending) return null;
  if (allowedRoles && !allowedRoles.includes(profile.role)) return null;
  return profile;
}

export async function signInStaffAccount(params: {
  email: string;
  password: string;
  totpCode?: string;
}): Promise<
  | { ok: true; mfaRequired: false; profile: Profile }
  | { ok: true; mfaRequired: true }
  | { ok: false; error: string }
> {
  const normalizedEmail = params.email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });
    if (error || !data.user) {
      return { ok: false, error: 'Invalid credentials or unauthorised account.' };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (!profile) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: 'Account does not have an active Astra Homes administrator profile.',
      };
    }

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      if (params.totpCode) {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totpFactor = factors?.totp?.[0];
        if (!totpFactor) {
          return { ok: false, error: 'MFA factor could not be resolved.' };
        }
        const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
          factorId: totpFactor.id,
          code: params.totpCode,
        });
        if (verifyErr) {
          return { ok: false, error: 'Invalid 6-digit authenticator code.' };
        }
        return { ok: true, mfaRequired: false, profile: profile as Profile };
      }
      return { ok: true, mfaRequired: true };
    }

    return { ok: true, mfaRequired: false, profile: profile as Profile };
  }

  // Local Embedded PostgreSQL Auth Mode
  const found = await withSystemDb(async (db) => {
    const res = await db.query<
      Profile & {
        password_hash: string;
        totp_secret: string | null;
        totp_verified: boolean;
      }
    >(
      `SELECT p.id, p.email, p.full_name, p.title, p.role, p.is_active, p.mfa_enabled,
              p.created_at::text, p.updated_at::text,
              a.password_hash, a.totp_secret, a.totp_verified
       FROM public.profiles p
       JOIN public.local_auth_accounts a ON a.profile_id = p.id
       WHERE LOWER(p.email) = $1 AND p.is_active = TRUE`,
      [normalizedEmail]
    );
    return res.rows[0] ?? null;
  });

  if (!found || !verifyPassword(params.password, found.password_hash)) {
    return { ok: false, error: 'Invalid email address or password.' };
  }

  const requiresMfa = found.mfa_enabled && Boolean(found.totp_secret) && found.totp_verified;
  let mfaVerified = !requiresMfa;

  if (requiresMfa) {
    if (!params.totpCode) {
      // Set temporary pre-MFA cookie
      const preToken = signTokenPayload({
        sub: found.id,
        email: found.email,
        role: found.role,
        mfaVerified: false,
        mfaRequired: true,
        exp: Date.now() + 10 * 60 * 1000,
      });
      const cookieStore = await cookies();
      cookieStore.set(ADMIN_SESSION_COOKIE, preToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 600,
      });
      return { ok: true, mfaRequired: true };
    }

    if (!found.totp_secret || !verifyTotpCode(found.totp_secret, params.totpCode)) {
      return { ok: false, error: 'Invalid 6-digit authenticator verification code.' };
    }
    mfaVerified = true;
  }

  await withSystemDb(async (db) => {
    await db.query(
      `UPDATE public.local_auth_accounts SET last_sign_in_at = NOW() WHERE profile_id = $1`,
      [found.id]
    );
  });

  const sessionToken = signTokenPayload({
    sub: found.id,
    email: found.email,
    role: found.role,
    mfaVerified,
    mfaRequired: requiresMfa,
    exp: Date.now() + SESSION_TTL_MS,
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });

  return {
    ok: true,
    mfaRequired: false,
    profile: {
      id: found.id,
      email: found.email,
      full_name: found.full_name,
      title: found.title,
      role: found.role,
      is_active: found.is_active,
      mfa_enabled: found.mfa_enabled,
      created_at: found.created_at,
      updated_at: found.updated_at,
    },
  };
}

export async function signOutStaffAccount(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

/**
 * First-run local bootstrap for provisioning the TWO separate founder accounts
 * when running locally before Supabase Cloud is connected. Permanently locks once accounts exist.
 */
export async function initializeSeparateFounderAccountsLocal(params: {
  founder1Email: string;
  founder1Password: string;
  founder2Email: string;
  founder2Password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isSupabaseConfigured() || process.env.VERCEL === '1') {
    return {
      ok: false,
      error: 'In cloud production, create founder accounts directly via Supabase Auth.',
    };
  }

  const email1 = params.founder1Email.trim().toLowerCase();
  const email2 = params.founder2Email.trim().toLowerCase();

  if (email1 === email2) {
    return {
      ok: false,
      error: 'Both founders must have distinct, separate email accounts. Shared logins are prohibited.',
    };
  }
  if (params.founder1Password.length < 10 || params.founder2Password.length < 10) {
    return { ok: false, error: 'Each founder password must contain at least 10 characters.' };
  }

  return withSystemDb(async (db) => {
    const countRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public.profiles WHERE is_active = TRUE`
    );
    if (Number(countRes.rows[0]?.count ?? '0') > 0) {
      return { ok: false, error: 'Administrator accounts have already been provisioned.' };
    }

    const r1 = await db.query<{ id: string }>(
      `INSERT INTO public.profiles (email, full_name, title, role, is_active)
       VALUES ($1, 'Divine Ahaiwe Chinwendu', 'Co-Founder | Property Advisory & Client Relations', 'founder', TRUE)
       RETURNING id`,
      [email1]
    );
    const r2 = await db.query<{ id: string }>(
      `INSERT INTO public.profiles (email, full_name, title, role, is_active)
       VALUES ($1, 'Praise Godswill Sunday', 'Co-Founder | Strategy, Technology & Brand Experience', 'founder', TRUE)
       RETURNING id`,
      [email2]
    );

    await db.query(
      `INSERT INTO public.local_auth_accounts (profile_id, email, password_hash)
       VALUES ($1, $2, $3), ($4, $5, $6)`,
      [
        r1.rows[0]!.id,
        email1,
        hashPassword(params.founder1Password),
        r2.rows[0]!.id,
        email2,
        hashPassword(params.founder2Password),
      ]
    );

    return { ok: true };
  });
}

export async function initiatePasswordRecovery(email: string): Promise<{
  ok: true;
  localDevResetToken?: string;
  message: string;
}> {
  const normalized = email.trim().toLowerCase();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(normalized, {
      redirectTo: `${siteUrl}/admin/recover?step=confirm`,
    });
    return {
      ok: true,
      message:
        'If an active administrator account matches that email, a password recovery link has been dispatched.',
    };
  }

  const rawResetToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashOpaqueToken(rawResetToken);

  const matched = await withSystemDb(async (db) => {
    const res = await db.query<{ profile_id: string }>(
      `UPDATE public.local_auth_accounts
       SET recovery_token_hash = $1,
           recovery_expires_at = NOW() + INTERVAL '30 minutes'
       WHERE LOWER(email) = $2
       RETURNING profile_id`,
      [tokenHash, normalized]
    );
    return res.rows.length > 0;
  });

  return {
    ok: true,
    localDevResetToken:
      matched && !process.env.RESEND_API_KEY ? rawResetToken : undefined,
    message:
      'If an active administrator account matches that email, password recovery instructions have been generated.',
  };
}

export async function completeLocalPasswordRecovery(params: {
  email: string;
  recoveryToken: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (params.newPassword.length < 10) {
    return { ok: false, error: 'New password must be at least 10 characters.' };
  }
  const tokenHash = hashOpaqueToken(params.recoveryToken.trim());
  const normalized = params.email.trim().toLowerCase();

  return withSystemDb(async (db) => {
    const res = await db.query<{ profile_id: string }>(
      `SELECT profile_id FROM public.local_auth_accounts
       WHERE LOWER(email) = $1
         AND recovery_token_hash = $2
         AND recovery_expires_at > NOW()`,
      [normalized, tokenHash]
    );
    const account = res.rows[0];
    if (!account) {
      return { ok: false, error: 'Invalid or expired recovery token.' };
    }

    await db.query(
      `UPDATE public.local_auth_accounts
       SET password_hash = $1,
           recovery_token_hash = NULL,
           recovery_expires_at = NULL
       WHERE profile_id = $2`,
      [hashPassword(params.newPassword), account.profile_id]
    );

    return { ok: true };
  });
}

export async function beginTotpEnrollment(profile: Profile): Promise<{
  secret: string;
  otpAuthUri: string;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `${profile.full_name} Authenticator`,
    });
    if (error || !data) {
      throw new Error(error?.message ?? 'Unable to enrol MFA factor.');
    }
    return {
      secret: data.totp.secret,
      otpAuthUri: data.totp.uri,
    };
  }

  const secret = generateTotpSecret();
  await withSystemDb(async (db) => {
    await db.query(
      `UPDATE public.local_auth_accounts
       SET totp_secret = $1, totp_verified = FALSE
       WHERE profile_id = $2`,
      [secret, profile.id]
    );
  });

  return {
    secret,
    otpAuthUri: buildOtpAuthUri({ secret, accountEmail: profile.email }),
  };
}

export async function confirmTotpEnrollment(
  profile: Profile,
  code: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const pendingFactor = factors?.all?.find((f) => f.factor_type === 'totp');
    if (!pendingFactor) {
      return { ok: false, error: 'No pending TOTP factor found.' };
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: pendingFactor.id,
      code,
    });
    if (error) {
      return { ok: false, error: 'Verification code did not match.' };
    }
    await supabase.from('profiles').update({ mfa_enabled: true }).eq('id', profile.id);
    return { ok: true };
  }

  return withSystemDb(async (db) => {
    const res = await db.query<{ totp_secret: string | null }>(
      `SELECT totp_secret FROM public.local_auth_accounts WHERE profile_id = $1`,
      [profile.id]
    );
    const secret = res.rows[0]?.totp_secret;
    if (!secret || !verifyTotpCode(secret, code)) {
      return { ok: false, error: 'Invalid 6-digit authenticator code.' };
    }

    await db.query(
      `UPDATE public.local_auth_accounts SET totp_verified = TRUE WHERE profile_id = $1`,
      [profile.id]
    );
    await db.query(
      `UPDATE public.profiles SET mfa_enabled = TRUE WHERE id = $1`,
      [profile.id]
    );

    // Upgrade session cookie to mfaVerified = true
    const sessionToken = signTokenPayload({
      sub: profile.id,
      email: profile.email,
      role: profile.role,
      mfaVerified: true,
      mfaRequired: true,
      exp: Date.now() + SESSION_TTL_MS,
    });
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return { ok: true };
  });
}
