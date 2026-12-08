import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';
import { safeRedirectPath } from '@/lib/security/redirect';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { getAuthOrigin } from '@/lib/site-origin';
import { z } from 'zod';

export const dynamic = 'force-dynamic';
const authCode = z.string().min(1).max(512);

/**
 * Supabase Auth Callback Route Handler.
 * Exchanges the PKCE authorization code for an active session cookie.
 * Used for email confirmation, magic links, and password recovery redirects.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = authCode.safeParse(requestUrl.searchParams.get('code'));
  const next = requestUrl.searchParams.get('next') ?? '/account/orders';
  const origin = getAuthOrigin(requestUrl.host);
  if (!origin) return new NextResponse('Doğrulama işlemi şu anda kullanılamıyor.', { status: 503 });

  if (code.success && !requestUrl.searchParams.has('error')) {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code.data);

    if (!exchangeError) {
      try {
        await getActiveCartContext({ createGuestCookie: true });
      } catch (error: unknown) {
        console.error('[Auth Callback] Could not merge guest cart', error instanceof Error ? error.name : 'Unknown error');
      }
      // Clean redirect to the designated post-auth route
      const destination = safeRedirectPath(next, '/account/orders');
      return NextResponse.redirect(new URL(destination, origin));
    }

    console.warn('[Auth Callback] Session exchange rejected');
  }

  // If no code was provided or code exchange failed (e.g. link expired or already used)
  const loginUrl = new URL('/login', origin);
  loginUrl.searchParams.set('error', 'Doğrulama bağlantısı geçersiz veya süresi dolmuş.');
  return NextResponse.redirect(loginUrl);
}
