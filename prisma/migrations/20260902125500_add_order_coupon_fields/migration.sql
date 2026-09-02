-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "coupon_id" TEXT,
ADD COLUMN     "discount_amount" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "orders_coupon_id_idx" ON "orders"("coupon_id");
