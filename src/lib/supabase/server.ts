import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Creates a Supabase client for use in Server Components, Server Actions,
 * and Route Handlers. Reads and writes auth cookies via Next.js `cookies()`.
 *
 * The cookie store is passed in at call time (not module load) so that each
 * request gets its own isolated client — required for correct SSR behavior.
 *
 * Usage: const supabase = await createSupabaseServerClient();
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // `setAll` is called from a Server Component context where cookies
            // cannot be mutated. The middleware handles token refresh instead.
          }
        },
      },
    },
  );
}

/**
 * Creates a Supabase admin client using the service-role key.
 *
 * DANGER: This client bypasses Row Level Security entirely.
 * Use ONLY in trusted server-side contexts (webhooks, admin actions).
 * Never expose this client or its key to the browser.
 */
export function createSupabaseAdminClient() {
  return createServerClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['SUPABASE_SERVICE_ROLE_KEY']!,
    {
      cookies: {
        getAll: () => [],
        setAll: () => {},
      },
    },
  );
}
