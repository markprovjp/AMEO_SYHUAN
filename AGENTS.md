# AGENTS.md

## Scope

- This is the root guide for `SY_HUAN`, a monorepo for the A MEO Tea & Coffee POS/admin system.
- Keep durable architecture in `design/` and repeatable agent workflows in `.agents/skills/*`.
- Nearest instructions win:
  1. app-level `AGENTS.override.md`
  2. repo `.agents/skills/*`
  3. this root `AGENTS.md`
  4. global Codex instructions

## Read First

1. `TEAM_GUIDE.md`
2. `docs/codex-agent-quickstart-lite.md`
3. `design/00-system-overview-markmap.md`
4. Relevant app constitution:
   - `apps/api/AGENTS.override.md`
   - `apps/admin/AGENTS.override.md`
   - `apps/pos/AGENTS.override.md`

## Product Boundary

- Product: A MEO Tea & Coffee point-of-sale, admin, reporting, printing, and shift cash-control system.
- Core flow: staff login -> open shift -> take order -> choose products -> confirm payment -> print receipt -> sync Google Sheets -> close shift -> flag cash deltas.
- Receipt image and menu image are real product artifacts; prefer them over abstract assumptions.
- Vietnamese UI/API copy must keep full dấu.

## Monorepo Boundaries

- `apps/api`: NestJS backend authority for auth, catalog, orders, payments, receipts, shifts, Google Sheets sync, reporting, audit, and settings.
- `apps/admin`: shadcn-admin-derived management UI. It consumes API contracts and must not own business rules.
- `apps/pos`: staff-facing POS UI optimized for fast touch/click order entry and printing.
- `packages/shared`: framework-agnostic types, constants, enums, Zod schemas, validators, and pure utils only.
- `packages/ui`: shared UI primitives only when both POS and admin need them.
- `infra`: scripts, Docker, printer helpers, deployment notes, and local tooling.
- `docs`: operator docs, architecture notes, API notes, runbooks.
- `design`: source of truth for system design before implementation.

## Stack Direction

- Backend: NestJS.
- Database: PostgreSQL for source of truth; SQLite only allowed for a deliberately local MVP spike.
- Validation: Zod at boundaries. Do not trust frontend totals.
- Logging: structured pino-style logs in API/runtime code.
- Admin: clone/adapt `https://github.com/satnaing/shadcn-admin`, then customize for A MEO operations.
- POS: React/Vite is the default unless a design doc explicitly chooses another frontend stack.
- Package manager: pnpm workspace.

## Backend Authority Rules

- Business logic belongs in `apps/api` services, not POS/admin components.
- Server calculates subtotal, discount, total, payment state, expected cash, counted cash delta, and warning state.
- No physical delete for orders, receipts, shifts, or audit-sensitive records.
- Order cancel, discount, reprint, shift close, cash movement, and settings changes require audit logs.
- Google Sheets is a reporting/sync target, not the only source of truth.
- Queue/retry sync jobs instead of losing local orders when the network fails.

## Admin Rules

- Admin UI is operational: tables, filters, summaries, details, guarded actions.
- Do not make admin a marketing landing page.
- Use shadcn/ui, Radix, Tailwind, TanStack Router/Table/Query patterns from shadcn-admin where useful.
- Keep high-risk actions explicit and confirmable: cancel order, approve cash delta, update price, reprint receipt, edit sync config.
- Show sync status and audit history where operators need trust.

## POS Rules

- POS first screen should be usable selling surface, not a landing page.
- Optimize for fast order entry: category rail, product grid, cart, payment/print controls.
- Stable dimensions for product buttons, cart rows, totals, and action buttons.
- Always represent shift state: not opened, opened, closing, closed, sync pending, printer error.
- Receipt output must be testable against 58mm/80mm thermal paper.

## MCP Routing

- Use available Codex MCPs when they improve evidence:
  - `context-mode` for large repo/search output when exposed.
  - `context7` for current library docs.
  - `shadcn` for shadcn component and registry guidance.
  - `playwright` or Browser plugin for rendered UI evidence.
  - `github` for external repo metadata when credentials exist.
  - `prisma-local` or DB MCP when schema/runtime data exists.
  - `openaiDeveloperDocs` for OpenAI API/product docs.
- If an MCP is unavailable, fall back cleanly and say what was used instead.

## Skill Routing

- Start ambiguous or multi-phase work with `.agents/skills/sy-huan-workflow-router/SKILL.md`.
- Architecture and file placement: `.agents/skills/sy-huan-architecture/SKILL.md`.
- Admin UI: `.agents/skills/sy-huan-admin-ui/SKILL.md`.
- Verification: `.agents/skills/sy-huan-quality-gate/SKILL.md`.
- For non-trivial edits, state concrete outcome, assumptions, smallest change, and targeted verification before editing.

## Windows-Safe Execution

- Prefer PowerShell 7 through `pwsh -NoProfile` when invoking standalone scripts.
- Use `rg` first for search; fallback to `git grep -n`; final fallback PowerShell `Select-String`.
- Do not use destructive git or filesystem commands unless the user explicitly asks.
- If `apply_patch` fails with `Access is denied` because it points into `Program Files\WindowsApps`, fix the shim to call `%LOCALAPPDATA%\OpenAI\Codex\bin\codex.exe` instead.
- Do not read or commit secrets: `.env`, `.env.*`, `secrets/**`, `*.pem`, `*.key`.

## Standard Commands

- Install deps: `pnpm install`
- Typecheck all packages when scripts exist: `pnpm typecheck`
- Lint all packages when scripts exist: `pnpm lint`
- Test all packages when scripts exist: `pnpm test`
- API targeted check: `pnpm --filter @sy-huan/api typecheck`
- Admin targeted check: `pnpm --filter @sy-huan/admin typecheck`
- POS targeted check: `pnpm --filter @sy-huan/pos typecheck`

## Verification Rule

- After meaningful changes, run the strongest targeted check for the touched area.
- For docs-only changes, verify paths and markdown readability.
- For UI changes, run a browser/render check when the app can start.
- For printing changes, verify print preview and ESC/POS payload shape before claiming done.
