# Production Deployment Runbook — SB Giyim E-Commerce Platform

This document is the definitive operational runbook for provisioning, migrating, deploying, and validating the **SB Giyim** production platform on **Vercel**, **Supabase (PostgreSQL + Auth + Storage)**, **Stripe**, **Resend**, and **Upstash Redis**.

---

## 1. Pre-Deployment Infrastructure Checklist

Ensure you have active accounts and administrative credentials for:
- [x] **Vercel Account** (Pro/Hobby team hosting Next.js 16)
- [x] **Supabase Project** (AWS region, e.g., Frankfurt `eu-central-1`)
- [x] **Stripe Account** (Activated Live mode)
- [x] **Resend Account** (Domain verification access on DNS)
- [x] **Upstash Redis Console** (Global or regional serverless database)
- [x] **DNS Management Provider** (Cloudflare / GoDaddy / Namecheap)

---

## 2. Step-by-Step Deployment Protocol

### Step 1: Supabase Database Migration & RLS Deployment

1. **Obtain Connection Strings** in Supabase Dashboard -> *Project Settings* -> *Database*:
   - Set `DATABASE_URL` to **Transaction Pooler (Port 6543)** with `?pgbouncer=true`.
   - Set `DIRECT_URL` to **Session / Direct Connection (Port 5432)**.

2. **Deploy Schema Migrations**:
   ```bash
   npx prisma db push
   ```

3. **Apply Row Level Security (RLS) Policies**:
   In the Supabase SQL Editor, execute the contents of [`prisma/sql/rls_policies.sql`](file:///c:/Users/Salih/SB_Giyim_Projesi/prisma/sql/rls_policies.sql) or run:
   ```bash
   npx prisma db execute --file prisma/sql/rls_policies.sql --schema prisma/schema.prisma
   ```

4. **Seed Initial Production Data** (Categories, Legal CMS pages, Coupons):
   ```bash
   npm run db:seed
   ```

---

### Step 2: Supabase Storage Bucket Configuration

1. In Supabase Dashboard -> *Storage*, create a new public bucket:
   - **Bucket Name**: `product-images`
   - **Public Bucket**: Checked (`true`)
   - **File Size Limit**: `10 MB`
   - **Allowed MIME types**: `image/jpeg`, `image/png`, `image/webp`, `image/avif`

2. Under *Storage Policies*, ensure public read access is enabled:
   ```sql
   CREATE POLICY "Public Read Access"
   ON storage.objects FOR SELECT
   USING (bucket_id = 'product-images');
   ```

---

### Step 3: Upstash Redis Serverless Setup

1. Log into [Upstash Console](https://console.upstash.com) -> Create Database:
   - **Name**: `sb-giyim-rate-limiter`
   - **Region**: Choose closest to Vercel deployment (e.g. Frankfurt / Ireland)
   - **Type**: Regional / Primary
2. Copy the REST credentials:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

---

### Step 4: Stripe Live Configuration & Webhook Mapping

1. Log into [Stripe Dashboard](https://dashboard.stripe.com) -> *Developers* -> *Webhooks*:
2. Click **Add an endpoint**:
   - **Endpoint URL**: `https://sbgiyim.com/api/webhooks/stripe`
   - **Events to listen for**:
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
     - `charge.refunded`
3. Reveal and copy the **Signing secret** (`whsec_...`) to `STRIPE_WEBHOOK_SECRET`.
4. Copy the live API keys:
   - `STRIPE_SECRET_KEY` (`sk_live_...`)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_live_...`)

---

### Step 5: Resend Domain Authentication (DKIM/SPF)

1. In [Resend Dashboard](https://resend.com/domains) -> *Add Domain* (`sbgiyim.com`).
2. Add the generated DNS records (`TXT`, `MX`, `CNAME`) to your domain registrar / Cloudflare DNS.
3. Once verified, configure:
   - `RESEND_API_KEY` (`re_...`)
   - `RESEND_FROM_EMAIL` (`SB Giyim <siparis@sbgiyim.com>`)

---

### Step 6: Vercel Project Deployment & Environment Variables

1. Import the Git repository in **Vercel**.
2. Set the following **Environment Variables** (Production environment):

| Variable Name | Sensitive | Description |
|---|---|---|
| `DATABASE_URL` | YES | Supabase pooled connection string (port 6543) |
| `DIRECT_URL` | YES | Supabase direct connection string (port 5432) |
| `NEXT_PUBLIC_SUPABASE_URL` | NO | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | NO | Supabase Anon Key (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | YES | Supabase Service Role Key (server-only) |
| `STRIPE_SECRET_KEY` | YES | Stripe Live Secret Key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | NO | Stripe Live Publishable Key |
| `STRIPE_WEBHOOK_SECRET` | YES | Stripe Webhook Signing Secret |
| `RESEND_API_KEY` | YES | Resend Production API Key |
| `RESEND_FROM_EMAIL` | NO | Sender email (`siparis@sbgiyim.com`) |
| `UPSTASH_REDIS_REST_URL` | YES | Upstash REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | YES | Upstash REST Token |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | NO | Google Analytics 4 ID |
| `NEXT_PUBLIC_META_PIXEL_ID` | NO | Meta Pixel ID |
| `NEXT_PUBLIC_APP_URL` | NO | Production domain (`https://sbgiyim.com`) |
| `NODE_ENV` | NO | `production` |

3. Trigger Production Deployment (`Deploy`).

---

## 3. Post-Deployment Verification & Smoke Tests

Run these live checks immediately after deployment:

1. **SSL & Security Headers**:
   - Verify `https://sbgiyim.com` returns `200 OK` with valid SSL.
   - Inspect response headers for `Content-Security-Policy`, `X-Content-Type-Options`, `Strict-Transport-Security`.
2. **Auth & Identity**:
   - Register a test customer account -> Verify confirmation email dispatch via Resend.
   - Test login, password reset link, and saved address creation at `/account/addresses`.
3. **Cart, Coupon & Checkout**:
   - Add a product to the cart bag -> Open Cart Drawer.
   - Apply coupon `HOSGELDIN15` -> Verify discount deduction in kuruş.
   - Complete checkout via Stripe Live test card or small real charge -> Verify redirect to `/checkout/success`.
   - Confirm order confirmation email dispatch in Resend dashboard.
4. **Admin Security Guard**:
   - Verify non-admin users cannot access `/admin` (redirects to `/admin/login`).
   - Log in as admin -> Verify `/admin/orders` and `/admin/inventory` load and CSV export buttons function properly.
5. **GDPR / KVKK Privacy**:
   - Test `/account/privacy` JSON export and cookie banner preference persistence.
