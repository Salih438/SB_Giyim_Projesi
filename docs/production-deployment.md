# Production Deployment Guide & Pre-Flight Checklist — SB_Giyim_Projesi

## 1. Architecture Overview
- **Framework**: Next.js 16 (App Router + Turbopack)
- **Database**: Supabase Postgres (with Connection Pooling & Row Level Security)
- **ORM**: Prisma 6 (Layered Repository Pattern, Dependency Inversion)
- **Payments**: Abstracted `IPaymentProvider` with Stripe Checkout Sessions & Webhooks
- **Authentication**: Supabase Auth (SSR Cookie Sessions with Edge Middleware Protection)

---

## 2. Environment Variables Configuration

Ensure the following environment variables are securely configured in your deployment platform (Vercel, AWS ECS, or Docker):

| Variable | Description | Exposure |
|---|---|---|
| `DATABASE_URL` | Supabase Postgres Pooled URL (port 6543) with `?pgbouncer=true` | Server-only (Private) |
| `DIRECT_URL` | Supabase Postgres Direct Connection (port 5432) for migrations | Server-only (Private) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project API URL | Client/Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Anonymous Client Key | Client/Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Administrative Service Key | Server-only (Private) |
| `STRIPE_SECRET_KEY` | Stripe Production Secret Key (`sk_live_...`) | Server-only (Private) |
| `STRIPE_WEBHOOK_SECRET` | Stripe Production Webhook Signing Secret (`whsec_...`) | Server-only (Private) |
| `NEXT_PUBLIC_SITE_URL` | Canonical Production Domain (e.g. `https://sbgiyim.com`) | Client/Public |

> [!CAUTION]
> Never prefix database connection strings, Stripe secret keys, or service role keys with `NEXT_PUBLIC_`.

---

## 3. Pre-Deployment Database & Migration Verification
Before launching the production build:
1. Run database migrations on direct connection:
   ```bash
   npx prisma migrate deploy
   ```
2. Confirm RLS is enabled and policies are active on all public tables:
   - `profiles`, `categories`, `products`, `product_images`, `variants`, `inventory`, `carts`, `cart_items`, `orders`, `order_items`, `site_settings`, `custom_pages`.
3. Verify the `on_auth_user_created` trigger is functioning in Supabase Auth.

---

## 4. Stripe Production Webhook Configuration
1. In the Stripe Dashboard, navigate to **Developers > Webhooks > Add endpoint**.
2. Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
3. Events to listen for:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copy the Webhook Signing Secret and set it as `STRIPE_WEBHOOK_SECRET`.

---

## 5. Automated CI/CD Deployment Pipeline
Every pull request and commit to `main` executes `.github/workflows/ci.yml`:
1. `npm run typecheck`: 0 TypeScript errors.
2. `npm run lint`: 0 ESLint errors/warnings.
3. `npm run test`: Unit test suite (Vitest).
4. `npm run build`: Production bundle compilation.

---

## 6. Zero-Downtime Verification Checklist
- [x] OWASP Top 10 Audit & Security Headers (`X-Frame-Options: DENY`, `nosniff`, `Strict-Transport-Security`).
- [x] Dependency Inversion validated across all service layers.
- [x] Atomic transactions & inventory reservations active.
- [x] Dynamic Sitemap (`/sitemap.xml`) & Robots (`/robots.txt`) configured.
- [x] Remote image patterns restricted in `next.config.ts`.
