# Architecture — SB_Giyim_Projesi

## Overview

SB_Giyim_Projesi uses a strict **four-layer architecture** inspired by Clean
Architecture and Domain-Driven Design principles. Each layer has a single
responsibility and communicates only with the layer directly below it.

```
┌─────────────────────────────────────────────────────────────┐
│  app/  (Next.js App Router — UI & HTTP routing)             │
│  src/components/                                            │
│   ↓ calls only via Server Actions / Route Handlers          │
├─────────────────────────────────────────────────────────────┤
│  src/lib/services/  (Business Logic)                        │
│   ↓ depends on repository interfaces (never Prisma directly)│
├─────────────────────────────────────────────────────────────┤
│  src/lib/repositories/  (Data Access)                       │
│   ↓ owns all Prisma calls for one domain                    │
├─────────────────────────────────────────────────────────────┤
│  prisma/  (Database — PostgreSQL via Prisma ORM)            │
└─────────────────────────────────────────────────────────────┘
```

---

## Layer Responsibilities

### 1. `src/app/` — UI & Routing Layer (Next.js 16.3.2 + React 19)

- **What it does**: Renders React Server Components, handles routing via the Next.js
  App Router (v16), and exposes Server Actions / Route Handlers as API surface.
- **Next.js 16 App Router Conventions**:
  - `params` and `searchParams` in page/layout components are asynchronous `Promise`s and must be `await`ed before access.
  - `cookies()` and `headers()` from `next/headers` are asynchronous and must be `await`ed.
  - Server Actions must declare `'use server'` at the file or function level.
- **What it must NOT do**: Import `@prisma/client` or call any repository
  function directly. All data must flow through a service.
- **Validation**: All incoming data (form submissions, query params, route
  params) must be passed through a Zod schema *before* being handed to a
  service.

### 2. `src/lib/services/` — Business Logic Layer

- **What it does**: Orchestrates business rules, enforces invariants (e.g.
  "you can't order more items than are in stock"), and coordinates between
  multiple repositories and external providers (Stripe, email, etc.).
- **What it must NOT do**: Import `@prisma/client`. Services depend on
  **repository interfaces** (e.g. `IProductRepository`), never on concrete
  implementations. This is the Dependency Inversion Principle.
- **Example**:
  ```ts
  // ✅ CORRECT — depends on interface
  class OrderService {
    constructor(
      private readonly orderRepo: IOrderRepository,
      private readonly productRepo: IProductRepository,
      private readonly paymentProvider: IPaymentProvider,
    ) {}
  }

  // ❌ WRONG — depends on Prisma directly
  import { prisma } from '@/lib/prisma';
  ```

### 3. `src/lib/repositories/` — Data Access Layer

- **What it does**: Owns all database interactions for one domain entity
  (products, orders, users, etc.). Each repository implements an interface
  so the service layer stays decoupled.
- **Pattern**:
  ```
  IProductRepository (interface)  ←  ProductService depends on this
        ↑ implements
  PrismaProductRepository         ←  the actual Prisma calls live here
  ```
- **What it must NOT do**: Contain business rules. A repository just reads
  and writes data — it does not decide *whether* to do so.

### 4. `prisma/` — Database Layer

- **What it is**: The Prisma schema (source of truth for DB structure) and
  the generated `PrismaClient` singleton. Only repositories touch this.
- **Singleton**: A single `PrismaClient` instance is shared across the app
  (see `src/lib/db.ts` — created in a later phase) to avoid connection pool
  exhaustion.

---

## SOLID Rationale

| Principle | How it manifests |
|-----------|-----------------|
| **S**ingle Responsibility | Each service owns one domain; each repository owns one entity's queries |
| **O**pen/Closed | Add a new payment provider by implementing `IPaymentProvider`, not by modifying `OrderService` |
| **L**iskov Substitution | `MockProductRepository` and `PrismaProductRepository` are interchangeable — used in tests |
| **I**nterface Segregation | `IProductReadRepository` (read) vs `IProductWriteRepository` (write) — consumers only depend on what they need |
| **D**ependency Inversion | Services receive repositories via constructor injection; never construct them internally |

---

## Directory Map

```
src/
├── app/                        # Next.js App Router pages & layouts
│   ├── (storefront)/           # Customer-facing routes
│   ├── admin/                  # Admin dashboard (Clerk-protected)
│   └── api/                    # Route Handlers (webhooks, etc.)
├── components/
│   ├── ui/                     # Design-system primitives (Button, Input…)
│   ├── storefront/             # Customer-facing composite components
│   └── admin/                  # Admin-specific components
├── lib/
│   ├── services/               # Business logic (OrderService, etc.)
│   ├── repositories/           # Data access + IRepository interfaces
│   ├── validations/            # Zod schemas for all external inputs
│   └── utils/                  # Pure, side-effect-free utility functions
├── hooks/                      # Custom React hooks
└── types/                      # Shared TypeScript types / enums
prisma/
└── schema.prisma               # DB schema (single source of truth)
tests/
├── unit/                       # Vitest — pure logic, no DB
├── integration/                # Vitest — with test DB / mocks
└── e2e/                        # Playwright — full user flows
docs/
├── 00-architecture.md          # This file
└── verification-log.md         # Automated verification log
```

---

## Data Flow Example — Customer Places an Order

```
Browser form submit
  → app/checkout/page.tsx         (Server Action)
      → checkoutSchema.parse(body) (Zod validation)
          → OrderService.placeOrder()
              → IProductRepository.findById()    (stock check)
              → IPaymentProvider.createCharge()  (Stripe)
              → IOrderRepository.create()        (persist)
                  → PrismaOrderRepository        (Prisma call)
                      → PostgreSQL
```

---

## Identity & Security Model

SB_Giyim_Projesi uses Supabase as its backend platform, providing Auth,
database hosting (PostgreSQL), and Storage.

### Supabase Auth

Supabase Auth is the single source of truth for user identity.

**How it works in the App Router:**

```
Browser request
  → middleware.ts                         (refreshes JWT on every request)
      → createServerClient()              (reads/writes cookies via @supabase/ssr)
          → supabase.auth.getUser()       (validates token with Supabase)
              → Server Component / Action (receives verified user object)
```

- **`src/lib/supabase/client.ts`** — `createSupabaseBrowserClient()` for Client
  Components. Uses the public anon key.
- **`src/lib/supabase/server.ts`** — `createSupabaseServerClient()` for Server
  Components, Server Actions, and Route Handlers. Reads/writes cookies.
- **`src/lib/supabase/server.ts`** — `createSupabaseAdminClient()` for trusted
  server-side operations (webhooks, admin actions). Uses the service-role key and
  **bypasses RLS**. Never expose this to the browser.
- **`middleware.ts`** — Calls `supabase.auth.getUser()` on every request to
  refresh the JWT. Without this, server-side sessions become stale.

**Shadow user record:** When a user signs up via Supabase Auth, a corresponding
record is created in the `users` table (keyed by `supabaseId = auth.users.id`).
This allows Prisma relations (orders, reviews, etc.) to reference the user
without touching Supabase's internal `auth` schema directly.

---

### Row Level Security (RLS) — Mandatory Second Security Layer

RLS policies on PostgreSQL are a **non-negotiable** second security layer for
all user-owned tables. They enforce that even if application code has a bug,
the database will refuse to return or modify data that the authenticated user
does not own.

**Tables that MUST have RLS policies (added when each table is introduced):**
`Cart`, `CartItem`, `Order`, `OrderItem`, `Profile` — all user-owned tables.
RLS is enforced at the database level *in addition to* application-level checks,
not as a replacement for them.

**Example policies:**

| Situation | Policy |
|-----------|--------|
| User reads their own orders | `auth.uid() = orders.user_supabase_id` |
| User updates their own profile | `auth.uid() = users.supabase_id` |
| Admin reads all orders | Service-role client (bypasses RLS intentionally) |
| Public reads published products | `products.published = true` (no auth required) |

**Implementation timeline:** RLS policies are added in the phase that introduces
each table. They are never deferred to "later" — every table ships with its RLS
policy on the same PR that creates the table.

> [!CAUTION]
> Never enable `SUPABASE_SERVICE_ROLE_KEY` in client-side code. The service-role
> key bypasses ALL RLS policies and gives unrestricted database access.

---

### Supabase Storage — Product Images

Product and category images are stored in **Supabase Storage** (S3-compatible
object storage), not on the local filesystem or in the database.

**Planned bucket structure:**
```
products/          ← product images (public read, admin write)
  {productId}/
    main.webp
    gallery-1.webp
avatars/           ← user profile pictures (authenticated read, owner write)
  {supabaseUserId}.webp
```

**Access control:**
- The `products` bucket is publicly readable (no auth required for image URLs).
- Uploads are restricted to admin users via Storage RLS policies.
- Images are served via Supabase CDN with automatic resizing via transform params.

**Integration point:** `ProductService` will accept an image file, upload it via
the admin Supabase client, and store the returned public URL in the `products`
table. No image binary data is stored in PostgreSQL.

---

### Connection Pooling — PgBouncer

Supabase provides two database connection strings:

| Variable | Port | Use |
|----------|------|-----|
| `DATABASE_URL` | 6543 | Runtime app — goes through PgBouncer (pooled) |
| `DIRECT_URL` | 5432 | `prisma migrate` / `prisma db push` — direct connection |

Prisma's `datasource.directUrl` is set to `DIRECT_URL` so that migrations
bypass the pooler (PgBouncer's transaction mode breaks DDL statements). The
app itself always uses the pooled `DATABASE_URL` to avoid exhausting the
Supabase connection limit.
