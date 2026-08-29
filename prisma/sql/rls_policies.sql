-- =============================================================================
-- Row Level Security Policies — SB_Giyim_Projesi
-- Apply via: npx prisma db execute --file prisma/sql/rls_policies.sql --schema prisma/schema.prisma
-- Run this AFTER the Prisma migration has been applied.
-- Script is idempotent: existing policies are dropped before re-creation.
-- =============================================================================

-- ─── Helper: is_admin() ──────────────────────────────────────────────────────
-- SECURITY DEFINER allows this function to query profiles even when called from
-- within an RLS policy (which otherwise runs as the row-level user).
-- STABLE tells the query planner this function won't change the DB in one query.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'ADMIN'::"UserRole"
  );
$$;

-- ─── Enable RLS Across All Core & Extended Tables ───────────────────────────

ALTER TABLE public.profiles                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variants                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_images            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_pages             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processed_webhook_events ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- PROFILES
-- =============================================================================

DROP POLICY IF EXISTS "profiles_select_own_or_admin"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"           ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update_any"     ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = 'CUSTOMER'::"UserRole");

CREATE POLICY "profiles_admin_update_any" ON public.profiles
  FOR UPDATE
  USING (public.is_admin());

-- =============================================================================
-- ADDRESSES
-- =============================================================================

DROP POLICY IF EXISTS "addresses_select_own_or_admin"  ON public.addresses;
DROP POLICY IF EXISTS "addresses_insert_own"           ON public.addresses;
DROP POLICY IF EXISTS "addresses_update_own_or_admin"  ON public.addresses;
DROP POLICY IF EXISTS "addresses_delete_own_or_admin"  ON public.addresses;

CREATE POLICY "addresses_select_own_or_admin" ON public.addresses
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "addresses_insert_own" ON public.addresses
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "addresses_update_own_or_admin" ON public.addresses
  FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "addresses_delete_own_or_admin" ON public.addresses
  FOR DELETE
  USING (user_id = auth.uid() OR public.is_admin());

-- =============================================================================
-- CARTS
-- =============================================================================

DROP POLICY IF EXISTS "carts_select_own_or_admin"  ON public.carts;
DROP POLICY IF EXISTS "carts_insert_own_or_guest"  ON public.carts;
DROP POLICY IF EXISTS "carts_update_own_or_admin"  ON public.carts;
DROP POLICY IF EXISTS "carts_delete_own_or_admin"  ON public.carts;

CREATE POLICY "carts_select_own_or_admin" ON public.carts
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "carts_insert_own_or_guest" ON public.carts
  FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "carts_update_own_or_admin" ON public.carts
  FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "carts_delete_own_or_admin" ON public.carts
  FOR DELETE
  USING (user_id = auth.uid() OR public.is_admin());

-- =============================================================================
-- CART_ITEMS
-- =============================================================================

DROP POLICY IF EXISTS "cart_items_select_own_or_admin"  ON public.cart_items;
DROP POLICY IF EXISTS "cart_items_insert_own"           ON public.cart_items;
DROP POLICY IF EXISTS "cart_items_update_own_or_admin"  ON public.cart_items;
DROP POLICY IF EXISTS "cart_items_delete_own_or_admin"  ON public.cart_items;

CREATE POLICY "cart_items_select_own_or_admin" ON public.cart_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.carts
      WHERE carts.id = cart_items.cart_id
        AND (carts.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "cart_items_insert_own" ON public.cart_items
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts
      WHERE carts.id = cart_items.cart_id
        AND carts.user_id = auth.uid()
    )
  );

CREATE POLICY "cart_items_update_own_or_admin" ON public.cart_items
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.carts
      WHERE carts.id = cart_items.cart_id
        AND (carts.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "cart_items_delete_own_or_admin" ON public.cart_items
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.carts
      WHERE carts.id = cart_items.cart_id
        AND (carts.user_id = auth.uid() OR public.is_admin())
    )
  );

-- =============================================================================
-- ORDERS
-- =============================================================================

DROP POLICY IF EXISTS "orders_select_own_or_admin"  ON public.orders;
DROP POLICY IF EXISTS "orders_insert_own"           ON public.orders;
DROP POLICY IF EXISTS "orders_update_admin_only"    ON public.orders;
DROP POLICY IF EXISTS "orders_delete_admin_only"    ON public.orders;

CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "orders_update_admin_only" ON public.orders
  FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "orders_delete_admin_only" ON public.orders
  FOR DELETE
  USING (public.is_admin());

-- =============================================================================
-- ORDER_ITEMS
-- =============================================================================

DROP POLICY IF EXISTS "order_items_select_own_or_admin"  ON public.order_items;
DROP POLICY IF EXISTS "order_items_insert_own"           ON public.order_items;
DROP POLICY IF EXISTS "order_items_update_admin_only"    ON public.order_items;
DROP POLICY IF EXISTS "order_items_delete_admin_only"    ON public.order_items;

CREATE POLICY "order_items_select_own_or_admin" ON public.order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (orders.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "order_items_insert_own" ON public.order_items
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "order_items_update_admin_only" ON public.order_items
  FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "order_items_delete_admin_only" ON public.order_items
  FOR DELETE
  USING (public.is_admin());

-- =============================================================================
-- PAYMENTS
-- =============================================================================

DROP POLICY IF EXISTS "payments_select_own_or_admin" ON public.payments;
DROP POLICY IF EXISTS "payments_write_admin_only"    ON public.payments;

CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = payments.order_id
        AND (orders.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "payments_write_admin_only" ON public.payments
  FOR ALL
  USING (public.is_admin());

-- =============================================================================
-- PRODUCTS & PRODUCT_IMAGES — public read, admin write
-- =============================================================================

DROP POLICY IF EXISTS "products_select_public"       ON public.products;
DROP POLICY IF EXISTS "products_admin_write"         ON public.products;
DROP POLICY IF EXISTS "product_images_select_public" ON public.product_images;
DROP POLICY IF EXISTS "product_images_admin_write"   ON public.product_images;

CREATE POLICY "products_select_public" ON public.products
  FOR SELECT
  USING (deleted_at IS NULL OR public.is_admin());

CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin());

CREATE POLICY "product_images_select_public" ON public.product_images
  FOR SELECT USING (true);

CREATE POLICY "product_images_admin_write" ON public.product_images
  FOR ALL USING (public.is_admin());

-- =============================================================================
-- CATEGORIES, VARIANTS, INVENTORY — public read, admin write
-- =============================================================================

DROP POLICY IF EXISTS "categories_select_public" ON public.categories;
DROP POLICY IF EXISTS "categories_admin_write"   ON public.categories;
DROP POLICY IF EXISTS "variants_select_public"   ON public.variants;
DROP POLICY IF EXISTS "variants_admin_write"     ON public.variants;
DROP POLICY IF EXISTS "inventory_select_public"  ON public.inventory;
DROP POLICY IF EXISTS "inventory_admin_write"    ON public.inventory;

CREATE POLICY "categories_select_public" ON public.categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_write"   ON public.categories FOR ALL USING (public.is_admin());

CREATE POLICY "variants_select_public" ON public.variants FOR SELECT USING (true);
CREATE POLICY "variants_admin_write"   ON public.variants FOR ALL USING (public.is_admin());

CREATE POLICY "inventory_select_public" ON public.inventory FOR SELECT USING (true);
CREATE POLICY "inventory_admin_write"   ON public.inventory FOR ALL USING (public.is_admin());

-- =============================================================================
-- REVIEWS & REVIEW_IMAGES
-- =============================================================================

DROP POLICY IF EXISTS "reviews_select_public"       ON public.reviews;
DROP POLICY IF EXISTS "reviews_insert_own"          ON public.reviews;
DROP POLICY IF EXISTS "reviews_update_own_or_admin" ON public.reviews;
DROP POLICY IF EXISTS "reviews_delete_own_or_admin" ON public.reviews;

CREATE POLICY "reviews_select_public" ON public.reviews FOR SELECT USING (true);

CREATE POLICY "reviews_insert_own" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "reviews_update_own_or_admin" ON public.reviews
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "reviews_delete_own_or_admin" ON public.reviews
  FOR DELETE USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "review_images_select_public" ON public.review_images;
DROP POLICY IF EXISTS "review_images_write_own"     ON public.review_images;

CREATE POLICY "review_images_select_public" ON public.review_images FOR SELECT USING (true);

CREATE POLICY "review_images_write_own" ON public.review_images
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.reviews
      WHERE reviews.id = review_images.review_id
        AND (reviews.user_id = auth.uid() OR public.is_admin())
    )
  );

-- =============================================================================
-- COUPONS, CMS PAGES & SITE SETTINGS
-- =============================================================================

DROP POLICY IF EXISTS "coupons_select_public" ON public.coupons;
DROP POLICY IF EXISTS "coupons_admin_write"   ON public.coupons;

CREATE POLICY "coupons_select_public" ON public.coupons
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "coupons_admin_write" ON public.coupons
  FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "custom_pages_select_public" ON public.custom_pages;
DROP POLICY IF EXISTS "custom_pages_admin_write"   ON public.custom_pages;

CREATE POLICY "custom_pages_select_public" ON public.custom_pages
  FOR SELECT USING (is_published = true OR public.is_admin());

CREATE POLICY "custom_pages_admin_write" ON public.custom_pages
  FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "site_settings_select_public" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_admin_write"   ON public.site_settings;

CREATE POLICY "site_settings_select_public" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "site_settings_admin_write"   ON public.site_settings FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "processed_webhook_events_admin_only" ON public.processed_webhook_events;
CREATE POLICY "processed_webhook_events_admin_only" ON public.processed_webhook_events
  FOR ALL USING (public.is_admin());
