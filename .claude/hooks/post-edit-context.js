#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const stateDir = path.join(projectDir, ".claude", "state");
const stateFile = path.join(stateDir, "verification-needed.json");

const raw = fs.readFileSync(0, "utf8");
const payload = raw ? JSON.parse(raw) : {};
const toolInput = payload.tool_input || {};
const files = [];

for (const key of ["file_path", "path"]) {
  if (typeof toolInput[key] === "string") files.push(toolInput[key]);
}

const root = projectDir.replace(/\\/g, "/");
const normalized = files.map((file) => file.replace(/\\/g, "/").replace(root, ""));

let verify = [];

if (normalized.some((file) => file.startsWith("/apps/api") || file.startsWith("/packages/shared"))) {
  verify.push("pnpm --filter @sy-huan/api typecheck");
}
if (normalized.some((file) => file.startsWith("/apps/admin") || file.startsWith("/packages/ui"))) {
  verify.push("pnpm --filter @sy-huan/admin typecheck");
}
if (normalized.some((file) => file.startsWith("/apps/pos") || /receipt|print/i.test(file))) {
  verify.push("pnpm --filter @sy-huan/pos typecheck");
}
if (normalized.some((file) => /AGENTS\.md|\.agents\/skills|\.claude\/hooks|\.mcp\.json|design\//i.test(file))) {
  verify.push("verify docs/skills/hooks paths and stale project names");
}
if (verify.length === 0) verify.push("pnpm typecheck", "pnpm lint");

verify = [...new Set(verify)];

fs.mkdirSync(stateDir, { recursive: true });
fs.writeFileSync(
  stateFile,
  JSON.stringify({ files: normalized, verify, updatedAt: new Date().toISOString() }, null, 2)
);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: `Touched files: ${normalized.join(", ") || "(unknown)"}. Recommended targeted verification: ${verify.join(" | ")}.`
    }
  })
);
