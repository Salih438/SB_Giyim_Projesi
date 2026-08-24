'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prisma } from '../db';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function adminLoginAction(formData: FormData): Promise<ActionResult | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const parsed = loginSchema.safeParse({ email, password });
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

  redirect('/admin');
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
