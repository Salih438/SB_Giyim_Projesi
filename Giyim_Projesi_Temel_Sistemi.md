# SB_Giyim_Projesi — Antigravity Self-Verifying Build System

Bu dosya, projeni **Clean Architecture + SOLID** prensiplerine uygun şekilde,
**kendi kendini test eden ve doğrulayan bir ajan döngüsüyle** inşa etmen için hazırlandı.

Mantık şu: Her faz **3 alt adımdan** oluşur:
1. **BUILD** — Ajan kodu yazar
2. **VERIFY** — Aynı ajan (veya ikinci bir "denetçi" görev) build/lint/test/browser testi çalıştırır, kendi çıktısını denetler
3. **GATE** — Hata varsa otomatik düzeltir, ancak "yeşil" olduğunda bir sonraki faza geçilir

Her fazı **ayrı bir Agent Manager görevi (task)** olarak başlat. Önceki fazın GATE adımı
"PASS" demeden bir sonrakine geçme.

---

## 1. DOSYA / KLASÖR YAPISI

Bu yapıyı ilk promptla ajana kurdurtacağız (aşağıda FAZ 0 içinde). Referans olması için burada:

```
SB_Giyim_Projesi/
├── AGENTS.md                     # Ajanın uyacağı global anayasa (Bölüm 2)
├── docs/
│   ├── 00-architecture.md        # Ajanın kendi ürettiği mimari kararlar (ADR)
│   ├── 01-database-schema.md
│   ├── 02-api-contracts.md
│   └── verification-log.md       # Her fazın VERIFY sonuçlarının log'u (append-only)
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── (storefront)/
│   │   ├── (admin)/
│   │   ├── api/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                   # Dumb/presentational components (SRP)
│   │   ├── storefront/
│   │   └── admin/
│   ├── lib/
│   │   ├── db.ts                 # Prisma client singleton
│   │   ├── validations/          # Zod şemaları
│   │   ├── services/             # İş mantığı — DIP: interface'lere bağlıdır
│   │   ├── repositories/         # Veri erişim katmanı — DIP: services buradan izole
│   │   └── utils/
│   ├── types/
│   ├── hooks/
│   └── middleware.ts             # Clerk auth guard
├── tests/
│   ├── unit/                     # services + utils
│   ├── integration/               # repositories + API routes
│   └── e2e/                      # Playwright — Browser agent bunu kullanacak
├── .env.example
├── package.json
└── tsconfig.json
```

**Neden bu yapı SOLID'e uyar:**
- `repositories/` ↔ `services/` ayrımı = **Dependency Inversion**: servisler somut Prisma çağrılarına değil, repository interface'lerine bağlı olur.
- `services/` her biri tek bir domain sorumluluğu taşır (ProductService, OrderService, InventoryService) = **Single Responsibility**.
- `components/ui/` sadece görsel, mantık içermez = **Interface Segregation** (küçük, odaklı prop arayüzleri).
- Yeni ödeme sağlayıcısı eklerken `PaymentProvider` interface'ine yeni bir implementasyon eklenir, mevcut kod değişmez = **Open/Closed**.

---

## 2. AGENTS.md — GLOBAL ANAYASA (Projenin köküne bu dosyayı ajana oluşturttur)

Aşağıdaki metni **FAZ 0**'da ajana `AGENTS.md` olarak yazdır. Bu, Antigravity'nin
her görevde otomatik okuyacağı kural dosyasıdır.

```markdown
# AGENTS.md — Project Constitution for SB_Giyim_Projesi

## Role
You are a senior full-stack engineer building a production-grade e-commerce
platform for a clothing brand. You must never skip verification steps.

## Non-negotiable Architecture Rules
1. **Layered architecture**: `app/` (UI/routing) → `services/` (business logic)
   → `repositories/` (data access) → `prisma` (DB). UI code must NEVER call
   Prisma directly. Always go through a service.
2. **SOLID**:
   - Single Responsibility: one class/module = one reason to change.
   - Open/Closed: extend via new implementations of interfaces, don't modify
     working code to add unrelated behavior.
   - Liskov Substitution: any interface implementation must be a drop-in
     replacement (e.g. PaymentProvider implementations).
   - Interface Segregation: keep interfaces small and role-specific.
   - Dependency Inversion: services depend on repository/provider
     *interfaces*, never on concrete Prisma or SDK calls directly.
3. **Clean Code**:
   - Function length: prefer < 30 lines. If longer, extract.
   - Naming: descriptive, no abbreviations (`getUserOrders`, not `gUO`).
   - No magic numbers/strings — use named constants or enums.
   - Every exported function/service has a docstring explaining intent,
     not implementation.
4. **Type safety**: strict TypeScript, no `any` unless justified with a
   comment explaining why.
5. **Validation**: every external input (form, API body, query param) is
   validated with Zod before touching business logic.
6. **Error handling**: no silent catches. Every catch block logs context
   and either recovers or re-throws a typed error.

## Mandatory Self-Verification Protocol
After writing or modifying code, you MUST, before declaring a task done:
1. Run `npm run typecheck` (or equivalent) — zero TypeScript errors.
2. Run `npm run lint` — zero lint errors (warnings tolerated only if listed
   with justification).
3. Run relevant unit/integration tests — all green.
4. If the change touches a UI route, open it in the Browser agent and
   confirm no console errors and the expected behavior visually.
5. Append a one-line entry to `docs/verification-log.md`:
   `[DATE] [PHASE] [PASS/FAIL] — summary + issues fixed`
6. If any check fails, fix and re-run the full sequence before reporting
   completion. Never report "done" on a red check.

## Definition of Done (applies to every task)
A task is NOT done until: code compiles, lints clean, tests pass, and the
relevant feature has been visually verified in the browser (if applicable).
```

---

## 3. FAZLARA GÖRE PROMPT SETİ (İngilizce — Agent Manager'a sırayla yapıştır)

### FAZ 0 — Scaffolding + Verification Harness

```
Set up the initial project scaffold for an e-commerce clothing platform.

STACK:
- Next.js 15 (App Router) + TypeScript (strict mode) + Tailwind CSS
- Prisma ORM + PostgreSQL
- Clerk for authentication
- Vitest for unit/integration tests, Playwright for e2e
- ESLint + Prettier

TASKS:
1. Scaffold the Next.js app with the folder structure below (create empty
   placeholder files where content will come in later phases):
   src/app, src/components/{ui,storefront,admin}, src/lib/{services,
   repositories,validations,utils}, src/types, src/hooks, tests/{unit,
   integration,e2e}, prisma, docs.
2. Create AGENTS.md at the project root with the exact content I will
   provide in the next message (I will paste it — wait for it before
   proceeding to step 3 if not yet given).
3. Configure package.json scripts: "dev", "build", "typecheck" (tsc --noEmit),
   "lint" (eslint), "test" (vitest run), "test:e2e" (playwright test).
4. Set up Vitest and Playwright configs (minimal, working).
5. Create .env.example with placeholders for DATABASE_URL,
   CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, STRIPE keys.
6. Create docs/00-architecture.md explaining the layering
   (app -> services -> repositories -> prisma) and SOLID rationale.
7. Create docs/verification-log.md with a header row.

SELF-VERIFY BEFORE FINISHING:
- Run `npm install`, `npm run typecheck`, `npm run lint`, `npm run test`.
- All must pass with zero errors (empty test suite passing is fine at this
  stage).
- Run `npm run dev` and confirm the app boots without errors; open it in
  the Browser agent and screenshot the default page.
- Append the result to docs/verification-log.md.
- Report PASS/FAIL explicitly with what you checked.
```

### FAZ 1 — Database Schema (Prisma)

```
Design and implement the Prisma schema for the clothing e-commerce store.

DOMAIN REQUIREMENTS:
- Product: name, description, basePrice, categoryId, createdAt, updatedAt.
- Category: name, slug, parentId (self-relation for subcategories like
  Men > Shirts).
- Variant: belongs to Product, has color and size, unique SKU.
- Inventory: one-to-one with Variant, quantity, lowStockThreshold.
- Cart / CartItem: belongs to a user (Clerk userId), references Variant
  and quantity.
- Order / OrderItem: snapshot of price at purchase time, status enum
  (PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED), belongs to user.

TASKS:
1. Write prisma/schema.prisma with proper relations, indexes on
   frequently-filtered fields (categoryId, slug, sku), and cascading
   rules that make sense (e.g. don't hard-delete a Product with existing
   Orders — use soft delete or restrict).
2. Generate and run the initial migration against a local/dev Postgres.
3. Write docs/01-database-schema.md documenting each model and WHY each
   relation/constraint exists.
4. Create a seed script (prisma/seed.ts) with realistic sample data
   (2 categories with subcategories, 5 products with variants, stock).

SELF-VERIFY BEFORE FINISHING:
- Run `npx prisma validate` and `npx prisma migrate dev` — must succeed.
- Run the seed script and query the DB (via a small throwaway script or
  Prisma Studio) to confirm relations resolve correctly.
- Run `npm run typecheck` — Prisma Client types must compile cleanly.
- Append result to docs/verification-log.md. Report PASS/FAIL.
```

### FAZ 2 — Domain Layer: Repositories + Services (SOLID core)

```
Implement the repository and service layer following Dependency Inversion.

TASKS:
1. Define TypeScript interfaces first (e.g. IProductRepository,
   IInventoryRepository, IOrderRepository) in src/lib/repositories/
   with method signatures only — no implementation yet.
2. Implement Prisma-backed classes that satisfy these interfaces
   (PrismaProductRepository, etc.) in the same folder.
3. Implement services in src/lib/services/ that depend ONLY on the
   repository interfaces (constructor injection), not on Prisma directly:
   - ProductService (list/filter by category+size+color, get by slug)
   - InventoryService (check stock, decrement on order, low-stock alerts)
   - CartService (add/update/remove item, calculate totals)
   - OrderService (create order from cart, update status)
4. Add Zod validation schemas in src/lib/validations/ for every service
   input.
5. Write unit tests in tests/unit/ for each service using a fake/in-memory
   repository implementation (this proves the DIP is real — services must
   be testable without a real database).

SELF-VERIFY BEFORE FINISHING:
- Run `npm run typecheck`, `npm run lint`, `npm run test`.
- Confirm test coverage includes at least: happy path + one edge case
  (e.g. insufficient stock) per service.
- Append result to docs/verification-log.md. Report PASS/FAIL with a
  short summary of what each service does.
```

### FAZ 3 — Admin Dashboard

```
Build the admin dashboard on top of the service layer from Phase 2.

TASKS:
1. Add Clerk role-based route protection for /admin/* (only users with
   an "admin" role/metadata can access — implement the check in
   middleware.ts).
2. Build screens under src/app/(admin)/:
   - Product list + create/edit form (with variant + size/color inputs)
   - Category management (with parent/child selection)
   - Inventory view with low-stock highlighting
   - Order list with status update control
3. All screens call services from Phase 2 via Next.js Server Actions or
   API routes — never call Prisma directly from a component.
4. Keep components small: presentational components in
   src/components/admin/ receive data via props, no data-fetching logic
   inside them.

SELF-VERIFY BEFORE FINISHING:
- Run typecheck, lint, unit tests — all green.
- Use the Browser agent to: log in as a non-admin and confirm access is
  denied; log in as admin, create a product with two variants, confirm
  it appears in the list, update an order status and confirm it persists
  after refresh. Screenshot each step.
- Append result to docs/verification-log.md. Report PASS/FAIL.
```

### FAZ 4 — Storefront (Customer-facing)

```
Build the customer storefront using the same service layer.

TASKS:
1. Category/product browsing pages under src/app/(storefront)/ with
   filtering by category > subcategory > size > color (server-side
   filtering via ProductService, not client-side array filtering).
2. Product detail page showing variant selection (color/size) with live
   stock check via InventoryService.
3. Cart: add/update/remove items, persisted per Clerk user, total
   calculation done in CartService (not duplicated in the UI).
4. Ensure all forms/inputs are validated with the Zod schemas from
   Phase 2 before hitting the service layer.

SELF-VERIFY BEFORE FINISHING:
- typecheck, lint, unit + integration tests green.
- Browser agent: filter Men > Shirts > M, open a product, add to cart,
  change quantity, remove an item, confirm total updates correctly at
  each step. Screenshot the flow.
- Append result to docs/verification-log.md. Report PASS/FAIL.
```

### FAZ 5 — Checkout (Stripe test mode)

```
Implement checkout using Stripe in test mode.

TASKS:
1. Define a PaymentProvider interface (Open/Closed: swappable later for
   Iyzico without touching OrderService).
2. Implement StripePaymentProvider satisfying that interface.
3. Checkout flow: cart -> create PaymentIntent -> confirm payment ->
   OrderService creates the Order and decrements inventory atomically
   (use a Prisma transaction).
4. Handle failure paths explicitly: payment failure, stock changed
   mid-checkout (re-validate stock right before charging).

SELF-VERIFY BEFORE FINISHING:
- typecheck, lint, tests green, including a test for the "stock changed
  mid-checkout" edge case.
- Browser agent: complete a full checkout with Stripe test card
  4242 4242 4242 4242, confirm order appears in admin panel with correct
  status and inventory decremented.
- Append result to docs/verification-log.md. Report PASS/FAIL.
```

### FAZ 6 — Hardening Pass (pre-pentest self-check)

```
Perform an internal security and quality hardening pass before manual
penetration testing.

TASKS:
1. Review every API route and Server Action: confirm Zod validation
   exists on all inputs, confirm auth checks exist where required.
2. Confirm no raw SQL string concatenation anywhere (Prisma parameterized
   queries only).
3. Confirm no dangerouslySetInnerHTML usage, or if present, justify and
   sanitize.
4. Confirm environment secrets are never logged or sent to the client.
5. Add rate limiting consideration notes to docs/00-architecture.md for
   checkout and auth endpoints.
6. Produce a checklist in docs/security-checklist.md summarizing what
   was reviewed and any open risks.

SELF-VERIFY BEFORE FINISHING:
- typecheck, lint, full test suite green.
- Report explicitly: "Ready for external penetration testing" only if
  all checklist items pass; otherwise list exactly what's unresolved.
```

### FAZ 7 — Deployment / CI-CD

```
Prepare the project for deployment.

TASKS:
1. Add a GitHub Actions workflow (.github/workflows/ci.yml) that runs
   typecheck, lint, and tests on every push/PR.
2. Connect deployment guidance for Vercel (document required env vars
   in docs, do not commit secrets).
3. Replace any <img> usage with next/image, confirm remote image domains
   are configured in next.config.

SELF-VERIFY BEFORE FINISHING:
- Confirm the CI workflow YAML is valid and (if possible) simulate it
  locally by running the same commands it runs.
- Append final entry to docs/verification-log.md summarizing the whole
  project's verification history.
```

---

## 4. KULLANIM AKIŞI

1. Agent Manager'da yeni bir görev başlat, **FAZ 0** promptunu yapıştır.
2. Ajan bittiğini söylediğinde `docs/verification-log.md` dosyasını kontrol et —
   "PASS" yazmıyorsa devam etme, ajana "FAIL olan kısmı düzelt" de.
3. PASS onaylandıysa **yeni bir görev** aç (context'i sıfırlamak iyi bir pratiktir)
   ve **FAZ 1** promptunu yapıştır. Bu şekilde FAZ 7'ye kadar devam et.
4. Her fazda `docs/verification-log.md` birikimli bir denetim geçmişi oluşturur —
   proje büyüdükçe "hangi fazda ne test edildi" sorusuna anında cevap verir.

Bu yapı sayesinde sistem hem **kendini inşa eder** hem **her adımda kendini
sınar**, hem de SOLID/Clean Code ihlallerini AGENTS.md üzerinden sürekli
hatırlatarak önler.