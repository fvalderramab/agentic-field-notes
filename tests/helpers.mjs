// Shared test helpers: copy the fixture mini-repo, change one thing, validate.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';
import { validateRepo } from '../scripts/validate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, '..');
export const fixtureRoot = path.join(here, 'fixtures', 'repo');
export const TODAY = '2026-12-05';

// Fixture entries.
export const A = 'entries/context/CTX-0001-fixture-unverified-entry.md'; // unverified, E1
export const S = 'entries/context/CTX-0002-fixture-superseded-entry.md'; // superseded by A
export const T = 'entries/hooks-verification/HKS-0001-fixture-tested-entry.md'; // tried, E2 via EXP-0001

// Fixture manifests.
export const BASELINE = 'setups/baseline/setup.yaml';
export const L2 = 'setups/autonomy/l2/setup.yaml';
export const PLAYBOOK = 'playbooks/new-project/playbook.yaml';

const tempDirs = [];
after(() => tempDirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

/** A fresh, empty temp directory removed after the test file finishes. */
export function tempDir(prefix = 'afn-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

/** A writable copy of the fixture mini-repo. */
export function copyFixture() {
  const dir = tempDir('afn-validate-');
  fs.cpSync(fixtureRoot, dir, { recursive: true });
  return dir;
}

export const run = (root, opts = {}) => validateRepo({ root, today: TODAY, ...opts });
export const codeSet = (result) => [...new Set(result.findings.map((f) => f.code))].sort();

export function editText(root, rel, fn) {
  const file = path.join(root, rel);
  const before = fs.readFileSync(file, 'utf8');
  const changed = fn(before);
  assert.notEqual(changed, before, `edit to ${rel} changed nothing`);
  fs.writeFileSync(file, changed);
}

export function editFrontmatter(root, rel, fn) {
  editText(root, rel, (text) => {
    const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
    const data = parse(m[1]);
    fn(data);
    return `---\n${stringify(data)}---\n${text.slice(m[0].length)}`;
  });
}

/** Parse a whole-file YAML manifest, let `fn` change it, write it back. */
export function editYaml(root, rel, fn) {
  editText(root, rel, (text) => {
    const data = parse(text);
    fn(data);
    return stringify(data);
  });
}

export function move(root, from, to) {
  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
  fs.renameSync(path.join(root, from), path.join(root, to));
}

/**
 * Run table-driven mutation cases: [name, mutate(root), expected codes, file
 * the first finding of the first expected code must point at]. Each case gets
 * its own fixture copy, and the exact set of codes must match.
 */
export function mutationCases(test, cases, defaultFile) {
  for (const [name, mutate, expected, file = defaultFile] of cases) {
    test(name, () => {
      const root = copyFixture();
      mutate(root);
      const result = run(root);
      assert.deepEqual(codeSet(result), [...expected].sort(), JSON.stringify(result.findings, null, 2));
      const first = result.findings.find((f) => f.code === expected[0]);
      assert.equal(path.relative(root, first.file).split(path.sep).join('/'), file);
    });
  }
}
