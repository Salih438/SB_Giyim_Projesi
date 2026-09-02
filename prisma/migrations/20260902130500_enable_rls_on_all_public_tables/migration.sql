-- Enable Row-Level Security on all remaining public tables

-- 1. ADDRESSES
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "addresses_select_own_or_admin" ON "addresses"
  FOR SELECT USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "addresses_insert_own" ON "addresses"
  FOR INSERT WITH CHECK (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "addresses_update_own_or_admin" ON "addresses"
  FOR UPDATE USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "addresses_delete_own_or_admin" ON "addresses"
  FOR DELETE USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

-- 2. REVIEWS & REVIEW_IMAGES
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "review_images" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reviews_select_public" ON "reviews"
  FOR SELECT USING (true);

CREATE POLICY "reviews_insert_own" ON "reviews"
  FOR INSERT WITH CHECK (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "reviews_update_own_or_admin" ON "reviews"
  FOR UPDATE USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "reviews_delete_own_or_admin" ON "reviews"
  FOR DELETE USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "review_images_select_public" ON "review_images"
  FOR SELECT USING (true);

CREATE POLICY "review_images_all_admin_or_owner" ON "review_images"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM reviews
      WHERE reviews.id = review_images.review_id
      AND (reviews.user_id = (SELECT auth.uid()) OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN')
    )
  );

-- 3. PRODUCT_IMAGES
ALTER TABLE "product_images" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_images_select_public" ON "product_images"
  FOR SELECT USING (true);

CREATE POLICY "product_images_insert_admin" ON "product_images"
  FOR INSERT WITH CHECK ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

CREATE POLICY "product_images_update_admin" ON "product_images"
  FOR UPDATE USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

CREATE POLICY "product_images_delete_admin" ON "product_images"
  FOR DELETE USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

-- 4. COUPONS
ALTER TABLE "coupons" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coupons_select_active_or_admin" ON "coupons"
  FOR SELECT USING (
    is_active = true
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "coupons_admin_mutation" ON "coupons"
  FOR ALL USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

-- 5. PAYMENTS
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments_select_own_or_admin" ON "payments"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payments.order_id
      AND (orders.user_id = (SELECT auth.uid()) OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN')
    )
  );

CREATE POLICY "payments_admin_mutation" ON "payments"
  FOR ALL USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

-- 6. PROCESSED_WEBHOOK_EVENTS
ALTER TABLE "processed_webhook_events" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "webhook_events_admin_only" ON "processed_webhook_events"
  FOR ALL USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

-- 7. CUSTOM_PAGES
ALTER TABLE "custom_pages" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "custom_pages_select_published_or_admin" ON "custom_pages"
  FOR SELECT USING (
    is_published = true
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "custom_pages_admin_mutation" ON "custom_pages"
  FOR ALL USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');

-- 8. SITE_SETTINGS
ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "site_settings_select_public" ON "site_settings"
  FOR SELECT USING (true);

CREATE POLICY "site_settings_admin_mutation" ON "site_settings"
  FOR ALL USING ((SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN');
