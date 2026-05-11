# SY_HUAN Team Guide

Thin human-facing entrypoint for the A MEO POS/admin monorepo. Keep detailed routing in `AGENTS.md`, app constitutions, `design/`, and `.agents/skills/*`.

## Start Here

1. Read `AGENTS.md` for repo boundaries and agent rules.
2. Read `docs/codex-agent-quickstart-lite.md` for low-token Codex startup.
3. Read `design/00-system-overview-markmap.md` for current system intent.
4. Read the app constitution for the area you touch:
   - `apps/api/AGENTS.override.md`
   - `apps/admin/AGENTS.override.md`
   - `apps/pos/AGENTS.override.md`

## Current Architecture Direction

- `apps/api`: NestJS backend authority.
- `apps/admin`: shadcn-admin-based management UI.
- `apps/pos`: staff-facing POS/order/print UI.
- `packages/shared`: framework-agnostic schemas, types, constants, validators.
- `packages/ui`: shared UI primitives.
- `infra`: tooling, scripts, Docker, printer/deployment notes.
- `design`: source of truth before implementation.

## Working Norms

- Prefer full implementations over stubs.
- Keep changes small enough to verify.
- Preserve Vietnamese text with full dấu.
- Use Zod for input validation and structured logs for backend errors.
- Never revert unrelated dirty worktree changes.
- Run the strongest targeted check before handing work back.
