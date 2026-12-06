#!/usr/bin/env node
// Lists the changes between --base and HEAD that only a person may approve
// (see scripts/lib/gate.mjs) and, in a pull request's CI run, decides whether
// the human gate passes. Outside CI it only reports.
//
// Usage: node scripts/gate.mjs --base <ref> [--head <ref>]
// The CI workflow passes the event through the environment: GITHUB_EVENT_NAME,
// GATE_ACTION, GATE_LABEL, GATE_SENDER and GATE_OWNER.
// Exit codes: 0 pass or report only, 1 approval needed, 2 usage or git error.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { gateDecision, gatedChanges } from './lib/gate.mjs';

const USAGE = 'usage: node scripts/gate.mjs --base <ref> [--head <ref>]';
const ZERO_SHA = /^0+$/;

class UsageError extends Error {}

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** A file's content at a commit, or null if it doesn't exist there. */
function show(cwd, commit, file) {
  try {
    return git(cwd, ['show', `${commit}:${file}`]);
  } catch {
    return null;
  }
}

/** Gated changes between the merge base of base and head, and head. */
export function collectChanges(cwd, base, head = 'HEAD') {
  const mergeBase = git(cwd, ['merge-base', base, head]).trim();
  const diff = git(cwd, ['diff', '--name-status', '--no-renames', '-z', mergeBase, head]);
  const fields = diff.split('\0').filter(Boolean);
  const changes = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [status, file] = [fields[i], fields[i + 1]];
    const before = status === 'A' ? null : show(cwd, mergeBase, file);
    const after = status === 'D' ? null : show(cwd, head, file);
    changes.push(...gatedChanges(file, before, after));
  }
  return changes;
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--base' || arg === '--head') {
      if (i + 1 >= argv.length) throw new UsageError(`${arg} needs a value`);
      opts[arg.slice(2)] = argv[(i += 1)];
    } else throw new UsageError(`unknown argument ${arg}`);
  }
  return opts;
}

// File names come from the diff. Control characters are replaced so that a
// crafted name can't start a new log line, and with it a workflow command.
const printable = (s) => s.replace(/[\u0000-\u001f\u007f]/g, '?');

function summary(changes, decision) {
  const lines = ['## Human gate', '', decision.reason, ''];
  if (changes.length > 0) {
    lines.push('Changes only the repository owner approves:', '');
    for (const c of changes) lines.push(`- ${printable(c.message)}`);
    lines.push('');
  }
  return lines.join('\n');
}

function main(argv, env) {
  let opts;
  try {
    opts = parseArgs(argv);
    if (opts.help) {
      console.log(USAGE);
      return 0;
    }
    if (!opts.base) throw new UsageError('--base is required');
  } catch (err) {
    console.error(`gate: ${err.message}\n${USAGE}`);
    return 2;
  }
  if (ZERO_SHA.test(opts.base)) {
    console.log('gate: no base commit to compare against (a new branch); nothing to check.');
    return 0;
  }
  let changes;
  try {
    changes = collectChanges(process.cwd(), opts.base, opts.head ?? 'HEAD');
  } catch (err) {
    console.error(`gate: git failed: ${(err.stderr || err.message).toString().trim()}`);
    return 2;
  }
  const decision = gateDecision(changes, {
    name: env.GITHUB_EVENT_NAME,
    action: env.GATE_ACTION,
    label: env.GATE_LABEL,
    sender: env.GATE_SENDER,
    owner: env.GATE_OWNER,
  });
  const text = summary(changes, decision);
  console.log(text);
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${text}\n`);
  if (!decision.pass && env.GITHUB_ACTIONS === 'true') console.log(`::error title=Human gate::${decision.reason}`);
  return decision.pass ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), process.env);
}
