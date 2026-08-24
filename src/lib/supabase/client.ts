import { createBrowserClient } from '@supabase/ssr';

/**
 * Creates a Supabase client for use in browser (client) components.
 *
 * Uses the public anon key — safe to expose to the browser.
 * RLS policies on the database enforce access control server-side.
 *
 * Usage: const supabase = createSupabaseBrowserClient();
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!,
  );
}
