BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE SCHEMA sb_giyim_private;
REVOKE ALL ON SCHEMA sb_giyim_private FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.is_admin() SET SCHEMA sb_giyim_private;
REVOKE EXECUTE ON FUNCTION sb_giyim_private.is_admin() FROM PUBLIC, anon, authenticated, service_role;

-- Match the Prisma relations on fresh installs and keep existing valid relations.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profile_id_fkey'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profile_id_fkey
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cart_items'::regclass
      AND conname = 'cart_items_variant_id_fkey' AND confdeltype <> 'c'
  ) THEN
    ALTER TABLE public.cart_items DROP CONSTRAINT cart_items_variant_id_fkey;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cart_items'::regclass
      AND conname = 'cart_items_variant_id_fkey'
  ) THEN
    ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_variant_id_fkey
      FOREIGN KEY (variant_id) REFERENCES public.variants(id) ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.coupon_usages'::regclass AND conname = 'coupon_usages_order_id_fkey'
  ) THEN
    ALTER TABLE public.coupon_usages ADD CONSTRAINT coupon_usages_order_id_fkey
      FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END
$$;

-- Preserve dependencies on the old trigger helper when updating an existing database.
DO $$
BEGIN
  IF to_regprocedure('public.handle_new_user()') IS NOT NULL THEN
    ALTER FUNCTION public.handle_new_user() SET SCHEMA sb_giyim_private;
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION sb_giyim_private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sb_giyim_private.handle_new_user();

INSERT INTO public.profiles (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Prisma uses a dedicated backend identity. Customer ownership remains enforced
-- in the server services, while PostgREST browsers have a separate policy.
DO $$
DECLARE
  table_name text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sb_giyim_runtime') THEN
    CREATE ROLE sb_giyim_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  ELSIF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'sb_giyim_runtime'
      AND (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls)
  ) THEN
    RAISE EXCEPTION 'sb_giyim_runtime must be an unprivileged NOLOGIN role';
  END IF;

  FOREACH table_name IN ARRAY ARRAY[
    'addresses', 'cart_items', 'carts', 'categories', 'coupon_usages', 'coupons',
    'custom_pages', 'inventory', 'order_items', 'orders', 'payments',
    'processed_webhook_events', 'product_images', 'products',
    'return_items', 'return_requests', 'review_images', 'reviews', 'site_settings',
    'stock_alerts', 'variants', 'wishlist_items', 'wishlists'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', table_name);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO sb_giyim_runtime',
      table_name);
    EXECUTE format('CREATE POLICY sb_giyim_runtime_access ON public.%I
      FOR ALL TO sb_giyim_runtime USING (true) WITH CHECK (true)', table_name);
  END LOOP;
END
$$;

GRANT USAGE ON SCHEMA sb_giyim_private TO sb_giyim_runtime;
GRANT EXECUTE ON FUNCTION sb_giyim_private.is_admin() TO sb_giyim_runtime;
REVOKE EXECUTE ON FUNCTION sb_giyim_private.handle_new_user()
  FROM PUBLIC, anon, authenticated, service_role, sb_giyim_runtime;

GRANT USAGE ON SCHEMA public TO authenticated, sb_giyim_runtime;
-- The Prisma shadow database replays SQL without creating a migration ledger.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON TABLE public._prisma_migrations FROM PUBLIC, anon, authenticated, sb_giyim_runtime;
  END IF;
END
$$;

-- Retain the forced policies from the existing environment on new installations.
ALTER TABLE public.addresses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.carts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated, sb_giyim_runtime;
GRANT SELECT ON TABLE public.profiles TO sb_giyim_runtime;
GRANT SELECT (id, role) ON TABLE public.profiles TO authenticated;

-- The Data API checks the caller's own role. Existing legacy policies must
-- not invoke the private administrator helper for browser roles.
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS profiles_admin_update_any ON public.profiles;

CREATE POLICY sb_giyim_profile_runtime_read ON public.profiles
  FOR SELECT TO sb_giyim_runtime USING (true);

CREATE POLICY sb_giyim_profile_role_read ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY sb_giyim_profile_role_own_only ON public.profiles
  AS RESTRICTIVE FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));

-- Reject incompatible stored values during migration without changing rows.
-- Run the read-only preflight checks before upgrading an existing database.
ALTER TABLE public.inventory ADD CONSTRAINT inventory_nonnegative
  CHECK (quantity >= 0 AND low_stock_threshold >= 0);
ALTER TABLE public.products ADD CONSTRAINT products_price_nonnegative
  CHECK (base_price >= 0);
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_quantity_positive
  CHECK (quantity > 0);
ALTER TABLE public.order_items ADD CONSTRAINT order_items_amounts_valid
  CHECK (quantity > 0 AND unit_price >= 0);
ALTER TABLE public.orders ADD CONSTRAINT orders_amounts_nonnegative
  CHECK (total_amount >= 0 AND discount_amount >= 0);
ALTER TABLE public.payments ADD CONSTRAINT payments_amounts_valid
  CHECK (amount >= 0 AND refunded_amount BETWEEN 0 AND amount);
ALTER TABLE public.coupons ADD CONSTRAINT coupons_values_valid
  CHECK (discount_value > 0 AND min_order_amount >= 0 AND used_count >= 0
    AND (usage_limit IS NULL OR usage_limit > 0));
ALTER TABLE public.return_items ADD CONSTRAINT return_items_quantity_positive
  CHECK (quantity > 0);

COMMIT;
