'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { getActiveCartContext } from '../cart/cart-session';
import {
  customerLoginSchema,
  customerRegisterSchema,
  forgotPasswordSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from '../validations/auth.validation';
import { checkRateLimitAsync, RATE_LIMIT_UNAVAILABLE } from '../security/rate-limiter';
import { redirect } from 'next/navigation';
import { safeRedirectPath } from '../security/redirect';
import { getAuthOrigin } from '../site-origin';
import { headers } from 'next/headers';

export interface AuthActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  requireVerification?: boolean;
}

async function authOriginForRequest() {
  const host = process.env.VERCEL_ENV === 'preview' ? (await headers()).get('host') : null;
  return getAuthOrigin(host ?? undefined);
}

/**
 * Logs in a customer, triggers automatic guest-to-user cart merge, and redirects.
 */
export async function customerLoginAction(formData: FormData): Promise<AuthActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const redirectTo = (formData.get('redirectTo') as string) || '/account/orders';

  const parsed = customerLoginSchema.safeParse({ email, password, redirectTo });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz giriş bilgileri',
    };
  }

  // Rate Limiting: max 10 attempts per minute per email
  const rateCheck = await checkRateLimitAsync(`login:${parsed.data.email.toLowerCase()}`, 10, 60000);
  if (!rateCheck.success) {
    return {
      success: false,
      error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla giriş denemesi yapıldı. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // If email is not confirmed, provide a clear message without leaking passwords
    if (error.message.toLowerCase().includes('email not confirmed')) {
      return {
        success: false,
        error: 'E-posta adresiniz henüz doğrulanmamış. Lütfen gelen kutunuzdaki onay bağlantısını kontrol edin.',
      };
    }

    return {
      success: false,
      error: 'E-posta veya şifre hatalı. Lütfen tekrar deneyin.',
    };
  }

  // Trigger automatic guest cart merge into user cart
  try {
    await getActiveCartContext({ createGuestCookie: true });
  } catch {
    console.warn('[Auth] Guest cart could not be merged');
  }

  redirect(safeRedirectPath(redirectTo, '/account/orders'));
}

/**
 * Registers a new customer account.
 * Handles both instant-session signup and email verification confirmation flows.
 */
export async function customerRegisterAction(formData: FormData): Promise<AuthActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  const parsed = customerRegisterSchema.safeParse({ email, password, confirmPassword });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz form bilgileri',
    };
  }

  // Rate Limiting: max 5 registration attempts per minute per email
  const rateCheck = await checkRateLimitAsync(`register:${parsed.data.email.toLowerCase()}`, 5, 60000);
  if (!rateCheck.success) {
    return {
      success: false,
      error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla kayıt denemesi yapıldı. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = await authOriginForRequest();
  if (!appUrl) return { success: false, error: RATE_LIMIT_UNAVAILABLE };

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/account/orders`,
    },
  });

  if (error && error.code !== 'user_already_exists' && error.code !== 'email_exists') {
    return {
      success: false,
      error: 'Kayıt sırasında bir hata oluştu. Bilgilerinizi kontrol edip tekrar deneyin.',
    };
  }

  // Use the same response for new and already registered addresses without an active session.
  if (!data.session) {
    return {
      success: true,
      requireVerification: true,
      message: 'Kayıt talebi alındı. Devam etmek için e-posta kutunuzu kontrol edin.',
    };
  }

  // If session is active immediately (email confirmation disabled in Supabase)
  try {
    await getActiveCartContext({ createGuestCookie: true });
  } catch {
    console.warn('[Auth] Guest cart could not be merged');
  }

  redirect('/account/orders');
}

/**
 * Initiates the password recovery flow via Supabase Auth.
 * Never confirms or denies the existence of an account to prevent user enumeration attacks.
 */
export async function customerForgotPasswordAction(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get('email') as string;

  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz e-posta adresi',
    };
  }

  // Rate Limiting: max 3 recovery requests per 5 minutes per email
  const rateCheck = await checkRateLimitAsync(`forgot:${parsed.data.email.toLowerCase()}`, 3, 300000);
  if (!rateCheck.success) {
    return {
      success: false,
      error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla şifre sıfırlama talebi gönderildi. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
    };
  }


  const supabase = await createSupabaseServerClient();
  const appUrl = await authOriginForRequest();
  if (!appUrl) return { success: false, error: RATE_LIMIT_UNAVAILABLE };

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback?next=/account/reset-password`,
  });

  // Log error for internal debugging if needed, but always return generic success to user
  if (error) {
    console.warn('[Auth] Password reset email could not be requested');
  }

  return {
    success: true,
    message: 'Şifre sıfırlama talebiniz alındı. Eğer bu e-posta adresi sistemimizde kayıtlı ise, sıfırlama bağlantısı gönderilmiştir.',
  };
}


/**
 * Updates the password for the currently authenticated user (or recovery session).
 */
export async function customerUpdatePasswordAction(formData: FormData): Promise<AuthActionResult> {
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  const parsed = updatePasswordSchema.safeParse({ password, confirmPassword });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz şifre bilgileri',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      success: false,
      error: 'Oturumunuzun süresi dolmuş veya geçersiz. Lütfen tekrar giriş yapın.',
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateError) {
    return {
      success: false,
      error: updateError.message ?? 'Şifre güncellenirken bir hata oluştu',
    };
  }

  return {
    success: true,
    message: 'Şifreniz başarıyla güncellendi.',
  };
}

/**
 * Updates customer profile metadata and fashion preferences in Supabase Auth user_metadata.
 */
export async function customerUpdateProfileAction(formData: FormData): Promise<AuthActionResult> {
  const fullName = (formData.get('fullName') as string) || undefined;
  const phone = (formData.get('phone') as string) || undefined;
  const birthDate = (formData.get('birthDate') as string) || undefined;
  const gender = (formData.get('gender') as 'MALE' | 'FEMALE' | 'UNSPECIFIED') || undefined;
  const topSize = (formData.get('topSize') as 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL') || undefined;
  const bottomSize = (formData.get('bottomSize') as string) || undefined;
  const shoeSize = (formData.get('shoeSize') as string) || undefined;
  const consentEmail = formData.get('consentEmail') === 'on' || formData.get('consentEmail') === 'true';
  const consentSms = formData.get('consentSms') === 'on' || formData.get('consentSms') === 'true';

  const parsed = updateProfileSchema.safeParse({
    fullName,
    phone,
    birthDate,
    gender,
    topSize,
    bottomSize,
    shoeSize,
    consentEmail,
    consentSms,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz profil bilgileri',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      success: false,
      error: 'Oturumunuzun süresi dolmuş. Lütfen tekrar giriş yapın.',
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    data: {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      birth_date: parsed.data.birthDate,
      gender: parsed.data.gender,
      top_size: parsed.data.topSize,
      bottom_size: parsed.data.bottomSize,
      shoe_size: parsed.data.shoeSize,
      consent_email: parsed.data.consentEmail,
      consent_sms: parsed.data.consentSms,
    },
  });

  if (updateError) {
    return {
      success: false,
      error: updateError.message ?? 'Profil güncellenirken bir hata oluştu',
    };
  }

  return {
    success: true,
    message: 'Profil ve beden tercihleriniz başarıyla güncellendi.',
  };
}


/**
 * Signs out the current customer and redirects to the storefront homepage.
 */
export async function customerSignOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
}
