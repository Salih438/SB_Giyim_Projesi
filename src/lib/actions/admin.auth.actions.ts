'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prisma } from '../db';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { redirect } from 'next/navigation';
import { adminLoginSchema } from '../validations/auth.validation';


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

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: error?.message ?? 'Invalid login credentials',
    };
  }

  // Check admin role
  const profileRepo = new PrismaProfileRepository(prisma);
  const profile = await profileRepo.getById(data.user.id);

  if (!profile || profile.role !== 'ADMIN') {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Access denied: You do not have administrator permissions.',
    };
  }

  const redirectTo = formData.get('redirect') as string | null;
  const target =
    redirectTo && redirectTo.startsWith('/admin') && !redirectTo.startsWith('/admin/login')
      ? redirectTo
      : '/admin';

  redirect(target);
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
