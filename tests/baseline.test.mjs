// Behavior tests for the scripts the baseline ships into projects
// (setups/baseline/files/). Each test builds a throwaway git repo with the
// scripts copied in, the way /bootstrap would, and runs them with sh.
// HKS-0002: a Stop hook that breaks stops gating silently, so it is tested.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { repoRoot, tempDir } from './helpers.mjs';

const FILES = path.join(repoRoot, 'setups', 'baseline', 'files');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/** A git repo with one commit and the baseline's scripts copied in. `check` replaces scripts/check when given. */
function project({ check } = {}) {
  const dir = tempDir('afn-baseline-');
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'Test');
  for (const rel of ['scripts/check', 'scripts/check-private.sh', '.claude/hooks/stop-check.sh', '.gitignore']) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.copyFileSync(path.join(FILES, rel), path.join(dir, rel));
  }
  if (check !== undefined) fs.writeFileSync(path.join(dir, 'scripts/check'), check);
  fs.writeFileSync(path.join(dir, 'README.md'), 'readme\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'start');
  return dir;
}

let sessions = 0;

/** Run the Stop hook in `dir` the way Claude Code would, with its own temp dir for state. */
function stopHook(dir, session = `s${(sessions += 1)}`, stateDir = tempDir('afn-state-')) {
  const out = spawnSync('sh', [path.join(dir, '.claude/hooks/stop-check.sh')], {
    cwd: dir,
    input: JSON.stringify({ hook_event_name: 'Stop', session_id: session, stop_hook_active: false }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, TMPDIR: stateDir },
  });
  return { status: out.status, stdout: out.stdout, stderr: out.stderr, session, stateDir };
}

/** A scripts/check that records each run in a counter file outside the repo, prints a line, and exits with `exit`. */
function countingCheck(exit) {
  const counter = path.join(tempDir('afn-runs-'), 'runs');
  return { counter, script: `#!/bin/sh\necho run >> "${counter}"\necho "check output line"\nexit ${exit}\n` };
}
const runs = (counter) => (fs.existsSync(counter) ? fs.readFileSync(counter, 'utf8').trim().split('\n').length : 0);

describe('stop-check.sh (the baseline Stop hook)', () => {
  test('lets the turn end when nothing changed, without running the check', () => {
    const { counter, script } = countingCheck(1);
    const dir = project({ check: script });
    assert.equal(stopHook(dir).status, 0);
    assert.equal(runs(counter), 0);
  });

  test('lets the turn end when the check passes, and skips the rerun for the same changes', () => {
    const { counter, script } = countingCheck(0);
    const dir = project({ check: script });
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    const first = stopHook(dir);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(stopHook(dir, first.session, first.stateDir).status, 0);
    assert.equal(runs(counter), 1);
    fs.writeFileSync(path.join(dir, 'new.txt'), 'another change\n');
    assert.equal(stopHook(dir, first.session, first.stateDir).status, 0);
    assert.equal(runs(counter), 2, 'a new change runs the check again');
  });

  test('blocks with exit 2 and the check output when the check fails', () => {
    const dir = project({ check: countingCheck(1).script });
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    const out = stopHook(dir);
    assert.equal(out.status, 2);
    assert.match(out.stderr, /scripts\/check fails \(attempt 1 of 3/);
    assert.match(out.stderr, /check output line/);
  });

  test('a test tool exiting 1 still blocks: the hook translates it to exit 2', () => {
    const dir = project({ check: '#!/bin/sh\nexit 1\n' });
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    assert.equal(stopHook(dir).status, 2);
  });

  test('after three blocks it lets the turn end and tells the person', () => {
    const dir = project({ check: '#!/bin/sh\necho still broken\nexit 1\n' });
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    const first = stopHook(dir);
    const statuses = [first.status];
    for (let i = 0; i < 3; i += 1) statuses.push(stopHook(dir, first.session, first.stateDir).status);
    assert.deepEqual(statuses, [2, 2, 2, 0]);
    const last = stopHook(dir, first.session, first.stateDir);
    assert.equal(last.status, 2, 'the count starts again after giving up');
  });

  test('the give-up message is JSON on stdout', () => {
    const dir = project({ check: '#!/bin/sh\nexit 1\n' });
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    const first = stopHook(dir);
    stopHook(dir, first.session, first.stateDir);
    stopHook(dir, first.session, first.stateDir);
    const out = stopHook(dir, first.session, first.stateDir);
    assert.equal(out.status, 0);
    assert.match(JSON.parse(out.stdout).systemMessage, /still fails after 3 attempts/);
  });

  test('does nothing in a project without scripts/check', () => {
    const dir = project();
    fs.rmSync(path.join(dir, 'scripts/check'));
    fs.writeFileSync(path.join(dir, 'new.txt'), 'change\n');
    assert.equal(stopHook(dir).status, 0);
  });

  test('does nothing outside a git repository', () => {
    const dir = tempDir('afn-nogit-');
    fs.mkdirSync(path.join(dir, '.claude/hooks'), { recursive: true });
    fs.copyFileSync(path.join(FILES, '.claude/hooks/stop-check.sh'), path.join(dir, '.claude/hooks/stop-check.sh'));
    assert.equal(stopHook(dir).status, 0);
  });
});

describe('check-private.sh and the seeded scripts/check', () => {
  const check = (dir) => spawnSync('sh', ['scripts/check'], { cwd: dir, encoding: 'utf8' });

  test('passes in a clean project', () => {
    const out = check(project());
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, /all checks passed/);
  });

  test('git ignores private/ and .env files', () => {
    const dir = project();
    fs.mkdirSync(path.join(dir, 'private'));
    fs.writeFileSync(path.join(dir, 'private/profile.yaml'), 'name: real\n');
    fs.writeFileSync(path.join(dir, '.env'), 'KEY=secret\n');
    assert.equal(git(dir, 'status', '--porcelain'), '');
  });

  test('fails when git tracks a file under private/, even after a forced add', () => {
    const dir = project();
    fs.mkdirSync(path.join(dir, 'private'));
    fs.writeFileSync(path.join(dir, 'private/profile.yaml'), 'name: real\n');
    git(dir, 'add', '-f', 'private/profile.yaml');
    const out = check(dir);
    assert.equal(out.status, 1);
    assert.match(out.stderr, /private\/profile\.yaml/);
  });

  test('fails when git tracks a .env file at any depth', () => {
    const dir = project();
    fs.mkdirSync(path.join(dir, 'app'));
    fs.writeFileSync(path.join(dir, 'app/.env.local'), 'KEY=secret\n');
    git(dir, 'add', '-f', 'app/.env.local');
    const out = check(dir);
    assert.equal(out.status, 1);
    assert.match(out.stderr, /app\/\.env\.local/);
  });

  test('allows a tracked .env.example', () => {
    const dir = project();
    fs.writeFileSync(path.join(dir, '.env.example'), 'KEY=\n');
    git(dir, 'add', '.env.example');
    assert.equal(check(dir).status, 0);
  });
});
