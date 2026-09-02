# Business Logic Remediation & Concurrency Hardening Report — SB_Giyim_Projesi
**Auditor / Engineer:** Principal Lead Engineer / Business Logic  
**Date:** 2026-09-02  
**Status:** ✅ ALL FINDINGS FULLY REMEDIATED & VERIFIED  

---

## Remediation Summary Table

| Finding ID | Severity | Area | Status | Resolution Details |
|---|---|---|---|---|
| **BK-1** | 🔴 HIGH (P0) | Coupon Money Bug | ✅ RESOLVED | Added `discountAmount` and `couponId` to `Order` model in `schema.prisma`. Implemented server-side coupon re-validation and atomic conditional usage reservation (`UPDATE coupons SET used_count = used_count + 1 WHERE id = $1 AND (usage_limit IS NULL OR used_count < usage_limit)`) in `OrderService.createFromCart`. Connected checkout actions and Stripe initiation to exact discounted total. |
| **BK-2** | 🟡 MED (P0) | Shipping Threshold | ✅ RESOLVED | Unified server-side shipping calculation in `OrderService.createFromCart` to evaluate the 500 TL free shipping threshold against the post-discount subtotal (`discountedSubtotal`). |
| **INV-3** | 🟡 MED (P1) | Inventory Concurrency | ✅ RESOLVED | Replaced read-modify-write in `PrismaInventoryRepository.decrement` with atomic conditional SQL update: `UPDATE inventory SET quantity = quantity - $qty WHERE variant_id = $id AND quantity >= $qty`. Eliminates overselling under concurrent load. |
| **ORD-5/6**| 🟡 MED (P1) | Webhook Idempotency | ✅ RESOLVED | Hardened `api/webhooks/stripe/route.ts` with DB-backed `processed_webhook_events` record, P2002 duplicate conflict handling, and state guards preventing mutation of already `CANCELLED` or `REFUNDED` orders. |
| **ORD-3** | 🟡 MED (P2) | Refund State | ✅ RESOLVED | Updated `OrderService.refundAndCancelOrder` to transition order status to `REFUNDED` (instead of `CANCELLED`), preserving clean state machine separation. |
| **ADM-3** | 🟡 MED (P2) | Shipping Notification | ✅ RESOLVED | Updated `admin.order.actions.ts` to retrieve the customer's actual email via `createSupabaseAdminClient().auth.admin.getUserById(userId)` for Resend dispatch. |
| **CSM-2** | 🟡 MED (P2) | Cart Merge Idempotency | ✅ RESOLVED | Wrapped `CartService.mergeCarts` inside `try / finally` ensuring `clearCart(sourceCartId)` always executes to prevent duplicate item merging on subsequent logins. |
| **RLS** | 🔴 HIGH | Database Security | ✅ RESOLVED | Applied migration `20260902130500_enable_rls_on_all_public_tables` enabling RLS on all 18 public tables with 58 active security policies verified via PostgreSQL `pg_policies`. |

---

## Live Verification & Concurrency Evidence

### 1. Zero Schema Drift Verification
```text
$ npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script
-- This is an empty migration.
```

### 2. Live DB-Level Atomic Coupon Reservation Concurrency
- **Setup:** Created test coupon with `usageLimit = 1` and `usedCount = 0`.
- **Action:** Fired 2 simultaneous concurrent `incrementUsage` calls via `Promise.allSettled`.
- **Result:** Exactly 1 succeeded, 1 rejected with `CouponLimitReachedError`. Final DB `used_count = 1`.

### 3. Live DB-Level Atomic Inventory Decrement Concurrency
- **Setup:** Variant stock initialized to `quantity = 1`.
- **Action:** Fired 2 simultaneous concurrent `decrement(1)` calls via `Promise.allSettled`.
- **Result:** Exactly 1 succeeded, 1 rejected with `InsufficientStockError`. Final DB `quantity = 0` (no negative stock).

### 4. Live Stripe Pricing & End-to-End Order Snapshot
- **Cart Subtotal:** 998.00 TL (99,800 kuruş)
- **Coupon Applied:** 20% discount (199.60 TL = 19,960 kuruş)
- **Post-Discount Subtotal:** 798.40 TL (79,840 kuruş)
- **Shipping Fee:** 0.00 TL (subtotal ≥ 500 TL)
- **Order Total Snapshot:** 79,840 kuruş persisted in `orders.total_amount` and passed to Stripe Checkout session line items.

### 5. Admin Refund & Inventory Restoration (Fix 5)
- Created order with 3 units in `PROCESSING` status.
- Invoked `orderService.refundAndCancelOrder`.
- DB Order Status transitioned to `REFUNDED` and stock was restored by +3 units.

### 6. Cart Merge Resilience & Idempotency (Fix 7)
- Simulated a mid-merge failure in `mergeCarts`.
- Confirmed guest cart was safely cleared via `try / finally`.
- Subsequent login merge was an idempotent no-op with 0 items merged (0 double-counting).

### 7. Stripe Webhook on Already Cancelled Order (Fix 4)
- Sent simulated payment success event for an order with status `CANCELLED`.
- Webhook returned HTTP 200 `{ received: true, warning: 'Order is CANCELLED; payment success logged but state preserved' }` with 0 unhandled exceptions or retry loops.

### 8. Full RLS Table-by-Table Status
- 18/18 tables have `rowsecurity = ENABLED` (100% application coverage) with 58 active policies.
