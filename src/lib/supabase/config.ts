export interface PlatformIntegrationDiagnostics {
  databaseMode: 'supabase_cloud' | 'local_embedded_postgres';
  supabaseConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  resendConfigured: boolean;
  turnstileConfigured: boolean;
}

export function getSupabasePublicKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    undefined
  );
}

export function isSupabaseConfigured(): boolean {
  if (process.env.ASTRA_TEST_BOOTSTRAP === '1') {
    return false;
  }
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && getSupabasePublicKey()
  );
}

export function isSupabaseServiceConfigured(): boolean {
  return Boolean(
    isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function getPlatformIntegrationDiagnostics(): PlatformIntegrationDiagnostics {
  const supabaseConfigured = isSupabaseConfigured();
  const supabaseServiceRoleConfigured = isSupabaseServiceConfigured();
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const turnstileConfigured = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
      process.env.TURNSTILE_SECRET_KEY?.trim()
  );

  return {
    databaseMode: supabaseConfigured ? 'supabase_cloud' : 'local_embedded_postgres',
    supabaseConfigured,
    supabaseServiceRoleConfigured,
    resendConfigured,
    turnstileConfigured,
  };
}
