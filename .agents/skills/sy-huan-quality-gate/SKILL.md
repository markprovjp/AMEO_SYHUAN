---
name: sy-huan-quality-gate
description: Verification checklist for SY_HUAN docs, API, admin, POS, printing, sync, and repo policy changes.
---

# SY_HUAN Quality Gate

## Default Order

1. Verify changed paths match repo boundaries.
2. Run targeted typecheck/test/lint for touched app when scripts exist.
3. For UI changes, verify rendered behavior in browser when runnable.
4. For receipt changes, verify 58mm/80mm print preview or ESC/POS payload shape.
5. For Google Sheets sync changes, verify retry/failure behavior and no data-loss path.
6. For docs/skills/hooks changes, verify names are SY_HUAN-specific and not stale PMTL copy.

## Commands

- API: `pnpm --filter @sy-huan/api typecheck`.
- Admin: `pnpm --filter @sy-huan/admin typecheck`.
- POS: `pnpm --filter @sy-huan/pos typecheck`.
- Repo: `pnpm typecheck`, `pnpm lint`, `pnpm test` when package scripts exist.

## Closeout Must Say

- What changed.
- Which files changed.
- What was verified.
- What remains unverified.
