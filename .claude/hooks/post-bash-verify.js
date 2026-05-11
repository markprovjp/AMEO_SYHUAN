#!/usr/bin/env node

const fs = require("fs");

const raw = fs.readFileSync(0, "utf8");
const payload = raw ? JSON.parse(raw) : {};
const command = String(payload.tool_input?.command || "").trim();

if (/pnpm|npm|node|nest|vite|tsc|eslint|vitest|playwright/i.test(command)) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext:
          "If this command failed, use the concrete stderr/stdout as evidence before editing again. Do not guess from symptoms."
      }
    })
  );
}
