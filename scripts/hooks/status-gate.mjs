#!/usr/bin/env node
// PreToolUse hook for Write and Edit. Before Claude changes an entry in a way
// only a person may (status adopted, rejected, deprecated or superseded, or
// evidence raised to E2), it answers "ask", so you confirm the change
// yourself. In a -p run, where nobody can answer, Claude Code denies the call.
// Changes under setups/ and playbooks/ pass here: Claude drafts them, and the
// CI gate holds them until you approve the pull request.
//
// This is a guardrail, not a boundary: an edit made through the shell doesn't
// pass through here. The CI gate (scripts/gate.mjs) covers what this misses.

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { gatedChanges, isEntryPath } from '../lib/gate.mjs';
import { projectDir, readHookInput, relativeInside } from './lib.mjs';

const ask = (reason) => ({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: reason },
});

/** The file's text after the tool call, or null when it can't be worked out (the tool call would fail anyway). */
export function proposedText(toolName, toolInput, current) {
  if (toolName === 'Write') return typeof toolInput.content === 'string' ? toolInput.content : null;
  if (toolName !== 'Edit' || current === null) return null;
  const { old_string: from, new_string: to, replace_all: all } = toolInput;
  if (typeof from !== 'string' || typeof to !== 'string' || from === '' || !current.includes(from)) return null;
  return all ? current.split(from).join(to) : current.replace(from, () => to);
}

/** The hook's JSON answer for `input`, or null to let the call go ahead as usual. */
export function decide(input, root) {
  const file = input.tool_input?.file_path;
  if (typeof file !== 'string') return null;
  const rel = relativeInside(root, file);
  if (rel === null || !isEntryPath(rel)) return null;
  const abs = path.join(root, rel);
  const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  const next = proposedText(input.tool_name, input.tool_input ?? {}, current);
  if (next === null) return null;
  const changes = gatedChanges(rel, current, next).filter((c) => c.kind === 'status' || c.kind === 'evidence');
  if (changes.length === 0) return null;
  return ask(`Only a person makes this change: ${changes.map((c) => c.message).join('; ')}. Approve it only if you asked for it.`);
}

async function main() {
  let answer;
  try {
    const input = await readHookInput();
    answer = decide(input, projectDir(input));
  } catch (err) {
    // Fail toward asking: you decide whether the edit goes ahead.
    answer = ask(`The status gate couldn't check this edit (${err.message}). Approve it only if you meant to make it.`);
  }
  if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
