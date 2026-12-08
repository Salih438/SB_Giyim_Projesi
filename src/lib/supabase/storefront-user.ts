import { cache } from 'react';
import { createSupabaseServerClient } from './server';

/** Reads the verified Supabase user from the current cookies. */
export async function readStorefrontUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

/** Resolves the verified Supabase user once per React server render. */
export const getStorefrontUser = cache(readStorefrontUser);
