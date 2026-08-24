# Project Scaffold — SB_Giyim_Projesi

Bootstrap a production-grade Next.js 15 e-commerce scaffold with strict TypeScript,
Tailwind CSS, Prisma, Clerk, Vitest, and Playwright, following the AGENTS.md layered
architecture and SOLID rules.

## Proposed Changes

### Phase 1 — Bootstrap Next.js App

Run `create-next-app` non-interactively with these flags:
```
npx -y create-next-app@latest ./ --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --disable-git --yes
```
This produces: `src/app/`, `tsconfig.json` (strict by default), `tailwind.config.ts`, `.eslintrc.json`.

---

### Phase 2 — Install Additional Dependencies

**Runtime deps:**
- `@prisma/client` — DB client
- `prisma` (dev) — CLI + schema compiler
- `@clerk/nextjs` — auth
- `zod` — validation
- `@t3-oss/env-nextjs` — typed env vars (optional but strongly recommended for Zod-based env)

**Dev / test deps:**
- `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`
- `@playwright/test`
- `prettier`, `eslint-config-prettier`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`

---

### Phase 3 — Folder Structure (placeholder files)

```
src/
  app/                    (created by create-next-app)
  components/
    ui/         .gitkeep
    storefront/ .gitkeep
    admin/      .gitkeep
  lib/
    services/   .gitkeep
    repositories/ .gitkeep
    validations/  .gitkeep
    utils/        .gitkeep
  types/        index.ts  (empty barrel)
  hooks/        .gitkeep
tests/
  unit/         .gitkeep
  integration/  .gitkeep
  e2e/          .gitkeep
prisma/
  schema.prisma (minimal skeleton)
docs/
  00-architecture.md
  verification-log.md
```

---

### Phase 4 — Configuration Files

#### [MODIFY] `tsconfig.json`
Ensure `strict: true`, `noUncheckedIndexedAccess: true`, `paths` alias `@/*` → `./src/*`.

#### [MODIFY] `package.json` scripts
```json
"dev":       "next dev",
"build":     "next build",
"typecheck": "tsc --noEmit",
"lint":      "eslint . --ext .ts,.tsx",
"format":    "prettier --write .",
"test":      "vitest run",
"test:watch":"vitest",
"test:e2e":  "playwright test"
```

#### [NEW] `vitest.config.ts`
- environment: `jsdom`
- include: `tests/unit/**/*.test.ts?(x)`, `tests/integration/**/*.test.ts?(x)`
- globals: true
- setup file for `@testing-library/jest-dom`

#### [NEW] `playwright.config.ts`
- testDir: `tests/e2e`
- baseURL: `http://localhost:3000`
- webServer: `npm run dev`

#### [MODIFY] `.eslintrc.json`
Add `@typescript-eslint` recommended + prettier compat rules.

#### [NEW] `.prettierrc`
Standard config: single quotes, 2 spaces, trailing commas.

#### [NEW] `.env.example`
```
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

#### [NEW] `prisma/schema.prisma`
Minimal skeleton with `postgresql` datasource and placeholder `User` model.

---

### Phase 5 — Documentation

#### [NEW] `docs/00-architecture.md`
Layered architecture explanation + SOLID rationale.

#### [NEW] `docs/verification-log.md`
Header row; first entry appended after verification.

#### [MODIFY] `AGENTS.md`
Copy the full project constitution content provided by the user.

---

## Verification Plan

### Automated
```bash
npm install
npm run typecheck   # 0 TS errors
npm run lint        # 0 errors
npm run test        # vitest: empty suite passes
```

### Manual
- `npm run dev` boots without errors
- Open `http://localhost:3000` in Browser agent → screenshot default page
- Append result to `docs/verification-log.md`
