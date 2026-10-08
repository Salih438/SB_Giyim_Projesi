import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { ForbiddenError } from '../errors';
import { redirect } from 'next/navigation';
import type { ProfileEntity } from '../repositories/interfaces/types';

export interface AdminAuthResult {
  userId: string;
  email?: string;
  profile: ProfileEntity;
}

/**
 * Server-side Admin Guard
 *
 * Verifies that:
 * 1. The incoming request has a valid Supabase Auth session.
 * 2. The user's Profile record has `role === 'ADMIN'`.
 *
 * Redirects to /admin/login if not authenticated, or throws ForbiddenError (403) if role is insufficient.
 */
export async function requireAdminUser(): Promise<AdminAuthResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/admin/login');
  }

  const profileRepo = new PrismaProfileRepository(prismaAdmin);
  const profile = await profileRepo.getById(user.id);

  if (!profile) {
    redirect('/admin/login?error=no_profile');
  }

  if (profile.role !== 'ADMIN') {
    throw new ForbiddenError('Administrator privileges required.');
  }

  return {
    userId: user.id,
    email: user.email,
    profile,
  };
}
