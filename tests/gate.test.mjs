// Tests for the human gate: which changes are gated (scripts/lib/gate.mjs),
// when CI lets them through, and the scripts/gate.mjs command over a real
// git history.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { APPROVAL_LABEL, gateDecision, gatedChanges } from '../scripts/lib/gate.mjs';
import { A, fixtureRoot, repoRoot, tempDir } from './helpers.mjs';

const entryText = fs.readFileSync(path.join(fixtureRoot, A), 'utf8'); // CTX-0001: unverified, E1
const withField = (text, key, value) => text.replace(new RegExp(`^${key}: .*$`, 'm'), `${key}: ${value}`);
const kinds = (changes) => changes.map((c) => c.kind);

describe('gated changes', () => {
  test('promoting status to adopted, rejected, deprecated or superseded', () => {
    for (const status of ['adopted', 'rejected', 'deprecated', 'superseded']) {
      const changes = gatedChanges(A, entryText, withField(entryText, 'status', status));
      assert.deepEqual(kinds(changes), ['status'], status);
      assert.match(changes[0].message, new RegExp(`CTX-0001: status unverified → ${status}`));
    }
  });

  test('raising evidence to E2', () => {
    const changes = gatedChanges(A, entryText, withField(entryText, 'evidence', 'E2'));
    assert.deepEqual(kinds(changes), ['evidence']);
    assert.match(changes[0].message, /evidence E1 → E2/);
  });

  test('a new entry created at a gated status or at E2', () => {
    const adopted = withField(withField(entryText, 'status', 'adopted'), 'evidence', 'E2');
    assert.deepEqual(kinds(gatedChanges(A, null, adopted)), ['status', 'evidence']);
    assert.match(gatedChanges(A, null, adopted)[0].message, /status \(new entry\) → adopted/);
  });

  test('deleting an entry', () => {
    assert.deepEqual(kinds(gatedChanges(A, entryText, null)), ['entry-deleted']);
  });

  test('any change under setups/ or playbooks/', () => {
    assert.deepEqual(kinds(gatedChanges('setups/baseline/setup.yaml', 'a', 'b')), ['product']);
    assert.deepEqual(kinds(gatedChanges('playbooks/README.md', null, 'new')), ['product']);
    assert.match(gatedChanges('setups/README.md', 'old', null)[0].message, /setups\/README\.md deleted/);
  });

  test('ungated edits', () => {
    assert.deepEqual(gatedChanges(A, entryText, withField(entryText, 'status', 'tried')), []);
    assert.deepEqual(gatedChanges(A, entryText, entryText.replace('Fixture claim text.', 'New claim text.')), []);
    assert.deepEqual(gatedChanges(A, null, entryText), []); // a new unverified entry
    assert.deepEqual(gatedChanges('entries/README.md', 'a', 'b'), []);
    assert.deepEqual(gatedChanges('README.md', 'a', null), []);
    const adopted = withField(entryText, 'status', 'adopted');
    assert.deepEqual(gatedChanges(A, adopted, adopted.replace('Fixture claim text.', 'Edited.')), []); // already adopted
  });
});

describe('gate decision', () => {
  const changes = [{ path: A, kind: 'status', message: 'CTX-0001: status unverified → adopted' }];
  const pr = (fields) => ({ name: 'pull_request', owner: 'repo-owner', ...fields });

  test('no gated changes pass on any event', () => {
    assert.equal(gateDecision([], pr({ action: 'synchronize' })).pass, true);
  });

  test('a push to main only reports', () => {
    const d = gateDecision(changes, { name: 'push' });
    assert.deepEqual([d.pass, d.reportOnly], [true, true]);
  });

  test('the owner applying the label approves', () => {
    assert.equal(gateDecision(changes, pr({ action: 'labeled', label: APPROVAL_LABEL, sender: 'repo-owner' })).pass, true);
    assert.equal(gateDecision(changes, pr({ action: 'labeled', label: APPROVAL_LABEL, sender: 'Repo-Owner' })).pass, true);
  });

  test('anyone else applying the label does not', () => {
    const d = gateDecision(changes, pr({ action: 'labeled', label: APPROVAL_LABEL, sender: 'someone-else' }));
    assert.equal(d.pass, false);
    assert.match(d.reason, /not by the repository owner/);
  });

  test('a new push, another label or a reopen needs the label applied again', () => {
    for (const fields of [{ action: 'synchronize' }, { action: 'opened' }, { action: 'reopened' },
      { action: 'labeled', label: 'other', sender: 'repo-owner' }, { action: 'unlabeled', label: 'other', sender: 'repo-owner' }]) {
      const d = gateDecision(changes, pr(fields));
      assert.equal(d.pass, false, JSON.stringify(fields));
      assert.match(d.reason, /apply it again/);
    }
  });
});

describe('gate command', () => {
  const script = path.join(repoRoot, 'scripts', 'gate.mjs');
  const gitIn = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const gateIn = (cwd, args, env = {}) => spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTIONS: '', GITHUB_EVENT_NAME: '', GITHUB_STEP_SUMMARY: '', ...env },
  });

  function repoWithPromotion() {
    const dir = tempDir('afn-gate-');
    gitIn(dir, ['init', '-q', '-b', 'main']);
    gitIn(dir, ['config', 'user.name', 'Gate Test']);
    gitIn(dir, ['config', 'user.email', 'gate-test@example.com']);
    fs.mkdirSync(path.join(dir, 'entries', 'context'), { recursive: true });
    fs.writeFileSync(path.join(dir, A), entryText);
    gitIn(dir, ['add', '.']);
    gitIn(dir, ['commit', '-q', '-m', 'base']);
    gitIn(dir, ['checkout', '-q', '-b', 'change']);
    fs.writeFileSync(path.join(dir, A), withField(entryText, 'status', 'adopted'));
    fs.mkdirSync(path.join(dir, 'setups'));
    fs.writeFileSync(path.join(dir, 'setups', 'README.md'), '# Setups\n');
    gitIn(dir, ['add', '.']);
    gitIn(dir, ['commit', '-q', '-m', 'promote and add a setup file']);
    return dir;
  }

  test('outside CI it lists the gated changes and passes', () => {
    const out = gateIn(repoWithPromotion(), ['--base', 'main']);
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, /CTX-0001: status unverified → adopted/);
    assert.match(out.stdout, /setups\/README\.md added/);
  });

  test('in a pull request it fails until the owner applies the label', () => {
    const dir = repoWithPromotion();
    const base = { GITHUB_EVENT_NAME: 'pull_request', GATE_OWNER: 'repo-owner' };
    assert.equal(gateIn(dir, ['--base', 'main'], { ...base, GATE_ACTION: 'synchronize' }).status, 1);
    const approved = gateIn(dir, ['--base', 'main'], { ...base, GATE_ACTION: 'labeled', GATE_LABEL: APPROVAL_LABEL, GATE_SENDER: 'repo-owner' });
    assert.equal(approved.status, 0, approved.stdout);
  });

  test('the job summary gets the same report', () => {
    const dir = repoWithPromotion();
    const summaryFile = path.join(tempDir('afn-summary-'), 'summary.md');
    gateIn(dir, ['--base', 'main'], { GITHUB_STEP_SUMMARY: summaryFile });
    assert.match(fs.readFileSync(summaryFile, 'utf8'), /## Human gate[\s\S]*status unverified → adopted/);
  });

  test('a new branch with no base commit has nothing to check', () => {
    const out = gateIn(repoWithPromotion(), ['--base', '0000000000000000000000000000000000000000']);
    assert.equal(out.status, 0);
  });

  test('exit 2 on bad usage or an unknown ref', () => {
    const dir = repoWithPromotion();
    assert.equal(gateIn(dir, []).status, 2);
    assert.equal(gateIn(dir, ['--base', 'no-such-ref']).status, 2);
  });
});
