import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';
import { safeRedirectPath } from '@/lib/security/redirect';
import { getActiveCartContext } from '@/lib/cart/cart-session';

export const dynamic = 'force-dynamic';

/**
 * Supabase Auth Callback Route Handler.
 * Exchanges the PKCE authorization code for an active session cookie.
 * Used for email confirmation, magic links, and password recovery redirects.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next') ?? '/account/orders';
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');

  if (error) {
    console.error('[Auth Callback] Error from Supabase:', error, errorDescription);
    const loginUrl = new URL('/login', requestUrl.origin);
    loginUrl.searchParams.set('error', errorDescription ?? 'Doğrulama işlemi başarısız oldu.');
    return NextResponse.redirect(loginUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError) {
      try {
        await getActiveCartContext({ createGuestCookie: true });
      } catch (error: unknown) {
        console.error('[Auth Callback] Could not merge guest cart', error instanceof Error ? error.name : 'Unknown error');
      }
      // Clean redirect to the designated post-auth route
      const destination = safeRedirectPath(next, '/account/orders');
      return NextResponse.redirect(new URL(destination, requestUrl.origin));
    }

    console.error('[Auth Callback] exchangeCodeForSession failed:', exchangeError.message);
  }

  // If no code was provided or code exchange failed (e.g. link expired or already used)
  const loginUrl = new URL('/login', requestUrl.origin);
  loginUrl.searchParams.set('error', 'Doğrulama bağlantısı geçersiz veya süresi dolmuş.');
  return NextResponse.redirect(loginUrl);
}
