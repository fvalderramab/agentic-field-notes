#!/usr/bin/env node
// Stop hook. Before Claude ends a turn with changes in the working tree, it
// runs `npm run check`. On failure it exits 2 with the tail of the output, so
// Claude keeps working and fixes it. After MAX_BLOCKS blocks in one session it
// lets the turn end and warns you instead, so a check Claude can't fix can't
// loop forever. It skips the run when nothing changed since the last passing
// check in this session.
//
// It runs the full check because the whole suite takes under ~10 s. If that
// stops being true, check only the changed files here and leave the full
// suite to CI (ROADMAP.md, M2).

import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { projectDir, readHookInput } from './lib.mjs';

export const MAX_BLOCKS = 3;
const TAIL_LINES = 40;

/** A fingerprint of the working tree's changes, or null when it has none (or isn't a git repo). */
export function changeFingerprint(root) {
  const status = spawnSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: root, encoding: 'utf8' });
  if (status.status !== 0 || status.stdout === '') return null;
  const hash = crypto.createHash('sha256').update(status.stdout);
  const fields = status.stdout.split('\0').filter(Boolean);
  for (let i = 0; i < fields.length; i += 1) {
    const code = fields[i].slice(0, 2);
    const file = path.join(root, fields[i].slice(3));
    if (code.startsWith('R') || code.startsWith('C')) i += 1; // the next field is the old path
    try {
      const stat = fs.statSync(file);
      hash.update(`${file}:${stat.size}:${stat.mtimeMs}`);
    } catch {
      hash.update(`${file}:gone`);
    }
  }
  return hash.digest('hex');
}

function statePath(sessionId) {
  const safe = String(sessionId || 'no-session').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 100);
  return path.join(os.tmpdir(), `afn-stop-check-${safe}.json`);
}

function readState(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { blocks: 0, passed: null };
  }
}

const tail = (text) => text.trimEnd().split('\n').slice(-TAIL_LINES).join('\n');

/**
 * Decide what the hook does. Returns { exitCode, stderr?, stdout? }.
 * `runCheck(root)` runs the checks and returns { ok, output }.
 */
export function stopCheck(input, root, runCheck) {
  const fingerprint = changeFingerprint(root);
  if (fingerprint === null) return { exitCode: 0 };
  const file = statePath(input.session_id);
  const state = readState(file);
  if (state.passed === fingerprint) return { exitCode: 0 };

  const { ok, output } = runCheck(root);
  if (ok) {
    fs.writeFileSync(file, JSON.stringify({ blocks: 0, passed: fingerprint }));
    return { exitCode: 0 };
  }
  const blocks = state.blocks + 1;
  if (blocks > MAX_BLOCKS) {
    fs.writeFileSync(file, JSON.stringify({ blocks: 0, passed: null }));
    const systemMessage = `npm run check still fails after ${MAX_BLOCKS} attempts in this session, so Claude was allowed to stop. Run it yourself before you commit.`;
    return { exitCode: 0, stdout: `${JSON.stringify({ systemMessage })}\n` };
  }
  fs.writeFileSync(file, JSON.stringify({ blocks, passed: null }));
  return {
    exitCode: 2,
    stderr: `npm run check fails (attempt ${blocks} of ${MAX_BLOCKS} before you may stop anyway). Fix these problems, then finish:\n\n${tail(output)}\n`,
  };
}

function runNpmCheck(root) {
  const result = spawnSync('npm', ['run', '--silent', 'check'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
    maxBuffer: 16 * 1024 * 1024,
  });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}${result.error ? String(result.error) : ''}` };
}

async function main() {
  const input = await readHookInput();
  const outcome = stopCheck(input, projectDir(input), runNpmCheck);
  if (outcome.stdout) process.stdout.write(outcome.stdout);
  if (outcome.stderr) process.stderr.write(outcome.stderr);
  return outcome.exitCode;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (err) {
    process.stderr.write(`stop-check hook failed: ${err.message}\n`);
    process.exitCode = 1; // a non-blocking error: shown, and Claude may stop
  }
}
