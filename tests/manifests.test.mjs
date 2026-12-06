// Tests for setup and playbook manifests (scripts/lib/manifests.mjs through
// validateRepo). The fixture repo holds a baseline, an L2 overlay and a
// playbook that cite the fixture entries; each case changes one thing.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { filePathProblem, isManifestPath, owningManifest } from '../scripts/lib/manifests.mjs';
import {
  A, BASELINE, L2, PLAYBOOK, T, TODAY, copyFixture, editFrontmatter, editText, editYaml, move, mutationCases, repoRoot, run,
} from './helpers.mjs';

const WEB = 'setups/project-types/web/setup.yaml';
const BASELINE_README = 'setups/baseline/README.md';
const STOP_HOOK = 'sh "$CLAUDE_PROJECT_DIR/.claude/hooks/check.sh"';

function writeYaml(root, rel, text) {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
}

/** A README section for one item, with the four labelled parts. */
const section = (id) => [`### \`${id}\``, '', '**What it does:** a fixture.', '', '**Why:** a test needs it.', '', '**How I use it:** nothing to do.', '', '**When not to:** outside the tests.', ''];

/** A project-type overlay for one test, with its README. */
function writeWeb(root, requires) {
  writeYaml(root, WEB, [
    'id: web', 'kind: overlay', 'axis: project-type', 'title: "Fixture web overlay"',
    'summary: "Synthetic overlay for one test; not a real setup."', 'version: 0.1.0', `requires: [${requires.join(', ')}]`,
    'items:', '  - id: fixture-web', '    title: "Fixture item for one test"', '    justified_by: [CTX-0001]', '',
  ].join('\n'));
  writeYaml(root, path.posix.join(path.posix.dirname(WEB), 'README.md'), ['# Fixture web overlay', '', '## Items', '', ...section('fixture-web')].join('\n'));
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
  ['manifest outside the known locations', (r) => move(r, 'setups/baseline', 'setups/misc'), ['MANIFEST_LOCATION'], 'setups/misc/setup.yaml'],
  ['id that is not the folder name', (r) => editYaml(r, L2, (d) => { d.id = 'l2-unattended'; }), ['MANIFEST_ID', 'REQUIRES_UNKNOWN', 'USES_UNKNOWN'], L2],
  ['two manifests with the same id', (r) => fs.cpSync(path.join(r, 'setups/autonomy/l2'), path.join(r, 'setups/autonomy/l3'), { recursive: true }), ['MANIFEST_ID', 'MANIFEST_LOCATION', 'SETTINGS_CONFLICT'], L2],
  ['duplicate item id', (r) => editYaml(r, BASELINE, (d) => { d.items[1].id = 'fixture-instructions'; }), ['ITEM_DUPLICATE', 'EXPLAIN_SECTION']],
  // evidence links
  ['justified_by names no entry', (r) => editYaml(r, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0999']; }), ['JUSTIFY_UNKNOWN']],
  ['justified_by names a superseded entry', (r) => editYaml(r, BASELINE, (d) => { d.items[0].justified_by = ['CTX-0002']; }), ['JUSTIFY_RETIRED']],
  ['justified_by names a rejected entry', (r) => editFrontmatter(r, T, (d) => { d.status = 'rejected'; }), ['JUSTIFY_RETIRED'], PLAYBOOK],
  // requires
  ['requires names no manifest', (r) => editYaml(r, L2, (d) => { d.requires = ['baseline', 'l1']; }), ['REQUIRES_UNKNOWN'], L2],
  ['requires names the manifest itself', (r) => editYaml(r, L2, (d) => { d.requires = ['baseline', 'l2']; }), ['REQUIRES_UNKNOWN'], L2],
  ['requires names a playbook', (r) => writeWeb(r, ['baseline', 'new-project']), ['REQUIRES_UNKNOWN'], WEB],
  ['requires that form a cycle', (r) => editYaml(r, BASELINE, (d) => { d.requires = ['l2']; }), ['REQUIRES_UNKNOWN'], L2],
  // uses
  ['uses an item that does not exist', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].uses = ['baseline/no-such-item']; }), ['USES_UNKNOWN'], PLAYBOOK],
  ['uses a manifest that does not exist', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].uses = ['l9/fixture-instructions']; }), ['USES_UNKNOWN'], PLAYBOOK],
  ['uses a manifest missing from requires', (r) => editYaml(r, PLAYBOOK, (d) => { d.requires = ['baseline']; }), ['USES_UNKNOWN'], PLAYBOOK],
  // parsing (the manifests that require the broken one then point at an id that no longer parses)
  ['unparseable YAML', (r) => editText(r, BASELINE, (t) => t.replace('title: "Fixture baseline"', 'title: ["Fixture baseline"')), ['MANIFEST_YAML', 'REQUIRES_UNKNOWN', 'USES_UNKNOWN', 'HOOK_SCRIPT']],
  // files
  ['a file path that climbs out of the project', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: '../escape.md', mode: 'seeded' }); }), ['FILE_PATH']],
  ['an absolute file path', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: '/etc/motd', mode: 'seeded' }); }), ['FILE_PATH']],
  ['a file path inside .git', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: '.git/hooks/pre-commit', mode: 'managed' }); }), ['FILE_PATH']],
  ['shipping the settings file itself', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: '.claude/settings.json', mode: 'managed' }); }), ['FILE_PATH']],
  ['shipping the lockfile', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: '.claude/setup.lock.json', mode: 'managed' }); }), ['FILE_PATH']],
  ['a listed file that does not exist', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files.push({ path: 'docs/missing.md', mode: 'seeded' }); }), ['FILE_MISSING']],
  ['a file that no item lists', (r) => writeYaml(r, 'setups/baseline/files/extra.md', '# Extra\n'), ['FILE_ORPHAN']],
  ['two items ship the same file', (r) => editYaml(r, BASELINE, (d) => { d.items[1].files.push({ path: 'CLAUDE.md', mode: 'managed' }); }), ['FILE_DUPLICATE']],
  ['two setups ship the same file', (r) => {
    writeYaml(r, 'setups/autonomy/l2/files/AGENTS.md', '# AGENTS.md\n');
    editYaml(r, L2, (d) => { d.items[0].files = [{ path: 'AGENTS.md', mode: 'seeded' }]; });
  }, ['FILE_DUPLICATE'], L2],
  ['an executable file not marked executable', (r) => editYaml(r, BASELINE, (d) => { delete d.items[1].files[0].executable; }), ['FILE_EXEC']],
  ['a file marked executable that is not', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files[0].executable = true; }), ['FILE_EXEC']],
  ['an unknown file mode', (r) => editYaml(r, BASELINE, (d) => { d.items[0].files[0].mode = 'owned'; }), ['SCHEMA']],
  ['files in a playbook step', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].files = [{ path: 'CLAUDE.md', mode: 'managed' }]; }), ['SCHEMA'], PLAYBOOK],
  // settings
  ['a settings key that is not allowed', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.env = { DEBUG: '1' }; }), ['SCHEMA']],
  ['an unknown hook event', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.hooks.OnStop = d.items[1].settings.hooks.Stop; delete d.items[1].settings.hooks.Stop; }), ['SCHEMA']],
  ['a hook handler type that is not command', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.hooks.Stop[0].hooks[0].type = 'http'; }), ['SCHEMA']],
  ['a malformed permission rule', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.permissions.deny = ['read .env']; }), ['SCHEMA']],
  ['settings in a playbook step', (r) => editYaml(r, PLAYBOOK, (d) => { d.items[0].settings = { permissions: { deny: ['Read(./.env)'] } }; }), ['SCHEMA'], PLAYBOOK],
  ['a rule allowed in one setup and denied in another', (r) => editYaml(r, L2, (d) => { d.items[0].settings.permissions = { allow: ['Read(./.env)'] }; }), ['SETTINGS_CONFLICT'], L2],
  ['the same rule in two items', (r) => editYaml(r, BASELINE, (d) => { d.items[0].settings = { permissions: { deny: ['Read(./.env)'] } }; }), ['SETTINGS_CONFLICT']],
  ['the same hook in two setups', (r) => editYaml(r, L2, (d) => { d.items[0].settings.hooks = { Stop: [{ hooks: [{ type: 'command', command: STOP_HOOK }] }] }; }), ['SETTINGS_CONFLICT'], L2],
  ['a hook that runs a script no setup ships', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.hooks.Stop[0].hooks[0].command = 'sh "$CLAUDE_PROJECT_DIR/.claude/hooks/missing.sh"'; }), ['HOOK_SCRIPT']],
  ['a hook that runs a script from a setup it does not require', (r) => {
    writeYaml(r, 'setups/autonomy/l2/files/.claude/hooks/l2.sh', 'exit 0\n');
    editYaml(r, L2, (d) => { d.items[0].files = [{ path: '.claude/hooks/l2.sh', mode: 'managed' }]; });
    editYaml(r, BASELINE, (d) => { d.items[1].settings.hooks.Stop[0].hooks[0].command = 'sh "${CLAUDE_PROJECT_DIR}/.claude/hooks/l2.sh"'; });
  }, ['HOOK_SCRIPT']],
  ['a matcher on Stop', (r) => editYaml(r, BASELINE, (d) => { d.items[1].settings.hooks.Stop[0].matcher = '*'; }), ['HOOK_MATCHER']],
  // explanations
  ['a setup without a README', (r) => fs.rmSync(path.join(r, BASELINE_README)), ['EXPLAIN_MISSING']],
  ['a playbook without a README', (r) => fs.rmSync(path.join(r, 'playbooks/new-project/README.md')), ['EXPLAIN_MISSING'], PLAYBOOK],
  ['an item without a README section', (r) => editText(r, BASELINE_README, (t) => t.slice(0, t.indexOf('### `fixture-gate`'))), ['EXPLAIN_MISSING']],
  ['a section without one of its four parts', (r) => editText(r, BASELINE_README, (t) => t.replace('**When not to:** never outside the tests.\n\n### `fixture-gate`', '### `fixture-gate`')), ['EXPLAIN_MISSING'], BASELINE_README],
  ['a part with nothing after its label', (r) => editText(r, BASELINE_README, (t) => t.replace('**Why:** the tests need a managed and a seeded file.', '**Why:**')), ['EXPLAIN_MISSING'], BASELINE_README],
  ['a section for an item that does not exist', (r) => editText(r, BASELINE_README, (t) => `${t}\n${section('fixture-ghost').join('\n')}`), ['EXPLAIN_SECTION'], BASELINE_README],
  ['two sections for one item', (r) => editText(r, BASELINE_README, (t) => `${t}\n${section('fixture-gate').join('\n')}`), ['EXPLAIN_SECTION'], BASELINE_README],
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

  test('a contradiction names both lists and the other item', () => {
    const root = copyFixture();
    editYaml(root, L2, (d) => { d.items[0].settings.permissions = { allow: ['Read(./.env)'] }; });
    assert.match(finding(root, 'SETTINGS_CONFLICT').message, /Read\(\.\/\.env\) is in allow here but in deny of baseline\/fixture-gate/);
  });

  test('a missing hook script is named', () => {
    const root = copyFixture();
    editYaml(root, BASELINE, (d) => { d.items[1].settings.hooks.Stop[0].hooks[0].command = 'sh "$CLAUDE_PROJECT_DIR/.claude/hooks/missing.sh"'; });
    assert.match(finding(root, 'HOOK_SCRIPT').message, /runs \.claude\/hooks\/missing\.sh/);
  });

  test('a section lacking parts names them', () => {
    const root = copyFixture();
    editText(root, BASELINE_README, (t) => t.replace('**How I use it:** nothing to do; the tests read it.\n\n**When not to:** never outside the tests.\n\n### `fixture-gate`', '### `fixture-gate`'));
    assert.match(finding(root, 'EXPLAIN_MISSING').message, /"fixture-instructions" section lacks \*\*How I use it:\*\*, \*\*When not to:\*\*/);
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
    editYaml(root, BASELINE, (d) => { d.items[0].files.push({ path: 'playbook.yaml', mode: 'seeded' }); });
    const result = run(root);
    assert.equal(result.manifests, 3);
    assert.deepEqual(result.findings, []);
  });

  test('a project-type overlay validates', () => {
    const root = copyFixture();
    writeWeb(root, ['baseline']);
    assert.deepEqual(run(root).findings, []);
  });

  test('a hook may run a script from a setup it requires', () => {
    // The fixture's L2 overlay runs the baseline's check.sh.
    assert.deepEqual(run(copyFixture()).findings, []);
  });

  test('a label followed by a list counts', () => {
    const root = copyFixture();
    editText(root, BASELINE_README, (t) => t.replace('**How I use it:** nothing to do; the tests read it.\n\n**When not to:** never outside the tests.\n\n### `fixture-gate`', '**How I use it:**\n\n- nothing to do\n- the tests read it\n\n**When not to:** never outside the tests.\n\n### `fixture-gate`'));
    assert.deepEqual(run(root).findings, []);
  });

  test('README headings that are not item ids, and code blocks, are ignored', () => {
    const root = copyFixture();
    editText(root, BASELINE_README, (t) => `${t}\n### Notes\n\nNot an item.\n\n\`\`\`markdown\n### \`fixture-ghost\`\n\`\`\`\n`);
    assert.deepEqual(run(root).findings, []);
  });

  test('filePathProblem accepts plain relative paths only', () => {
    for (const ok of ['CLAUDE.md', '.claude/hooks/stop-check.sh', '.github/workflows/check.yml', 'docs/slices/_template.md']) {
      assert.equal(filePathProblem(ok), null, ok);
    }
    for (const bad of ['', '/abs', 'C:/x', 'a\\b', 'a//b', './a', 'a/../b', 'a/', '.git/config', '.claude/settings.json', '.claude/settings.local.json', '.claude/setup.lock.json']) {
      assert.notEqual(filePathProblem(bad), null, bad);
    }
  });

  test('owningManifest finds the manifest beside a README or under files/', () => {
    const root = copyFixture();
    assert.equal(owningManifest(root, BASELINE_README), BASELINE);
    assert.equal(owningManifest(root, 'setups/baseline/files/.claude/hooks/check.sh'), BASELINE);
    assert.equal(owningManifest(root, 'playbooks/new-project/README.md'), PLAYBOOK);
    assert.equal(owningManifest(root, 'setups/README.md'), null);
    assert.equal(owningManifest(root, 'entries/context/x.md'), null);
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
