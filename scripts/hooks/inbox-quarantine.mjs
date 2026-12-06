#!/usr/bin/env node
// PreToolUse hook for Read, Grep, Glob and Bash. Text in inbox/ is fetched or
// pasted third-party material, and only the source-reader subagent reads it:
// everyone else works from that agent's report. This hook denies other agents,
// the main session included, a Read, Grep or Glob inside inbox/ (other than its
// README) and a shell command that names inbox/raw or inbox/processed.
//
// A guardrail, not a boundary: a shell command can reach the files in ways
// this doesn't recognize. Moving a pasted file to inbox/processed/ is still
// allowed: a plain mv or mkdir reads nothing.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { projectDir, readHookInput, relativeInside } from './lib.mjs';

export const READER = 'source-reader';
const QUARANTINED_IN_SHELL = /(^|[\s'"=/])inbox\/(raw|processed)(\/|\s|$|['"])/;
// A plain mv or mkdir, with no pipes, redirects or other commands, reads nothing.
const PLAIN_FILE_OP = /^\s*(mv|mkdir)\s+[^;&|`$<>()]*$/;

const deny = (reason) => ({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
});

/** True for a path inside inbox/ other than inbox/README.md. */
function quarantined(root, file) {
  if (typeof file !== 'string' || file === '') return false;
  const rel = relativeInside(root, file);
  return rel !== null && (rel === 'inbox' || rel.startsWith('inbox/')) && rel !== 'inbox/README.md';
}

/** The hook's JSON answer for `input`, or null to let the call go ahead as usual. */
export function decide(input, root) {
  if (input.agent_type === READER) return null;
  const t = input.tool_input ?? {};
  const reason = `Text in inbox/ is read only by the ${READER} subagent. Work from its report instead of the raw text.`;
  switch (input.tool_name) {
    case 'Read':
      return quarantined(root, t.file_path) ? deny(reason) : null;
    case 'Grep': // its pattern is a regex, not a path
      return quarantined(root, t.path) ? deny(reason) : null;
    case 'Glob':
      return quarantined(root, t.path) || quarantined(root, t.pattern) ? deny(reason) : null;
    case 'Bash':
      if (typeof t.command !== 'string' || PLAIN_FILE_OP.test(t.command)) return null;
      return QUARANTINED_IN_SHELL.test(t.command) ? deny(reason) : null;
    default:
      return null;
  }
}

async function main() {
  const input = await readHookInput();
  const answer = decide(input, projectDir(input));
  if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (err) {
    process.stderr.write(`inbox-quarantine hook failed: ${err.message}\n`);
    process.exitCode = 1;
  }
}
