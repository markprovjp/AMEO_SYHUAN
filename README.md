# SY_HUAN

A MEO Tea & Coffee POS/admin monorepo.

## Target Shape

- `apps/api`: NestJS backend authority.
- `apps/admin`: shadcn-admin-derived management UI.
- `apps/pos`: staff-facing POS/order/print UI.
- `packages/shared`: framework-agnostic schemas, types, constants, validators.
- `packages/ui`: shared UI primitives.
- `design`: system design source of truth.
- `docs`: operator and architecture notes.

## Start

1. Read `AGENTS.md`.
2. Read `docs/codex-agent-quickstart-lite.md`.
3. Read `design/00-system-overview-markmap.md`.
4. Read the relevant app `AGENTS.override.md` before implementing.

## Commands

```powershell
pnpm install
pnpm typecheck
pnpm lint
pnpm test
```

Package scripts will become active after app scaffolds are added.
