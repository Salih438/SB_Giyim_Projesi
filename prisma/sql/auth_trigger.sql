-- =============================================================================
-- Auth Trigger — auto-create Profile on Supabase user signup
-- Apply via: npx prisma db execute --file prisma/sql/auth_trigger.sql --schema prisma/schema.prisma
-- Run this AFTER the Prisma migration has been applied.
--
-- This is the standard Supabase pattern for syncing auth.users with app tables.
-- When a new user signs up (via email/password, OAuth, magic link, etc.),
-- Supabase inserts a row into auth.users. The trigger below fires and creates
-- a corresponding Profile row with role = CUSTOMER.
-- =============================================================================

-- ─── Trigger Function ────────────────────────────────────────────────────────
-- SECURITY DEFINER: runs with the function owner's privileges (postgres role),
-- allowing it to INSERT into public.profiles on behalf of the new auth user.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, created_at)
  VALUES (
    new.id,
    'CUSTOMER'::"UserRole",
    now()
  );
  RETURN new;
END;
$$;

-- ─── Trigger ─────────────────────────────────────────────────────────────────
-- Fires AFTER INSERT on auth.users (Supabase's internal auth table).
-- FOR EACH ROW ensures it runs once per new user, not once per statement.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
