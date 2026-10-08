-- AlterTable: Add shipping_address_snapshot to orders
ALTER TABLE "orders" ADD COLUMN "shipping_address_snapshot" JSONB;

-- CreateTable: coupon_usages
CREATE TABLE "coupon_usages" (
    "id" TEXT NOT NULL,
    "coupon_id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "order_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coupon_usages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "coupon_usages_coupon_id_idx" ON "coupon_usages"("coupon_id");

-- CreateIndex
CREATE INDEX "coupon_usages_user_id_idx" ON "coupon_usages"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "coupon_usages_coupon_id_user_id_key" ON "coupon_usages"("coupon_id", "user_id");

-- AddForeignKey
ALTER TABLE "coupon_usages" ADD CONSTRAINT "coupon_usages_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupon_usages" ADD CONSTRAINT "coupon_usages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row-Level Security
ALTER TABLE "coupon_usages" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coupon_usages_select_own_or_admin" ON "coupon_usages"
  FOR SELECT USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "coupon_usages_insert_own_or_admin" ON "coupon_usages"
  FOR INSERT WITH CHECK (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );

CREATE POLICY "coupon_usages_delete_admin_or_service" ON "coupon_usages"
  FOR DELETE USING (
    user_id = (SELECT auth.uid())
    OR (SELECT role FROM profiles WHERE id = (SELECT auth.uid())) = 'ADMIN'
  );
