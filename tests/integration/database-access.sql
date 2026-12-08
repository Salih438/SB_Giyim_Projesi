-- Verify the Auth trigger and application roles using rollback-only synthetic rows.
BEGIN;

CREATE ROLE sb_giyim_fixture_app LOGIN IN ROLE sb_giyim_runtime;
CREATE ROLE sb_giyim_fixture_auth NOLOGIN;
GRANT USAGE ON SCHEMA auth TO sb_giyim_fixture_auth;
GRANT INSERT ON TABLE auth.users TO sb_giyim_fixture_auth;

-- The local Supabase Auth table enables RLS. This policy is rolled back with the fixtures.
CREATE POLICY sb_giyim_fixture_auth_insert ON auth.users
  FOR INSERT TO sb_giyim_fixture_auth WITH CHECK (id IN (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003'
  ));

SET LOCAL ROLE sb_giyim_fixture_auth;
INSERT INTO auth.users (id) VALUES
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003');
RESET ROLE;

UPDATE public.profiles SET role = 'ADMIN'
WHERE id = '10000000-0000-4000-8000-000000000003';

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  account uuid;
  expected_role public."UserRole";
BEGIN
  FOREACH account IN ARRAY ARRAY[
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003'
  ]::uuid[] LOOP
    expected_role := CASE WHEN right(account::text, 1) = '3'
      THEN 'ADMIN'::public."UserRole" ELSE 'CUSTOMER'::public."UserRole" END;
    PERFORM set_config('request.jwt.claim.sub', account::text, true);
    IF (SELECT count(id) FROM public.profiles) <> 1
      OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = account AND role = expected_role)
    THEN
      RAISE EXCEPTION 'authenticated accounts must see their own role only';
    END IF;
  END LOOP;

  IF has_column_privilege('public.profiles', 'role', 'UPDATE')
    OR has_column_privilege('public.profiles', 'first_name', 'SELECT')
    OR has_table_privilege('public.orders', 'SELECT')
    OR has_table_privilege('public.rate_limit_buckets', 'SELECT')
    OR has_schema_privilege('sb_giyim_private', 'USAGE')
  THEN
    RAISE EXCEPTION 'authenticated accounts have privileges beyond the role lookup';
  END IF;
END
$$;

RESET ROLE;
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF has_column_privilege('public.profiles', 'role', 'SELECT')
    OR has_table_privilege('public.orders', 'SELECT')
    OR has_schema_privilege('sb_giyim_private', 'USAGE')
  THEN
    RAISE EXCEPTION 'anonymous visitors can access private records or functions';
  END IF;
END
$$;

RESET ROLE;
SET LOCAL ROLE sb_giyim_fixture_app;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.profiles WHERE id::text LIKE '10000000-0000-4000-8000-00000000000%') <> 3
    OR has_column_privilege('public.profiles', 'role', 'UPDATE')
    OR has_table_privilege('public._prisma_migrations', 'UPDATE')
    OR NOT has_table_privilege('public.orders', 'INSERT')
    OR NOT has_table_privilege('public.rate_limit_buckets', 'UPDATE')
    OR pg_has_role('authenticated', 'MEMBER')
    OR EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND (rolbypassrls OR rolsuper OR rolcreaterole))
    OR to_regprocedure('public.is_admin()') IS NOT NULL
    OR to_regprocedure('public.handle_new_user()') IS NOT NULL
  THEN
    RAISE EXCEPTION 'backend role is missing app permissions or has elevated access';
  END IF;
END
$$;

ROLLBACK;
