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

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
