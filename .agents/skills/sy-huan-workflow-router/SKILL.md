---
name: sy-huan-workflow-router
description: SY_HUAN workflow routing layer. Use when a task needs the right combination of architecture, POS, admin, API, printing, sync, MCP, and verification guidance.
---

# SY_HUAN Workflow Router

## Purpose

Pick the smallest correct workflow for the A MEO POS/admin monorepo.

## Use When

- Starting a new SY_HUAN task and the correct file/skill path is not obvious.
- The task spans design, API, admin, POS, printing, Google Sheets sync, hooks, or verification.
- The user asks to borrow patterns from PMTL.

## Routing

- Architecture or app placement: `../sy-huan-architecture/SKILL.md`.
- Admin UI: `../sy-huan-admin-ui/SKILL.md`.
- Verification and handoff: `../sy-huan-quality-gate/SKILL.md`.
- Printing, receipt, or shift cash control: start with `design/00-system-overview-markmap.md`, then create a narrower design doc if needed.
- Current library/framework docs: use `context7` MCP when exposed.
- shadcn component or registry decisions: use `shadcn` MCP when exposed.
- Browser/render evidence: use Browser plugin or Playwright MCP when runnable.
- Large repo output: use `context-mode` MCP when exposed.

## Required Start

1. Read `AGENTS.md`.
2. Read `docs/codex-agent-quickstart-lite.md`.
3. Read the relevant app `AGENTS.override.md`.
4. Read only the narrow design doc needed for the task.

## Quality Criteria

- Keep `design/` the source of truth.
- Keep backend authority in NestJS.
- Keep admin and POS contract-driven.
- Preserve Vietnamese with full dấu.
- Verify through the narrowest meaningful check.
