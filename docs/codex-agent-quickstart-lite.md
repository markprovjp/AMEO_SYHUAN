# Codex Agent Quickstart Lite

Use this file to start SY_HUAN work with low token overhead.

## Minimal Start

Read in this order:

1. `AGENTS.md`
2. `.agents/skills/sy-huan-workflow-router/SKILL.md`
3. `design/00-system-overview-markmap.md`
4. The one app constitution for the touched area:
   - `apps/api/AGENTS.override.md`
   - `apps/admin/AGENTS.override.md`
   - `apps/pos/AGENTS.override.md`

Do not preload PMTL, all skills, all hooks, or all external docs. Borrow PMTL patterns only when the current SY_HUAN task needs them.

## Task Routing

| Task | Load next |
|---|---|
| Architecture or repo placement | `.agents/skills/sy-huan-architecture/SKILL.md` |
| Admin UI | `.agents/skills/sy-huan-admin-ui/SKILL.md` |
| Verification | `.agents/skills/sy-huan-quality-gate/SKILL.md` |
| POS printing or shift flow | `design/00-system-overview-markmap.md` first, then create narrower design doc if needed |
| Large output or broad search | context-mode MCP if exposed, otherwise tight `rg` searches |

## Verification

- Docs/routing changes: inspect changed paths and run markdown/path sanity checks.
- API changes: `pnpm --filter @sy-huan/api typecheck`, then targeted tests.
- Admin changes: `pnpm --filter @sy-huan/admin typecheck`.
- POS changes: `pnpm --filter @sy-huan/pos typecheck`, then browser/print preview when runnable.
- Broad changes: run the narrow checks first; widen only when needed.

## Windows Notes

- Prefer native Windows/PowerShell unless the user asks for WSL.
- If `apply_patch` reports `Access is denied`, inspect `Get-Command apply_patch`; the shim may be pointing at `Program Files\WindowsApps`. Point it to `%LOCALAPPDATA%\OpenAI\Codex\bin\codex.exe`.
