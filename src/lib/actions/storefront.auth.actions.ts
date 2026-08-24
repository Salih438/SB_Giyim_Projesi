'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { getActiveCartContext } from '../cart/cart-session';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  redirectTo: z.string().optional(),
});

const registerSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  confirmPassword: z.string().min(6, 'Şifre tekrarı gereklidir'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler birbiriyle eşleşmiyor',
  path: ['confirmPassword'],
});

export interface AuthActionResult {
  success: boolean;
  error?: string;
}

/**
 * Logs in a customer, triggers automatic guest-to-user cart merge, and redirects.
 */
export async function customerLoginAction(formData: FormData): Promise<AuthActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const redirectTo = (formData.get('redirectTo') as string) || '/account/orders';

  const parsed = loginSchema.safeParse({ email, password, redirectTo });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz giriş bilgileri',
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: 'E-posta veya şifre hatalı. Lütfen tekrar deneyin.',
    };
  }

  // Trigger automatic guest cart merge into user cart
  try {
    await getActiveCartContext();
  } catch {
    // Non-blocking cart merge attempt
  }

  redirect(redirectTo);
}

/**
 * Registers a new customer account.
 */
export async function customerRegisterAction(formData: FormData): Promise<AuthActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  const parsed = registerSchema.safeParse({ email, password, confirmPassword });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Geçersiz form bilgileri',
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: error.message ?? 'Kayıt sırasında bir hata oluştu',
    };
  }

  // Trigger automatic guest cart merge into user cart
  try {
    await getActiveCartContext();
  } catch {
    // Non-blocking cart merge attempt
  }

  redirect('/account/orders');
}

/**
 * Signs out the current customer and redirects to the storefront homepage.
 */
export async function customerSignOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
}
