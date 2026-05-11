#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const staleState = path.join(projectDir, ".claude", "state", "verification-needed.json");

try {
  if (fs.existsSync(staleState)) fs.unlinkSync(staleState);
} catch {}

const context = [
  "SY_HUAN session bootstrap:",
  "- Read AGENTS.md, TEAM_GUIDE.md, and docs/codex-agent-quickstart-lite.md before architecture assumptions.",
  "- Treat design/ as the source of truth.",
  "- Monorepo target: apps/api NestJS authority, apps/admin shadcn-admin management UI, apps/pos staff POS UI.",
  "- Use context7 for current framework docs, shadcn MCP for admin component guidance, and browser/playwright for rendered UI checks when available.",
  "- Preserve Vietnamese copy with full dau.",
  "- Update docs when changing conventions, security posture, MCP routing, or project rules."
].join("\n");

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: context
    }
  })
);
