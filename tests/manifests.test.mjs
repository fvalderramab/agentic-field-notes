// Tests for setup and playbook manifests (scripts/lib/manifests.mjs through
// validateRepo). The fixture repo holds a baseline, an L2 overlay and a
// playbook that cite the fixture entries; each case changes one thing.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { isManifestPath } from '../scripts/lib/manifests.mjs';
import {
  A, BASELINE, L2, PLAYBOOK, T, TODAY, copyFixture, editFrontmatter, editText, editYaml, move, mutationCases, repoRoot, run,
} from './helpers.mjs';

const WEB = 'setups/project-types/web/setup.yaml';

function writeYaml(root, rel, text) {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
}

// [name, mutation, expected codes, file the first finding must point at]
const cases = [
  // schema
  ['unknown top-level key', (r) => editYaml(r, BASELINE, (d) => { d.owner = 'someone'; }), ['SCHEMA']],
  ['item without justified_by', (r) => editYaml(r, BASELINE, (d) => { delete d.items[0].justified_by; }), ['SCHEMA']],
  ['empty justified_by', (r) => editYaml(r, BASELINE, (d) => { d.items[0].justified_by = []; }), ['SCHEMA']],
  ['version that is not x.y.z', (r) => editYaml(r, BASELINE, (d) => { d.version = '1.0'; }), ['SCHEMA']],
  ['uses in a setup item', (r) => editYaml(r, BASELINE, (d) => { d.items[0].uses = ['l2/fixture-pr-only']; }), ['SCHEMA']],
  ['axis on the baseline', (r) => editYaml(r, BASELINE, (d) => { d.axis = 'autonomy'; }), ['SCHEMA']],
  // location and identity
  ['level that does not match the folder', (r) => editYaml(r, L2, (d) => { d.level = 'L3'; }), ['MANIFEST_LOCATION'], L2],
  ['kind that does not match the folder', (r) => editYaml(r, PLAYBOOK, (d) => { d.kind = 'baseline'; }), ['MANIFEST_LOCATION', 'SCHEMA'], PLAYBOOK],
  ['manifest outside the known locations', (r) => move(r, BASELINE, 'setups/misc/setup.yaml'), ['MANIFEST_LOCATION'], 'setups/misc/setup.yaml'],
  ['id that is not the folder name', (r) => editYaml(r, L2, (d) => { d.id = 'l2-unattended'; }), ['MANIFEST_ID', 'REQUIRES_UNKNOWN', 'USES_UNKNOWN'], L2],
  ['two manifests with the same id', (r) => fs.cpSync(path.join(r, 'setups/autonomy/l2'), path.join(r, 'setups/autonomy/l3'), { recursive: true }), ['MANIFEST_ID', 'MANIFEST_LOCATION'], L2],
  ['duplicate item id', (r) => editYaml(r, BASELINE, (d) => { d.items[1].id = 'fixture-instructions'; }), ['ITEM_DUPLICATE']],
  // evidence links
  ['justified_by names no entry', (r) => editYaml(r, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0999']; }), ['JUSTIFY_UNKNOWN']],
  ['justified_by names a superseded entry', (r) => editYaml(r, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0002']; }), ['JUSTIFY_RETIRED']],
  ['justified_by names a rejected entry', (r) => editFrontmatter(r, T, (d) => { d.status = 'rejected'; }), ['JUSTIFY_RETIRED'], PLAYBOOK],
  // requires
  ['requires names no manifest', (r) => editYaml(r, L2, (d) => { d.requires = ['baseline', 'l1']; }), ['REQUIRES_UNKNOWN'], L2],
  ['requires names the manifest itself', (r) => editYaml(r, L2, (d) => { d.requires = ['baseline', 'l2']; }), ['REQUIRES_UNKNOWN'], L2],
  ['requires names a playbook', (r) => writeYaml(r, WEB, [
    'id: web', 'kind: overlay', 'axis: project-type', 'title: "Fixture web overlay"',
    'summary: "Synthetic overlay for one test; not a real setup."', 'version: 0.1.0', 'requires: [baseline, new-project]',
    'items:', '  - id: fixture-web', '    title: "Fixture item for one test"', '    justified_by: [CTX-0001]', '',
  ].join('\n')), ['REQUIRES_UNKNOWN'], WEB],
  ['requires that form a cycle', (r) => editYaml(r, BASELINE, (d) => { d.requires = ['l2']; }), ['REQUIRES_UNKNOWN'], L2],
  // uses
  ['uses an item that does not exist', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].uses = ['baseline/no-such-item']; }), ['USES_UNKNOWN'], PLAYBOOK],
  ['uses a manifest that does not exist', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].uses = ['l9/fixture-instructions']; }), ['USES_UNKNOWN'], PLAYBOOK],
  ['uses a manifest missing from requires', (r) => editYaml(r, PLAYBOOK, (d) => { d.requires = ['baseline']; }), ['USES_UNKNOWN'], PLAYBOOK],
  // parsing (the manifests that require the broken one then point at an id that no longer parses)
  ['unparseable YAML', (r) => editText(r, BASELINE, (t) => t.replace('title: "Fixture baseline"', 'title: ["Fixture baseline"')), ['MANIFEST_YAML', 'REQUIRES_UNKNOWN', 'USES_UNKNOWN']],
  ['duplicate YAML key', (r) => editText(r, L2, (t) => t.replace('version: 0.1.0\n', 'version: 0.1.0\nversion: 0.2.0\n')), ['MANIFEST_YAML', 'REQUIRES_UNKNOWN', 'USES_UNKNOWN'], L2],
];

describe('each manifest rule catches its mutation', () => {
  mutationCases(test, cases, BASELINE);
});

describe('messages and lines', () => {
  const finding = (root, code) => run(root).findings.find((f) => f.code === code);

  test('a superseded entry names its replacement', () => {
    const root = copyFixture();
    editYaml(root, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0002']; });
    assert.match(finding(root, 'JUSTIFY_RETIRED').message, /CTX-0002 is superseded; cite CTX-0001 instead/);
  });

  test('a deprecated entry gives its reason', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { Object.assign(d, { status: 'deprecated', deprecated_reason: 'The feature was removed.' }); });
    assert.match(finding(root, 'JUSTIFY_RETIRED').message, /CTX-0001 is deprecated \(The feature was removed\.\)/);
  });

  test('a cycle is spelled out', () => {
    const root = copyFixture();
    editYaml(root, BASELINE, (d) => { d.requires = ['l2']; });
    assert.match(finding(root, 'REQUIRES_UNKNOWN').message, /cycle: l2 → baseline → l2/);
  });

  test('a finding points at the offending line', () => {
    const root = copyFixture();
    editText(root, BASELINE, (t) => t.replace('justified_by: [HKS-0001]', 'justified_by: [HKS-0999]'));
    const expected = fs.readFileSync(path.join(root, BASELINE), 'utf8').split('\n').findIndex((l) => l.includes('HKS-0999')) + 1;
    assert.equal(finding(root, 'JUSTIFY_UNKNOWN').line, expected);
  });
});

describe('things that must pass', () => {
  test('limiting to one manifest still resolves references across the repo', () => {
    const root = copyFixture();
    editYaml(root, BASELINE, (d) => { d.owner = 'someone'; }); // broken, but not checked
    const result = run(root, { files: [path.join(root, PLAYBOOK)] });
    assert.equal(result.manifests, 1);
    assert.equal(result.checked, 0);
    assert.deepEqual(result.findings, []);
  });

  test('a files/ folder beside a manifest is not searched for manifests', () => {
    const root = copyFixture();
    writeYaml(root, 'setups/baseline/files/playbook.yaml', 'not: a manifest\n');
    const result = run(root);
    assert.equal(result.manifests, 3);
    assert.deepEqual(result.findings, []);
  });

  test('a project-type overlay validates', () => {
    const root = copyFixture();
    writeYaml(root, WEB, [
      'id: web', 'kind: overlay', 'axis: project-type', 'title: "Fixture web overlay"',
      'summary: "Synthetic overlay for one test; not a real setup."', 'version: 0.1.0', 'requires: [baseline]',
      'items:', '  - id: fixture-web', '    title: "Fixture item for one test"', '    justified_by: [CTX-0001]', '',
    ].join('\n'));
    assert.deepEqual(run(root).findings, []);
  });

  test('isManifestPath recognizes manifest files only', () => {
    assert.ok(isManifestPath('setups/baseline/setup.yaml'));
    assert.ok(isManifestPath('playbooks/new-project/playbook.yaml'));
    assert.ok(!isManifestPath('setups/README.md'));
    assert.ok(!isManifestPath('entries/context/setup.yaml'));
  });

  test('the command line accepts a manifest path', () => {
    const root = copyFixture();
    const out = spawnSync(process.execPath, [path.join(repoRoot, 'scripts', 'validate.mjs'), '--root', root, '--today', TODAY, path.join(root, L2)], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_ACTIONS: '' },
    });
    assert.equal(out.status, 0, out.stdout + out.stderr);
    assert.match(out.stderr, /0 entries and 1 manifest checked, 0 problems/);
  });
});
