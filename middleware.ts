import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Next.js middleware that refreshes the Supabase auth session on every request.
 *
 * This is REQUIRED by @supabase/ssr to keep the user's session alive:
 * - Reads the session token from cookies on incoming requests.
 * - Calls Supabase to refresh the token if it is close to expiry.
 * - Writes the updated token back to cookies on the outgoing response.
 *
 * Without this middleware, server-side auth checks in Server Components
 * will see stale or expired sessions.
 */
export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Write updated cookies to the request (for downstream server components)
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          // Recreate the response with the refreshed cookies
          supabaseResponse = NextResponse.next({ request });

          // Write the same cookies to the response (sent back to the browser)
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Refresh the session — MUST be called before any auth checks.
  // Do not remove this call; it is required for session continuity.
  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimisation)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     *
     * Adjust this list to add/exclude route patterns as needed.
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
