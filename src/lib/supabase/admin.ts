import { createClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase service-role client.
 * NEVER import this module into Client Components.
 */
export function createSupabaseServiceClient() {
  if (typeof window !== 'undefined') {
    throw new Error('SECURITY VIOLATION: Service-role client cannot be instantiated in browser.');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new Error(
      'Supabase service client requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
