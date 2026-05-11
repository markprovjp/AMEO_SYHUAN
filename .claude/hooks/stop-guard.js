#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const stateFile = path.join(projectDir, ".claude", "state", "verification-needed.json");

if (!fs.existsSync(stateFile)) process.exit(0);

let state = {};
try {
  state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
} catch {}

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "Stop",
      additionalContext: `Verification reminder: ${Array.isArray(state.verify) ? state.verify.join(" | ") : "run targeted checks"}.`
    }
  })
);
