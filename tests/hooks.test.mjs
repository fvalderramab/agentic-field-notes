// Tests for the hook scripts in scripts/hooks/. Each script gets the JSON
// Claude Code would send on stdin, with CLAUDE_PROJECT_DIR set to a copy of
// the fixture repo.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { MAX_BLOCKS, stopCheck } from '../scripts/hooks/stop-check.mjs';
import { A, BASELINE, copyFixture, editFrontmatter, editYaml, repoRoot, tempDir } from './helpers.mjs';

const hook = (name, root, input) => spawnSync(process.execPath, [path.join(repoRoot, 'scripts', 'hooks', `${name}.mjs`)], {
  input: typeof input === 'string' ? input : JSON.stringify(input),
  encoding: 'utf8',
  env: { ...process.env, CLAUDE_PROJECT_DIR: root },
});

const edit = (root, rel, from, to) => ({
  hook_event_name: 'PreToolUse',
  tool_name: 'Edit',
  tool_input: { file_path: path.join(root, rel), old_string: from, new_string: to },
});

describe('status-gate (PreToolUse)', () => {
  const decision = (out) => (out.stdout.trim() === '' ? null : JSON.parse(out.stdout).hookSpecificOutput);

  test('asks before promoting an entry\'s status', () => {
    const root = copyFixture();
    const out = hook('status-gate', root, edit(root, A, 'status: unverified', 'status: adopted'));
    assert.equal(out.status, 0, out.stderr);
    const d = decision(out);
    assert.equal(d.permissionDecision, 'ask');
    assert.match(d.permissionDecisionReason, /CTX-0001: status unverified → adopted/);
  });

  test('asks before writing a new entry at E2', () => {
    const root = copyFixture();
    const text = fs.readFileSync(path.join(root, A), 'utf8').replace('evidence: E1', 'evidence: E2').replace('id: CTX-0001', 'id: CTX-0003');
    const out = hook('status-gate', root, {
      tool_name: 'Write',
      tool_input: { file_path: path.join(root, 'entries/context/CTX-0003-new-entry.md'), content: text },
    });
    assert.match(decision(out).permissionDecisionReason, /CTX-0003: evidence \(new entry\) → E2/);
  });

  test('stays silent for ungated edits, other files and edits that would fail', () => {
    const root = copyFixture();
    const silent = (input) => assert.equal(hook('status-gate', root, input).stdout, '', JSON.stringify(input));
    silent(edit(root, A, 'Fixture claim text.', 'A sharper claim.'));
    silent(edit(root, 'README.md', 'x', 'y'));
    silent(edit(root, A, 'text that is not in the file', 'status: adopted'));
    silent({ tool_name: 'Edit', tool_input: { file_path: '/elsewhere/entries/context/CTX-0001-x.md', old_string: 'a', new_string: 'b' } });
    silent(edit(root, BASELINE, 'Fixture baseline', 'Changed')); // product changes are gated at merge, in CI
  });

  test('asks when it cannot read its input', () => {
    const out = hook('status-gate', copyFixture(), '{not json');
    assert.equal(out.status, 0);
    assert.equal(decision(out).permissionDecision, 'ask');
  });
});

describe('validate-on-edit (PostToolUse)', () => {
  const written = (root, rel) => ({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: path.join(root, rel) } });

  test('feeds findings back with exit 2 for a broken entry', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d.status = 'done'; });
    const out = hook('validate-on-edit', root, written(root, A));
    assert.equal(out.status, 2);
    assert.match(out.stderr, /CTX-0001-fixture-unverified-entry\.md:\d+: SCHEMA \/status/);
  });

  test('feeds findings back for a broken manifest', () => {
    const root = copyFixture();
    editYaml(root, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0999']; });
    const out = hook('validate-on-edit', root, written(root, BASELINE));
    assert.equal(out.status, 2);
    assert.match(out.stderr, /JUSTIFY_UNKNOWN/);
  });

  test('exits 0 for a clean entry and for files it does not check', () => {
    const root = copyFixture();
    assert.equal(hook('validate-on-edit', root, written(root, A)).status, 0);
    assert.equal(hook('validate-on-edit', root, written(root, 'README.md')).status, 0);
  });

  test('checks a manifest when its README is written', () => {
    const root = copyFixture();
    const readme = path.join(root, 'setups/baseline/README.md');
    fs.writeFileSync(readme, fs.readFileSync(readme, 'utf8').replace('**Why:** the tests need permissions and a hook.', ''));
    const out = hook('validate-on-edit', root, written(root, 'setups/baseline/README.md'));
    assert.equal(out.status, 2);
    assert.match(out.stderr, /EXPLAIN_MISSING .*fixture-gate/);
  });
});

describe('stop-check (Stop)', () => {
  const gitIn = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  let session = 0;
  const newSession = () => ({ session_id: `afn-test-${process.pid}-${Date.now()}-${(session += 1)}` });

  function repo({ dirty = true, check = 'process.exit(0)' } = {}) {
    const dir = tempDir('afn-stop-');
    gitIn(dir, ['init', '-q', '-b', 'main']);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ private: true, scripts: { check: `node -e "${check}"` } }));
    gitIn(dir, ['add', '.']);
    gitIn(dir, ['-c', 'user.name=Stop Test', '-c', 'user.email=stop-test@example.com', 'commit', '-q', '-m', 'base']);
    if (dirty) fs.writeFileSync(path.join(dir, 'new-file.md'), 'changed\n');
    return dir;
  }

  test('a clean tree ends the turn without running the check', () => {
    let ran = false;
    const outcome = stopCheck(newSession(), repo({ dirty: false }), () => { ran = true; return { ok: false, output: '' }; });
    assert.deepEqual([outcome.exitCode, ran], [0, false]);
  });

  test(`a failing check blocks ${MAX_BLOCKS} times, then lets the turn end with a warning`, () => {
    const root = repo();
    const input = newSession();
    const failing = () => ({ ok: false, output: 'line 1\nSCHEMA problem\n' });
    for (let i = 1; i <= MAX_BLOCKS; i += 1) {
      const outcome = stopCheck(input, root, failing);
      assert.equal(outcome.exitCode, 2);
      assert.match(outcome.stderr, new RegExp(`attempt ${i} of ${MAX_BLOCKS}[\\s\\S]*SCHEMA problem`));
    }
    const last = stopCheck(input, root, failing);
    assert.equal(last.exitCode, 0);
    assert.match(JSON.parse(last.stdout).systemMessage, /still fails/);
  });

  test('a passing check is not rerun until the tree changes again', () => {
    const root = repo();
    const input = newSession();
    let runs = 0;
    const passing = () => { runs += 1; return { ok: true, output: '' }; };
    stopCheck(input, root, passing);
    stopCheck(input, root, passing);
    assert.equal(runs, 1);
    fs.writeFileSync(path.join(root, 'new-file.md'), 'changed again, and longer\n');
    stopCheck(input, root, passing);
    assert.equal(runs, 2);
  });

  test('the script runs npm run check and blocks on failure', () => {
    const failing = hook('stop-check', repo({ check: 'console.error(\'boom\'); process.exit(1)' }), newSession());
    assert.equal(failing.status, 2);
    assert.match(failing.stderr, /boom/);
    assert.equal(hook('stop-check', repo(), newSession()).status, 0);
  });
});

describe('inbox-quarantine (PreToolUse)', () => {
  const root = '/project';
  const call = (tool_name, tool_input, extra = {}) => ({ hook_event_name: 'PreToolUse', tool_name, tool_input, ...extra });
  let decide;
  test('loads', async () => {
    ({ decide } = await import('../scripts/hooks/inbox-quarantine.mjs'));
  });

  test('denies the main session reading fetched or pasted text', () => {
    for (const input of [
      call('Read', { file_path: '/project/inbox/raw/2026-12-05-page.md' }),
      call('Read', { file_path: '/project/inbox/thread.md' }),
      call('Grep', { pattern: 'x', path: '/project/inbox' }),
      call('Glob', { pattern: 'inbox/raw/*.md' }),
      call('Bash', { command: 'cat inbox/raw/2026-12-05-page.md' }),
      call('Bash', { command: 'head -5 "inbox/processed/thread.md"' }),
      call('Bash', { command: 'mkdir -p inbox/processed && cat inbox/processed/thread.md' }),
    ]) {
      assert.equal(decide(input, root)?.hookSpecificOutput.permissionDecision, 'deny', JSON.stringify(input));
    }
  });

  test('lets the source-reader read it, and everyone read the README', () => {
    assert.equal(decide(call('Read', { file_path: '/project/inbox/raw/page.md' }, { agent_type: 'source-reader' }), root), null);
    assert.equal(decide(call('Read', { file_path: '/project/inbox/README.md' }), root), null);
  });

  test('allows fetching, moving a pasted file, and unrelated paths', () => {
    for (const input of [
      call('Bash', { command: 'node scripts/fetch-source.mjs https://example.com/page' }),
      call('Bash', { command: 'mv inbox/thread.md inbox/processed/' }),
      call('Bash', { command: 'mkdir -p inbox/processed' }),
      call('Read', { file_path: '/project/entries/inbox-notes.md' }),
      call('Grep', { pattern: 'inbox', path: '/project/scripts' }),
    ]) {
      assert.equal(decide(input, root), null, JSON.stringify(input));
    }
  });
});
