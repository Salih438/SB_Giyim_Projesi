'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { redirect } from 'next/navigation';
import { adminLoginSchema } from '../validations/auth.validation';
import { checkRateLimitAsync, RATE_LIMIT_UNAVAILABLE } from '../security/rate-limiter';
import { safeRedirectPath } from '../security/redirect';


export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function adminLoginAction(formData: FormData): Promise<ActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const parsed = adminLoginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid input',
    };
  }

  // Rate Limiting: max 5 login attempts per minute for admin credentials
  const rateCheck = await checkRateLimitAsync(`admin_login:${parsed.data.email.toLowerCase()}`, 5, 60000);
  if (!rateCheck.success) {
    return {
      success: false,
      error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla başarısız giriş denemesi. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: 'E-posta veya şifre hatalı.',
    };
  }

  // Check admin role
  const profileRepo = new PrismaProfileRepository(prismaAdmin);
  const profile = await profileRepo.getById(data.user.id);

  if (!profile || profile.role !== 'ADMIN') {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Access denied: You do not have administrator permissions.',
    };
  }

  const redirectTo = formData.get('redirect') as string | null;
  const target = safeRedirectPath(redirectTo, '/admin', '/admin');
  const safeAdminTarget = target === '/admin/login' || target.startsWith('/admin/login/') ? '/admin' : target;

  redirect(safeAdminTarget);
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
