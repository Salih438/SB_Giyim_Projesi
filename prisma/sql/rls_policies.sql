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

-- ─── Enable RLS ──────────────────────────────────────────────────────────────

ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variants    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory   ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- PROFILES
-- =============================================================================

DROP POLICY IF EXISTS "profiles_select_own_or_admin"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"           ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update_any"     ON public.profiles;

-- Users can read their own profile; admins can read all.
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

-- Users can update their own profile (cannot change their own role).
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = 'CUSTOMER'::"UserRole");

-- Admins can update any profile (e.g. promote a user to ADMIN).
CREATE POLICY "profiles_admin_update_any" ON public.profiles
  FOR UPDATE
  USING (public.is_admin());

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

-- Allow insert for authenticated users (user_id = their own id) or guest rows (user_id IS NULL).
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
-- Policies join through carts to determine ownership.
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
-- Users can create/read their own orders; only admins can change status or delete.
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

-- Order status changes (PENDING → PROCESSING → SHIPPED etc.) are admin-only.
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
-- PRODUCTS — public read, admin write
-- Soft-deleted products (deleted_at IS NOT NULL) are hidden from public.
-- =============================================================================

DROP POLICY IF EXISTS "products_select_public"   ON public.products;
DROP POLICY IF EXISTS "products_insert_admin"    ON public.products;
DROP POLICY IF EXISTS "products_update_admin"    ON public.products;
DROP POLICY IF EXISTS "products_delete_admin"    ON public.products;

CREATE POLICY "products_select_public" ON public.products
  FOR SELECT
  USING (deleted_at IS NULL OR public.is_admin());

CREATE POLICY "products_insert_admin" ON public.products
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "products_update_admin" ON public.products
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "products_delete_admin" ON public.products
  FOR DELETE USING (public.is_admin());

-- =============================================================================
-- CATEGORIES — public read, admin write
-- =============================================================================

DROP POLICY IF EXISTS "categories_select_public"  ON public.categories;
DROP POLICY IF EXISTS "categories_insert_admin"   ON public.categories;
DROP POLICY IF EXISTS "categories_update_admin"   ON public.categories;
DROP POLICY IF EXISTS "categories_delete_admin"   ON public.categories;

CREATE POLICY "categories_select_public" ON public.categories
  FOR SELECT USING (true);

CREATE POLICY "categories_insert_admin" ON public.categories
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "categories_update_admin" ON public.categories
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "categories_delete_admin" ON public.categories
  FOR DELETE USING (public.is_admin());

-- =============================================================================
-- VARIANTS — public read, admin write
-- =============================================================================

DROP POLICY IF EXISTS "variants_select_public"  ON public.variants;
DROP POLICY IF EXISTS "variants_insert_admin"   ON public.variants;
DROP POLICY IF EXISTS "variants_update_admin"   ON public.variants;
DROP POLICY IF EXISTS "variants_delete_admin"   ON public.variants;

CREATE POLICY "variants_select_public" ON public.variants
  FOR SELECT USING (true);

CREATE POLICY "variants_insert_admin" ON public.variants
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "variants_update_admin" ON public.variants
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "variants_delete_admin" ON public.variants
  FOR DELETE USING (public.is_admin());

-- =============================================================================
-- INVENTORY — public read, admin write
-- =============================================================================

DROP POLICY IF EXISTS "inventory_select_public"  ON public.inventory;
DROP POLICY IF EXISTS "inventory_insert_admin"   ON public.inventory;
DROP POLICY IF EXISTS "inventory_update_admin"   ON public.inventory;
DROP POLICY IF EXISTS "inventory_delete_admin"   ON public.inventory;

CREATE POLICY "inventory_select_public" ON public.inventory
  FOR SELECT USING (true);

CREATE POLICY "inventory_insert_admin" ON public.inventory
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "inventory_update_admin" ON public.inventory
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "inventory_delete_admin" ON public.inventory
  FOR DELETE USING (public.is_admin());
