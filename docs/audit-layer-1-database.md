# Layer 1 — DATABASE Audit Report (Stage A)

**Date:** 2026-11-27
**Auditor:** Automated pre-deploy audit
**Decision:** **NO-GO** — multiple Critical and Major findings remain open
**Mode:** Read-only. No code, schema, or data changes made.
**Previous audit:** `docs/e2e-audit-report.md` (2026-10-17) — referenced for regression checks.

---

## Summary

| Severity | Count |
|----------|------:|
| Critical | 4 |
| Major | 7 |
| Minor | 5 |
| Info | 3 |
| **Total** | **19** |

---

## Checklist 1 — Prisma Baseline

### `npx prisma validate`
**PASS** — Exit 0. `The schema at prisma\schema.prisma is valid 🚀`
Warning: `package.json#prisma` is deprecated; overridden by `prisma.config.ts`.

### `npx prisma migrate status`
**FAILED** — Cannot reach database:
```
Error: P1001: Can't reach database server at `aws-0-eu-central-1.pooler.supabase.com:5432`
```
Subsequently tried with network access — the Supabase Pooler returns:
```
FATAL: (ENOTFOUND) tenant/user postgres.eyjwpyzhbnzrjugwctuw not found
```
DNS resolves (`nslookup` returns 3 IPs via AWS ELB). The Supabase REST API at
`https://eyjwpyzhbnzrjugwctuw.supabase.co` returns HTTP 401 (project exists, auth required),
but the **database layer is unreachable** — project is paused or connection credentials stale.

### `npx prisma migrate diff` (datamodel-to-datamodel)
**PASS** — `-- This is an empty migration.` (self-comparison, expected).

### Live schema drift
**NOT VERIFIED** — Cannot connect to the database to compare `--from-schema-datasource` against `--to-schema-datamodel`.

---

## Checklist 2 — Migration History

### Local migration checksums (SHA-256 of `migration.sql` bytes)

| Migration | Local Checksum | Previous DB Checksum | Match |
|-----------|---------------|---------------------|-------|
| `20260824093757_init_schema` | `568be9dd…` | `f56315b6…` | ❌ Mismatch |
| `20260902120700_add_shipping_addresses_reviews_coupons` | `35ea7371…` | `35ea7371…` | ✅ |
| `20260902125500_add_order_coupon_fields` | `7d2b2fab…` | `7d2b2fab…` | ✅ |
| `20260902130500_enable_rls_on_all_public_tables` | `2828a76a…` | `a963c089…` | ❌ Mismatch |
| `20260911140000_add_shipping_snapshot_and_coupon_usage` | `66bc80cb…` | `66bc80cb…` | ✅ |
| `20260918190000_force_rls_and_auth_fk` | `2828a76a…` | `71f19141…` | ❌ Mismatch |
| `20261017120000_enable_missing_rls` | `6e5b03b2…` | `6e5b03b2…` | ✅ |

**Key observations:**
- Migrations `20260902130500` and `20260918190000` both contain only `-- empty migration` locally, so they share the same local checksum `2828a76a…`. Their DB checksums differ — meaning different SQL was actually applied.
- The init migration has trailing blank lines added after application (commit `cb63ff4`).
- The `force_rls_and_auth_fk` migration presumably added the `profile_id_fkey` FK and changed CartItem's FK from RESTRICT to CASCADE — but this content is lost locally.

### Hand-written SQL files outside migration history

| File | Purpose | In migration history? |
|------|---------|----------------------|
| `prisma/sql/rls_policies.sql` (357 lines) | Full RLS policies for all 18 public tables | **NO** — applied manually via `prisma db execute` |
| `prisma/sql/auth_trigger.sql` (42 lines) | `handle_new_user()` trigger on `auth.users` | **NO** — applied manually via `prisma db execute` |

### Fresh database rebuild sequence
A fresh database **cannot** be fully rebuilt from the migration folder alone. The documented sequence would be:
```bash
# 1. Create the auth schema stub (handled by prisma.config.ts initShadowDb)
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE auth.users (id UUID PRIMARY KEY);

# 2. Apply migrations
npx prisma migrate deploy

# 3. Apply auth trigger (must be run separately)
npx prisma db execute --file prisma/sql/auth_trigger.sql --schema prisma/schema.prisma

# 4. Apply RLS policies (must be run separately)
npx prisma db execute --file prisma/sql/rls_policies.sql --schema prisma/schema.prisma

# 5. Seed
npx prisma db seed
```

**Problem:** Steps 3 and 4 are not part of the migration history, not documented in README, and would be missed by anyone running `prisma migrate deploy` alone. The `initShadowDb` in `prisma.config.ts` only creates a stub `auth.users` table (no trigger, no RLS).

---

## Findings

---

### L1-01 | Critical | FAILED
**Database unreachable — Supabase project database paused or credentials invalid**

- **Symptom:** All database commands fail with `ENOTFOUND tenant/user postgres.eyjwpyzhbnzrjugwctuw not found`
- **Evidence:**
  - `npx prisma migrate status` → `P1001: Can't reach database server`
  - Direct Prisma query → `FATAL: (ENOTFOUND) tenant/user postgres.eyjwpyzhbnzrjugwctuw not found`
  - `nslookup aws-0-eu-central-1.pooler.supabase.com` → resolves (3 IPs)
  - REST API at `https://eyjwpyzhbnzrjugwctuw.supabase.co` → HTTP 401 (project exists)
  - API keys have simulated prefixes: `sb_publishable_` (anon), `sb_secret_` (service role) — not standard Supabase JWT format
- **Root cause:** The Supabase project's database is paused at the infrastructure level. The Supabase Pooler (Supavisor) cannot find the tenant, meaning the database container/instance is stopped. This commonly happens on the Supabase free tier after 7 days of inactivity.
- **Why it was missed:** The previous audit (2026-10-17) could connect. No monitoring or health check catches a paused project between audits — over 5 weeks elapsed.
- **Proposed fix:** Resume the project via Supabase Dashboard → Project Settings → General → "Restore project". If the project was deleted or is permanently unavailable, the database must be recreated from migrations + SQL scripts + seed.
- **Regression test:** Add a CI/CD step or pre-audit script that tests `SELECT 1` connectivity before proceeding.
- **Risk to live data:** If the project was paused, restoring it should preserve all data. If deleted, all data is lost.

---

### L1-02 | Critical | FAILED (Regression from DB-01)
**Application connects as `postgres` with `rolbypassrls=true` — RLS is bypassed for all Prisma queries**

- **Symptom:** All application Prisma calls use `prismaAdmin` which connects as the `postgres` role (table owner, `BYPASSRLS`). RLS policies exist but have zero effect.
- **Evidence:**
  - `src/lib/db.ts` line 15: exports `prismaAdmin` as a bare `PrismaClient()`
  - `src/lib/db.ts` line 32: defines `getPrismaUser(userId)` with RLS context — but it has **zero call sites** (confirmed by `Select-String` across all `src/**/*.ts`)
  - `prismaAdmin` is imported in 30+ files: actions, API routes, sitemap, webhooks
  - Previous audit (DB-01) confirmed: live session is `postgres`, `rolbypassrls=true`
- **Root cause:** `getPrismaUser` was implemented but never wired into repositories or actions. All code paths were left using the admin client. The architecture document says services should depend on repository interfaces, but the actual wiring passes `prismaAdmin` directly.
- **Why it was missed:** Unit tests use mocks that don't exercise real RLS. No integration test verifies that a user query fails to access another user's data through the actual DB role.
- **Proposed fix:**
  1. Create a least-privilege DB role (e.g. `app_user`) with explicit `GRANT` statements
  2. Wire `getPrismaUser` into all user-facing repository constructors
  3. Keep `prismaAdmin` only for admin operations and system tasks (webhooks, cron, sitemap)
- **Regression test:** Integration test with two users proving cross-user data isolation
- **Risk to live data:** Medium — role/grant changes can break app access; requires backup first

---

### L1-03 | Critical | FAILED (Regression from DB-02)
**No table grants for `anon`/`authenticated`/`service_role` on any public table**

- **Symptom:** Supabase PostgREST API calls (used by `src/proxy.ts` for profile role checks) will fail because the API roles have no SELECT/INSERT/UPDATE/DELETE grants on public tables.
- **Evidence:** Previous audit confirmed: `information_schema.role_table_grants` returned **zero rows** for `anon`, `authenticated`, `service_role`, or `PUBLIC` on any public table. No migration or SQL file contains any `GRANT` statement.
- **Root cause:** RLS policies were created, but the prerequisite `GRANT` statements were never added. On Supabase, new tables default to no grants for API roles — grants must be explicitly issued.
- **Why it was missed:** The app connects as `postgres` (table owner) and bypasses both grants and RLS, so the missing grants are invisible to the application.
- **Proposed fix:** Add a `grants.sql` file with least-privilege grants per table per role, applied after RLS policies.
- **Regression test:** Test Supabase PostgREST reads/writes as `anon` and `authenticated` roles.
- **Risk to live data:** None for the grant changes themselves, but overly broad grants could expose data.

---

### L1-04 | Critical | FAILED (Regression from DB-03)
**Three migration checksums mismatch — migration history is untrustworthy**

- **Symptom:** Local migration files do not match what was applied to the database.
- **Evidence:**
  - `20260824093757_init_schema`: local `568be9dd…` ≠ DB `f56315b6…` — blank lines added post-apply
  - `20260902130500_enable_rls_on_all_public_tables`: contains only `-- empty migration` locally but had ~134 lines of RLS SQL when applied. DB checksum `a963c089…`
  - `20260918190000_force_rls_and_auth_fk`: also `-- empty migration` locally. The DB had different content (checksum `71f19141…`) that likely added the `profile_id_fkey` FK and changed `cart_items.variant_id` FK from RESTRICT to CASCADE.
  - Both empty migrations share the same local checksum `2828a76a…`
- **Root cause:** Commit `cb63ff4` replaced applied migration content with comments/blank lines after the migrations had already been executed against the live DB. This destroys the ability to replay migrations on a fresh database to get the same schema.
- **Why it was missed:** `prisma migrate status` only checks that migration names are present in `_prisma_migrations` — it does not verify checksums match. `prisma migrate diff` compares live DB against the current datamodel, not against a migration replay.
- **Proposed fix:**
  1. Reconstruct the original content of the three migrations from DB backups or git history
  2. If irrecoverable, create a new "baseline" migration from the current live schema
  3. Never edit applied migration files
- **Regression test:** CI check comparing local checksums against `_prisma_migrations` table
- **Risk to live data:** Medium — migration replay on fresh DB will produce different schema than live

---

### L1-05 | Major | FAILED
**CartItem→Variant FK: schema says CASCADE, migration says RESTRICT, comment says Restrict**

- **Symptom:** The Prisma schema (line 296) declares `onDelete: Cascade` for `CartItem.variant → Variant`, but the initial migration SQL (line 160) says `ON DELETE RESTRICT`. The schema comment (lines 286-287) says "onDelete: Restrict on variant."
- **Evidence:**
  - `prisma/schema.prisma:296`: `variant Variant @relation(... onDelete: Cascade)`
  - `prisma/migrations/20260824093757_init_schema/migration.sql:160`: `ON DELETE RESTRICT`
  - `prisma/schema.prisma:286`: comment says `onDelete: Restrict`
  - Previous audit (DB-04) confirmed live DB has `ON DELETE CASCADE`
  - The change from RESTRICT to CASCADE is not in any visible migration (the `force_rls_and_auth_fk` migration that likely made this change is emptied locally)
- **Root cause:** The FK behavior was changed in the Prisma schema after the initial migration, and the resulting migration's content was later replaced with `-- empty migration`. The schema comment was never updated.
- **Why it was missed:** `prisma migrate diff` compares current DB against current schema (both CASCADE), so it shows no drift. The inconsistency is only visible when comparing migration SQL against schema directives.
- **Proposed fix:**
  1. Decide the correct behavior (CASCADE allows deleting variants with active cart items — probably wrong for a shopping cart; RESTRICT is safer)
  2. Create a corrective migration if needed
  3. Fix the stale comment
- **Regression test:** Test that deleting a variant with active cart items behaves as expected
- **Risk to live data:** If changed to RESTRICT, variant deletions with cart references will fail (safe). If CASCADE is correct, existing behavior is maintained.

---

### L1-06 | Major | FAILED
**No CHECK constraints on any public table**

- **Symptom:** The database has no CHECK constraints to enforce data integrity at the DB level.
- **Evidence:** Previous audit (DATA-05) confirmed: `pg_constraint` query returned **zero** rows for `contype = 'c'` in the public schema. No migration SQL contains any `CHECK` constraint.
- **Root cause:** Validation was deferred entirely to the service layer. The Prisma schema doesn't natively support CHECK constraints, so they must be added via raw SQL in migrations.
- **Why it was missed:** Service-layer validation works in normal operation. No test verifies that the DB rejects invalid data independently (e.g., via direct SQL or a buggy code path).
- **Missing constraints (minimum):**
  - `products.base_price >= 0`
  - `order_items.unit_price >= 0`
  - `order_items.quantity > 0`
  - `cart_items.quantity > 0`
  - `inventory.quantity >= 0`
  - `inventory.low_stock_threshold >= 0`
  - `payments.amount >= 0`
  - `payments.refunded_amount >= 0`
  - `coupons.discount_value > 0`
  - `coupons.min_order_amount >= 0`
  - `coupons.used_count >= 0`
  - `orders.total_amount >= 0`
  - `orders.discount_amount >= 0`
  - `reviews.rating BETWEEN 1 AND 5`
  - `return_items.quantity > 0`
- **Proposed fix:** Add a migration with CHECK constraints for all monetary/quantity/rating columns. Scan existing data first to ensure no violations.
- **Regression test:** Insert invalid data via raw SQL and verify rejection.
- **Risk to live data:** A constraint migration will fail if any existing row violates it. Must scan first.

---

### L1-07 | Major | FAILED
**RLS policies and auth trigger are outside migration history**

- **Symptom:** `prisma/sql/rls_policies.sql` (357 lines, 18 tables, ~50 policies) and `prisma/sql/auth_trigger.sql` (42 lines) are not part of `prisma/migrations/`. A `prisma migrate deploy` on a fresh database will not create any RLS policies or the auth trigger.
- **Evidence:**
  - No migration file references `rls_policies.sql` or `auth_trigger.sql`
  - Migration `20260911140000` has inline RLS for `coupon_usages` only
  - Migration `20261017120000` has RLS for `return_*`, `wishlist*`, `stock_alerts` only
  - The core tables' RLS (profiles, addresses, carts, cart_items, orders, order_items, payments, products, categories, variants, inventory, reviews, coupons, custom_pages, site_settings, processed_webhook_events) is only in `rls_policies.sql`
  - The `enable_rls_on_all_public_tables` migration (which originally had RLS) was emptied
- **Root cause:** RLS was initially in a migration, then that migration was emptied. A standalone SQL file was created as a replacement but never integrated into the migration chain.
- **Why it was missed:** The manually-applied SQL worked on the existing DB. No test or CI step verifies that a fresh DB gets RLS from migrations alone.
- **Proposed fix:** Create a new migration that incorporates the contents of `rls_policies.sql` and `auth_trigger.sql`.
- **Regression test:** Fresh DB replay must have RLS enabled on all 24 application tables.
- **Risk to live data:** None — additive migration.

---

### L1-08 | Major | FAILED
**`updated_at` missing on 11 of 25 tables**

- **Symptom:** Many tables that hold mutable data lack an `updated_at` column, making it impossible to track when records were last modified.
- **Evidence:** From the Prisma schema analysis:

| Table | Has `updated_at` | Mutable? |
|-------|:-:|:-:|
| `profiles` | ❌ | Yes (name, phone, role) |
| `categories` | ❌ | Yes (name) |
| `variants` | ❌ | Yes (soft-delete) |
| `inventory` | ❌ | Yes (quantity changes constantly) |
| `cart_items` | ❌ | Yes (quantity) |
| `order_items` | ❌ | Mostly immutable ✓ |
| `product_images` | ❌ | Yes (reorder, replace) |
| `review_images` | ❌ | Mostly immutable ✓ |
| `processed_webhook_events` | ❌ | Immutable ✓ |
| `wishlist_items` | ❌ | Immutable ✓ |
| `stock_alerts` | ❌ | Yes (is_notified) |
| `return_items` | ❌ | Mostly immutable ✓ |

- **Root cause:** Initial schema design omitted `updated_at` from several models; it was never added in later migrations.
- **Why it was missed:** Prisma's `@updatedAt` is only on models where the developer remembered to add it. No schema lint rule enforces it.
- **Proposed fix:** Add `updated_at` with `@updatedAt` to `profiles`, `categories`, `variants`, `inventory`, `cart_items`, `product_images`, and `stock_alerts`. Default existing rows to `now()`.
- **Regression test:** Update a row and verify `updated_at` changes.
- **Risk to live data:** Needs backfill — `ALTER TABLE ADD COLUMN updated_at ... DEFAULT now()`. Non-destructive.

---

### L1-09 | Major | FAILED
**Product model has no `slug` field — URL routing uses `id`**

- **Symptom:** Products are identified by CUID in URLs (e.g., `/products/clxxxxxx`). There is no `slug` field for SEO-friendly URLs.
- **Evidence:**
  - `Select-String -Pattern "slug"` on schema: only `categories.slug` and `custom_pages.slug`
  - Product model (lines 144-164) has `id`, `name`, `description`, `basePrice`, `categoryId` — no `slug`
  - Seed data uses `id: "seed-${item.slug}"` — embedding slug in the ID, not as a proper indexed field
- **Root cause:** Product slug was never added to the schema. The seed works around it by using the slug as the CUID-formatted ID, but this is not a proper solution.
- **Why it was missed:** The seed hack (`seed-pamuklu-basic-tisort`) makes it look like products have slugs, but they're actually IDs.
- **Proposed fix:** Add `slug String @unique` to the Product model. Backfill from product names. Add index.
- **Regression test:** Verify product pages use `/products/{slug}` URLs.
- **Risk to live data:** Needs backfill (generate slugs from names for 16 products). Non-destructive.

---

### L1-10 | Major | FAILED
**Schema incomplete for fashion e-commerce — missing domain fields**

- **Symptom:** The Product/Variant schema lacks standard fashion e-commerce attributes.
- **Evidence:** From schema analysis — fields NOT present anywhere in `schema.prisma`:

| Missing Field | Purpose | Present? |
|---------------|---------|:--------:|
| `gender` / `department` | Filter by gender (already modeled via category hierarchy) | Partial (via category) |
| `fabric` / `material` | Fabric composition (e.g., "100% Pamuk") | ❌ |
| `fit` | Fit type (e.g., "Regular", "Slim") | ❌ |
| `care_instructions` | Washing/care instructions | ❌ |
| `season` | Seasonal collection | ❌ |
| `brand` | Brand name (single-brand assumed, but not explicit) | ❌ |
| Structured `color` | Color is a free string; seed uses `"Siyah|#111111"` pipe-delimited format | ❌ Unstructured |
| Structured `size` | Size is a free string; mixes S/M/L and 36/38/40 | ❌ Unstructured |
| `Order.orderNumber` | Human-readable order number (SB-2026-0001) | ❌ |
| `Order.paidAt` | Payment confirmation timestamp | ❌ |
| `Order.shippedAt` | Shipping timestamp | ❌ |
| `Order.deliveredAt` | Delivery timestamp | ❌ |
| `Order.cancelledAt` | Cancellation timestamp | ❌ |
| `Payment.failureReason` | Why payment failed | ❌ |
| `Payment.idempotencyKey` | Prevent duplicate payments | ❌ |
| `Payment.attempts` | Retry count | ❌ |
| Payment events/audit table | Lifecycle event log | ❌ |
| Coupon snapshot on Order | Coupon details at time of use | ❌ (only `couponId` reference) |

- **Root cause:** Schema was designed for MVP functionality; fashion-specific and payment lifecycle fields were deferred.
- **Why it was missed:** No schema completeness checklist was enforced during development.
- **Proposed fix:** Prioritized additions:
  1. **Order timestamps** (`paidAt`, `shippedAt`, `deliveredAt`, `cancelledAt`) — most impactful for order management
  2. **Order number** (sequential, human-readable)
  3. **Payment lifecycle** (`failureReason`, `idempotencyKey`, `attempts`, events table)
  4. **Coupon snapshot** on Order (store coupon details, not just reference)
  5. **Product metadata** (`fabric`, `fit`, `careInstructions`, `season`) — can be JSON initially
  6. **Structured color** (separate `name` and `hex` fields on Variant instead of pipe-delimited string)
- **Regression test:** Schema migration must not break existing queries.
- **Risk to live data:** Additive columns with defaults — non-destructive.

---

### L1-11 | Major | FAILED
**Coupon snapshot missing — Order only stores `couponId` reference**

- **Symptom:** If a coupon is modified or deleted after an order is placed, the order loses the original coupon details.
- **Evidence:**
  - `Order` model (lines 308-331): `couponId String?` — a live reference, not a snapshot
  - `Order.discountAmount` stores the discount in kuruş (good), but no coupon code/type/value snapshot
  - `Coupon` model uses `onDelete: Cascade` on `CouponUsage` — if a coupon is deleted, the usage record is gone but the order still references the coupon ID (which now points to nothing — no FK constraint exists between `orders.coupon_id` and `coupons.id`)
- **Root cause:** Coupon snapshotting was not considered during schema design. The `discountAmount` field partially compensates but doesn't preserve the coupon code or terms.
- **Why it was missed:** No test verifies order integrity after coupon modification/deletion.
- **Proposed fix:** Add `couponSnapshot Json?` to Order (store code, type, value at time of use). Alternatively, add specific fields.
- **Regression test:** Delete/modify a coupon and verify order still shows original coupon details.
- **Risk to live data:** None — additive column.

---

### L1-12 | Major | FAILED
**`stock_alerts` table has no RLS in `rls_policies.sql` — only admin-only via migration**

- **Symptom:** The `stock_alerts` table's RLS policy only allows admin access. Customers who signed up for stock alerts cannot see their own alerts.
- **Evidence:**
  - `rls_policies.sql`: No policies for `stock_alerts`, `wishlists`, `wishlist_items`, `return_requests`, `return_items`
  - `20261017120000_enable_missing_rls/migration.sql:88-89`:
    ```sql
    CREATE POLICY stock_alerts_admin_only ON public.stock_alerts
      FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
    ```
  - Stock alerts are created by customers providing their email, but the policy blocks all non-admin access
  - No `coupon_usages` policies in `rls_policies.sql` either — only in migration `20260911140000`

> [!NOTE]
> The `rls_policies.sql` file and the later migration files have **divergent** policy sets. The SQL file covers core tables but misses the extended tables (wishlists, returns, stock_alerts). The migrations cover the extended tables but with different policy naming conventions. This split creates confusion about which is the source of truth.

- **Root cause:** RLS policies were added in waves — first via `rls_policies.sql`, then via later migrations. The stock alerts policy was written as admin-only without considering the customer use case.
- **Why it was missed:** No user-facing test of the stock alert subscription flow through RLS.
- **Proposed fix:**
  1. Add customer access policy: `SELECT/INSERT/DELETE WHERE email = auth.email()` (or via `user_id` if added)
  2. Consolidate all RLS policies into a single source of truth
- **Regression test:** Customer signs up for stock alert, can see their own alerts, cannot see others'.
- **Risk to live data:** None — additive policy.

---

### L1-13 | Minor | FAILED
**Missing composite index on `orders(status, created_at)`**

- **Symptom:** Admin order listing and order management queries filtering by status and sorted by date will perform full table scans.
- **Evidence:**
  - `orders` table has indexes on `user_id` and `coupon_id` only
  - Previous audit (DATA-03) flagged this
  - No `status+created_at` composite index in schema or any migration
- **Root cause:** The index was not added during schema design. The table is currently empty so no performance issue is observable yet.
- **Why it was missed:** No EXPLAIN ANALYZE was performed (DB is unreachable).
- **Proposed fix:** Add `@@index([status, createdAt])` to Order model.
- **Regression test:** EXPLAIN ANALYZE on order listing query must show index scan.
- **Risk to live data:** None — additive index.

---

### L1-14 | Minor | FAILED
**Variant `color` stores pipe-delimited data (`"Siyah|#111111"`)**

- **Symptom:** Color name and hex code are concatenated in a single text field using a pipe delimiter.
- **Evidence:**
  - `prisma/seed/products.ts:32`: `color: \`${item.color}|${item.hex}\``
  - Examples: `"Siyah|#111111"`, `"Lacivert|#1D3557"`, `"Beyaz|#F7F7F7"`
  - The schema declares `color String` with no structured format
- **Root cause:** Quick implementation during seed development. No proper color model was designed.
- **Why it was missed:** Works at the application level where code splits on `|`, but it's fragile and prevents proper indexing/filtering.
- **Proposed fix:** Split into `colorName String` and `colorHex String?` on Variant, or create a separate `Color` model.
- **Regression test:** All product display pages show correct color names and swatches.
- **Risk to live data:** Needs data migration to split existing pipe-delimited values. 64 variant rows.

---

### L1-15 | Minor | FAILED
**`checkout.actions.ts` defaults `acceptAgreements` to `true` when omitted**

- **Symptom:** A caller omitting the consent field bypasses the intended server-side rejection.
- **Evidence:**
  - `src/lib/actions/storefront.checkout.actions.ts:24`:
    ```ts
    acceptAgreements: (source as { acceptAgreements?: boolean }).acceptAgreements ?? true,
    ```
  - `checkoutFormSchema` requires `acceptAgreements: true` — but the `?? true` default means an omitted field passes validation
- **Root cause:** Convenience default added to avoid form validation issues, but it defeats the legal consent requirement.
- **Why it was missed:** Previous audit (ORDER-01) flagged this — it remains unfixed.
- **Proposed fix:** Remove `?? true` and require explicit `true`.
- **Regression test:** Server action with omitted `acceptAgreements` must return an error.
- **Risk to live data:** None — application-only change.

---

### L1-16 | Minor | FAILED
**`docs/01-database-schema.md` is stale — describes 5 products/12 variants, old enum values**

- **Symptom:** The documentation doesn't match the current schema.
- **Evidence:**
  - Doc says "5 Products, 12 Variants" — actual seed creates 16 products, 64 variants
  - Doc lists `OrderStatus` as only `PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED` — schema also has `REFUNDED`
  - Doc doesn't mention `ReturnRequestStatus`, `PaymentStatus`, `DiscountType` enums
  - Doc doesn't document `Payment`, `ProcessedWebhookEvent`, `Coupon`, `CouponUsage`, `Wishlist`, `WishlistItem`, `ReturnRequest`, `ReturnItem`, `StockAlert`, `SiteSetting`, `CustomPage`, `ProductImage`, `ReviewImage` models
  - RLS table references `rls_policies.sql` which exists, but the described policies don't match current scope
- **Root cause:** Documentation was written for the initial schema and never updated as models were added.
- **Why it was missed:** No documentation-schema sync check in the workflow.
- **Proposed fix:** Regenerate `01-database-schema.md` from current `schema.prisma`.
- **Regression test:** N/A — documentation change.
- **Risk to live data:** None.

---

### L1-17 | Minor | FAILED
**`profiles` table lacks `firstName`, `lastName`, `phone` in init migration**

- **Symptom:** The init migration creates `profiles` with only `id`, `role`, `created_at`. The current schema has `firstName`, `lastName`, `phone` — but no migration adds them.
- **Evidence:**
  - Init migration (line 11-17): only `id`, `role`, `created_at`
  - Current schema (lines 69-71): `firstName String?`, `lastName String?`, `phone String?`
  - No subsequent migration SQL contains `ALTER TABLE profiles ADD COLUMN first_name` or similar
  - The `force_rls_and_auth_fk` migration (which is emptied) presumably added these columns
- **Root cause:** Part of the emptied migration content.
- **Why it was missed:** Live DB has the columns (previous audit shows 0 profiles, so no data issue). The schema diff against live DB is empty. Only a fresh replay would reveal the missing columns.
- **Proposed fix:** Covered by L1-04 — reconstruct emptied migrations.
- **Regression test:** Fresh DB replay must create `profiles` with all current columns.
- **Risk to live data:** None for existing DB. Fresh DB would fail.

---

### L1-18 | Info | VERIFIED-OK (snapshot)
**Money model is correct — all amounts are integer kuruş**

- **Symptom:** None — this is a positive verification.
- **Evidence:** From schema analysis, all monetary columns use `Int`:
  - `products.base_price` → `Int` (kuruş)
  - `order_items.unit_price` → `Int` (kuruş)
  - `orders.total_amount` → `Int` (kuruş)
  - `orders.discount_amount` → `Int` (kuruş)
  - `payments.amount` → `Int` (kuruş)
  - `payments.refunded_amount` → `Int` (kuruş)
  - `coupons.discount_value` → `Int` (kuruş or percentage)
  - `coupons.min_order_amount` → `Int` (kuruş)
  - No `Float`, `Decimal`, or `money` types used
- **Root cause:** N/A — correct by design.
- **Regression test:** Schema lint rule to prevent Float/Decimal on monetary columns.

---

### L1-19 | Info | VERIFIED-OK (static)
**Seed is idempotent and uses local placeholder images**

- **Symptom:** None — positive verification.
- **Evidence:**
  - `prisma/seed/index.ts`: uses `prisma.coupon.upsert()` and `prisma.customPage.upsert()` with stable `code`/`slug` keys
  - `prisma/seed/products.ts`: uses `prisma.product.upsert()` with `id: "seed-${item.slug}"` and `prisma.variant.upsert()` with `sku`
  - All image URLs are `/images/product-placeholder.svg` (local asset, not HTTP)
  - `public/images/product-placeholder.svg` exists on disk (confirmed)
  - Seed creates: 15 categories, 16 products, 64 variants, 64 inventory (qty=20 each), 16 placeholder images, 2 coupons, 3 CMS pages
  - No test users, orders, carts, reviews, or other customer data created
  - No external HTTP URLs in seed — no broken image URLs to check
- **Root cause:** N/A — correct by design.
- **Regression test:** `npx prisma db seed` on empty + populated DB both succeed.

---

### L1-20 | Info | NOT VERIFIED
**Row counts, orphans, RLS live behavior, and EXPLAIN ANALYZE**

- **Symptom:** Cannot verify because database is unreachable (L1-01).
- **Evidence:** All queries requiring live DB connection fail.
- **Previous audit baseline (2026-10-17):** 0 profiles, 0 auth users, 0 orders, 0 carts; 15 categories, 16 products, 64 variants, 64 inventory; 7 orphan checks returned 0.
- **Root cause:** Supabase project database is paused.
- **Why it was missed:** N/A — blocked by infrastructure.
- **Proposed fix:** Resume Supabase project, then re-run all live queries.
- **Risk to live data:** None for read-only queries.

---

## Checklist 3 — Row Counts & Test Data (from previous audit baseline)

> [!WARNING]
> These counts are from the 2026-10-17 audit. Live verification is blocked by L1-01.

| Table | Rows | Notes |
|-------|-----:|-------|
| `profiles` | 0 | No test users |
| `auth.users` | 0 | No test users |
| `addresses` | 0 | |
| `categories` | 15 | Seed data (3 top-level + 12 sub) |
| `products` | 16 | Seed data |
| `product_images` | 16 | All placeholder SVG |
| `variants` | 64 | 4 sizes × 16 products |
| `inventory` | 64 | qty=20 each |
| `carts` | 0 | |
| `cart_items` | 0 | |
| `orders` | 0 | |
| `order_items` | 0 | |
| `payments` | 0 | |
| `processed_webhook_events` | 0 | |
| `coupons` | 2 | HOSGELDIN10, SB500 |
| `coupon_usages` | 0 | |
| `reviews` | 0 | |
| `review_images` | 0 | |
| `site_settings` | 0 | |
| `custom_pages` | 3 | hakkimizda, gizlilik-politikasi, iade-ve-degisim |
| `wishlists` | 0 | |
| `wishlist_items` | 0 | |
| `return_requests` | 0 | |
| `return_items` | 0 | |
| `stock_alerts` | 0 | |

**Test/dummy data:** None — no test users, orders, or customer data exists. Only catalog seed data.
**Real admin account:** None identified — 0 profiles in DB.

### FK-safe deletion order (plan only — NOT executed)
If test data cleanup is needed in the future, children must be deleted before parents:
```
1.  return_items
2.  return_requests
3.  stock_alerts
4.  wishlist_items
5.  wishlists
6.  coupon_usages
7.  review_images
8.  reviews
9.  processed_webhook_events
10. payments
11. order_items
12. orders
13. cart_items
14. carts
15. addresses
16. profiles (blocked if orders exist with ON DELETE RESTRICT)
17. product_images
18. inventory
19. variants
20. products
21. categories (blocked if products exist with ON DELETE RESTRICT)
22. coupons
23. custom_pages
24. site_settings
```

---

## Checklist 5 — Money Model

**VERIFIED-OK** — See L1-18. All amounts are `Int` (kuruş). No Float/Decimal mix.

---

## Checklist 7 — RLS (Static Analysis)

> [!WARNING]
> Live RLS behavior is NOT VERIFIED (DB unreachable). The analysis below is based on the SQL files and migration content.

### RLS coverage from `rls_policies.sql`:

| Table | SELECT | INSERT | UPDATE | DELETE | FORCE RLS |
|-------|--------|--------|--------|--------|:---------:|
| `profiles` | own+admin | (trigger) | own(no escalation)+admin | — | Via migration |
| `addresses` | own+admin | own | own+admin | own+admin | Via migration |
| `carts` | own+admin | own+guest | own+admin | own+admin | Via migration |
| `cart_items` | via cart | via cart(own) | via cart+admin | via cart+admin | ❌ |
| `orders` | own+admin | own | admin | admin | Via migration |
| `order_items` | via order | via order | admin | admin | ❌ |
| `payments` | via order | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `products` | public(active)+admin | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `product_images` | public | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `categories` | public | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `variants` | public | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `inventory` | public | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `reviews` | public | own | own+admin | own+admin | ❌ |
| `review_images` | public | via review | via review | via review | ❌ |
| `coupons` | active+admin | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `custom_pages` | published+admin | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `site_settings` | public | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |
| `processed_webhook_events` | admin(ALL) | admin(ALL) | admin(ALL) | admin(ALL) | ❌ |

### Additional policies from migrations:

| Table | Source | FORCE RLS |
|-------|--------|:---------:|
| `coupon_usages` | Migration `20260911140000` | ❌ |
| `return_requests` | Migration `20261017120000` | ✅ |
| `return_items` | Migration `20261017120000` | ✅ |
| `wishlists` | Migration `20261017120000` | ✅ |
| `wishlist_items` | Migration `20261017120000` | ✅ |
| `stock_alerts` | Migration `20261017120000` | ✅ (admin-only) |

### RLS issues found:
1. **L1-02**: All Prisma queries bypass RLS (using `postgres` role)
2. **L1-03**: No grants for API roles — RLS policies cannot be evaluated
3. **L1-12**: `stock_alerts` admin-only policy blocks customer access
4. **Guest cart visibility**: Cart SELECT policy requires `user_id = auth.uid()` — guest carts (where `user_id IS NULL`) are invisible through RLS. The INSERT allows `user_id IS NULL` but SELECT doesn't. This is inconsistent.
5. **`profiles` role escalation protection**: `profiles_update_own` has `WITH CHECK (role = 'CUSTOMER')` — a customer cannot set their role to ADMIN via their own update. This is correct.
6. **`coupon_usages` RLS uses different pattern**: inline `SELECT role FROM profiles` instead of `public.is_admin()` function used everywhere else. Functional but inconsistent.

---

## Checklist 8 — Seed Audit

**VERIFIED-OK** (static) — See L1-19. Seed is idempotent, uses local placeholder SVG, creates no test users or customer data.

---

## Checklist 9 — Performance

**NOT VERIFIED** — Database is unreachable. No EXPLAIN ANALYZE possible.

---

## Proposed FIX PLAN (ordered by risk: data-safe first, destructive last)

| Priority | Findings | Migration | Description | Risk | Rollback |
|:--------:|----------|-----------|-------------|------|----------|
| 0 | L1-01 | None | Resume Supabase project | None | N/A |
| 1 | L1-04 | Reconstruct | Recover emptied migration content from backups/git | Medium | Restore backup |
| 2 | L1-07 | `add_rls_to_migrations` | Incorporate `rls_policies.sql` and `auth_trigger.sql` into migration chain | None | Revert migration |
| 3 | L1-08 | `add_updated_at_columns` | Add `updated_at` to 7 mutable tables | None | Revert migration |
| 4 | L1-09 | `add_product_slug` | Add `slug` to Product, backfill, add unique index | Low | Revert migration |
| 5 | L1-06 | `add_check_constraints` | Add CHECK constraints after data scan | Low* | Revert migration |
| 6 | L1-10a | `add_order_timestamps` | Add `paidAt`, `shippedAt`, `deliveredAt`, `cancelledAt`, `orderNumber` | None | Revert migration |
| 7 | L1-10b | `add_payment_lifecycle` | Add `failureReason`, `idempotencyKey`, `attempts` to Payment; create PaymentEvent table | None | Revert migration |
| 8 | L1-11 | `add_coupon_snapshot` | Add `couponSnapshot Json?` to Order | None | Revert migration |
| 9 | L1-14 | `split_variant_color` | Split `color` into `colorName` + `colorHex` | Low | Revert migration |
| 10 | L1-05 | `fix_cart_item_fk` | Decide CASCADE vs RESTRICT and create corrective migration if needed | Low | Revert migration |
| 11 | L1-13 | `add_order_status_index` | Add composite index `(status, createdAt)` to orders | None | Revert migration |
| 12 | L1-02, L1-03 | Config + SQL | Create app role, add grants, wire `getPrismaUser` into repositories | Medium | Revert role/grant changes |
| 13 | L1-12 | `fix_stock_alert_policy` | Add customer access policy to stock_alerts | None | Revert migration |
| 14 | L1-15 | App code | Remove `?? true` default in checkout action | None | Revert code change |
| 15 | L1-16, L1-17 | Docs | Update `01-database-schema.md` | None | N/A |

\* CHECK constraint migration will fail if existing data violates constraints; must scan first.

Each migration is a separate `prisma migrate dev` step with its own rollback note. **Before any write:** take a `pg_dump` backup and state the restore command.

---

**STOP — awaiting your review and approval of specific findings before proceeding to Stage B.**
