// Tests for scripts/validate.mjs. Each mutation case copies the fixture
// mini-repo, changes one thing, and asserts the exact set of error codes.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';
import { AREAS, SECTIONS, parseRange, satisfies, validateRepo } from '../scripts/validate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const fixtureRoot = path.join(here, 'fixtures', 'repo');
const script = path.join(repoRoot, 'scripts', 'validate.mjs');
const TODAY = '2026-12-05';

const A = 'entries/context/CTX-0001-fixture-unverified-entry.md'; // unverified, E1
const S = 'entries/context/CTX-0002-fixture-superseded-entry.md'; // superseded by A
const T = 'entries/hooks-verification/HKS-0001-fixture-tested-entry.md'; // tried, E2 via EXP-0001

const tempDirs = [];
after(() => tempDirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function copyFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afn-validate-'));
  tempDirs.push(dir);
  fs.cpSync(fixtureRoot, dir, { recursive: true });
  return dir;
}

const run = (root, opts = {}) => validateRepo({ root, today: TODAY, ...opts });
const codeSet = (result) => [...new Set(result.findings.map((f) => f.code))].sort();

function editText(root, rel, fn) {
  const file = path.join(root, rel);
  const before = fs.readFileSync(file, 'utf8');
  const after = fn(before);
  assert.notEqual(after, before, `edit to ${rel} changed nothing`);
  fs.writeFileSync(file, after);
}

function editFrontmatter(root, rel, fn) {
  editText(root, rel, (text) => {
    const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
    const data = parse(m[1]);
    fn(data);
    return `---\n${stringify(data)}---\n${text.slice(m[0].length)}`;
  });
}

function move(root, from, to) {
  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
  fs.renameSync(path.join(root, from), path.join(root, to));
}

describe('fixture repo', () => {
  test('validates clean', () => {
    const result = run(fixtureRoot);
    assert.equal(result.checked, 3);
    assert.deepEqual(result.findings, []);
  });

  test('an empty repo checks zero entries', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afn-empty-'));
    tempDirs.push(dir);
    assert.deepEqual(run(dir), { checked: 0, findings: [] });
  });
});

describe('entry template', () => {
  test('matches the schema; an unfilled copy fails only on its empty sections', () => {
    const root = copyFixture();
    const copy = path.join(root, 'entries', 'context', 'CTX-0000-template.md');
    fs.copyFileSync(path.join(repoRoot, 'schemas', 'entry.template.md'), copy);
    const result = run(root, { files: [copy] });
    assert.deepEqual(codeSet(result), ['SECTION_EMPTY']);
    assert.equal(result.findings.length, SECTIONS.length);
  });
});

describe('repo skeleton', () => {
  test('every area in AREAS has a folder under entries/', () => {
    for (const folder of Object.values(AREAS)) {
      assert.ok(fs.statSync(path.join(repoRoot, 'entries', folder)).isDirectory(), `entries/${folder}/ is missing`);
    }
  });
});

// [name, mutation, expected codes, file the first finding must point at]
const cases = [
  // schema
  ['unknown top-level key', (r) => editFrontmatter(r, A, (d) => { d['review-by'] = d.review_by; }), ['SCHEMA']],
  ['missing required field', (r) => editFrontmatter(r, A, (d) => { delete d.review_by; }), ['SCHEMA']],
  ['status outside the enum', (r) => editFrontmatter(r, A, (d) => { d.status = 'done'; }), ['SCHEMA']],
  ['model alias instead of a full ID', (r) => editFrontmatter(r, T, (d) => { d.tested_on[0].model = 'opus'; }), ['SCHEMA'], T],
  ['quote over 300 characters', (r) => editFrontmatter(r, T, (d) => { d.sources[0].quote = 'x'.repeat(301); }), ['SCHEMA'], T],
  ['timestamp on a docs source', (r) => editFrontmatter(r, A, (d) => { d.sources[0].timestamp = '1:00'; }), ['SCHEMA']],
  ['feature-fact without high volatility', (r) => editFrontmatter(r, A, (d) => { d.claim_type = 'feature-fact'; }), ['SCHEMA']],
  ['superseded without superseded_by', (r) => editFrontmatter(r, S, (d) => { delete d.superseded_by; }), ['SCHEMA'], S],
  ['superseded_by on an entry that is not superseded', (r) => editFrontmatter(r, A, (d) => { d.superseded_by = 'CTX-0002'; }), ['SCHEMA']],
  ['deprecated without a reason', (r) => editFrontmatter(r, A, (d) => { d.status = 'deprecated'; }), ['SCHEMA']],
  ['tried without tested_on', (r) => editFrontmatter(r, A, (d) => { d.status = 'tried'; }), ['SCHEMA', 'SECTION_MISSING']],
  ['E4 source without an author', (r) => editFrontmatter(r, A, (d) => { delete d.sources[1].author; }), ['SCHEMA']],
  ['non-generic tool without versions', (r) => editFrontmatter(r, A, (d) => { delete d.applies_to[0].versions; }), ['SCHEMA']],
  ['impossible published month', (r) => editFrontmatter(r, A, (d) => { d.sources[1].published = '2026-13'; }), ['SCHEMA']],
  ['impossible calendar date', (r) => editFrontmatter(r, A, (d) => { d.captured = '2026-02-30'; }), ['SCHEMA']],
  // location and identity
  ['entry in the wrong area folder', (r) => move(r, A, 'entries/skills/CTX-0001-fixture-unverified-entry.md'), ['ID_FOLDER'], 'entries/skills/CTX-0001-fixture-unverified-entry.md'],
  ['file name that does not match the id', (r) => move(r, A, 'entries/context/CTX-0001_Fixture.md'), ['ID_FILENAME'], 'entries/context/CTX-0001_Fixture.md'],
  ['duplicate id', (r) => fs.copyFileSync(path.join(r, A), path.join(r, 'entries/context/CTX-0001-copy.md')), ['ID_DUPLICATE'], 'entries/context/CTX-0001-copy.md'],
  ['folder that is not an area', (r) => move(r, A, 'entries/misc/CTX-0001-fixture-unverified-entry.md'), ['AREA_UNKNOWN', 'ID_FOLDER'], 'entries/misc/CTX-0001-fixture-unverified-entry.md'],
  // dates
  ['last_verified before captured', (r) => editFrontmatter(r, A, (d) => { d.captured = '2026-12-02'; }), ['DATE_ORDER']],
  ['review_by not after last_verified', (r) => editFrontmatter(r, A, (d) => { d.review_by = '2026-12-01'; }), ['DATE_ORDER']],
  ['review_by beyond the volatility window', (r) => editFrontmatter(r, A, (d) => { d.volatility = 'high'; }), ['REVIEW_WINDOW']],
  ['date in the future', (r) => editFrontmatter(r, A, (d) => { Object.assign(d, { captured: '2026-12-08', last_verified: '2026-12-08', review_by: '2027-06-01' }); }), ['DATE_FUTURE']],
  // evidence
  ['E1 with only practitioner sources', (r) => editFrontmatter(r, A, (d) => { d.sources.shift(); }), ['EVIDENCE_OVERCLAIM']],
  ['E3 from one author twice', (r) => editFrontmatter(r, A, (d) => {
    d.evidence = 'E3';
    d.sources = [d.sources[1], { ...d.sources[1], url: 'https://example.com/blog/fixture-2' }];
  }), ['EVIDENCE_OVERCLAIM']],
  ['E2 without a study or an experiment', (r) => editFrontmatter(r, T, (d) => { delete d.tested_on[0].experiment; }), ['EVIDENCE_OVERCLAIM'], T],
  // references and versions
  ['related id that does not exist', (r) => editFrontmatter(r, A, (d) => { d.related = ['CTX-0999']; }), ['REF_UNKNOWN']],
  ['experiment folder that does not exist', (r) => editFrontmatter(r, T, (d) => { d.tested_on[0].experiment = 'EXP-0099'; }), ['EVIDENCE_OVERCLAIM', 'REF_UNKNOWN'], T],
  ['superseded_by pointing nowhere', (r) => editFrontmatter(r, S, (d) => { d.superseded_by = 'CTX-0999'; }), ['REF_UNKNOWN'], S],
  ['tested version outside applies_to', (r) => editFrontmatter(r, T, (d) => { d.tested_on[0].version = '2.2.1'; }), ['VERSION_RANGE'], T],
  // sections
  ['missing section', (r) => editText(r, A, (t) => t.replace('## Evidence\n\nFixture evidence text.\n\n', '')), ['SECTION_MISSING']],
  ['sections out of order', (r) => editText(r, A, (t) => t.replace(
    '## Claim\n\nFixture claim text.\n\n## Why it matters\n\nFixture why text.\n',
    '## Why it matters\n\nFixture why text.\n\n## Claim\n\nFixture claim text.\n',
  )), ['SECTION_ORDER']],
  ['section with only a comment', (r) => editText(r, A, (t) => t.replace('Fixture claim text.', '<!-- fill me in -->')), ['SECTION_EMPTY']],
  ['unknown section', (r) => editText(r, A, (t) => `${t}\n## Notes\n\nExtra text.\n`), ['SECTION_UNKNOWN']],
  ['tried without testing notes', (r) => editText(r, T, (t) => t.replace(/## My testing notes\n[\s\S]*?(?=## Caveats)/, '')), ['SECTION_MISSING'], T],
  // frontmatter parsing (the other fixtures then point at an id that no longer parses)
  ['unparseable YAML', (r) => editText(r, A, (t) => t.replace('title: "Fixture:', 'title: ["Fixture:')), ['FM_YAML', 'REF_UNKNOWN']],
  ['duplicate YAML key', (r) => editText(r, A, (t) => t.replace('status: unverified\n', 'status: unverified\nstatus: tried\n')), ['FM_YAML', 'REF_UNKNOWN']],
  ['no frontmatter', (r) => editText(r, A, (t) => t.replace(/^---\n[\s\S]*?\n---\n/, '')), ['FM_MISSING', 'REF_UNKNOWN']],
];

describe('each rule catches its mutation', () => {
  for (const [name, mutate, expected, file = A] of cases) {
    test(name, () => {
      const root = copyFixture();
      mutate(root);
      const result = run(root);
      assert.deepEqual(codeSet(result), [...expected].sort(), JSON.stringify(result.findings, null, 2));
      const first = result.findings.find((f) => f.code === expected[0]);
      assert.equal(path.relative(root, first.file).split(path.sep).join('/'), file);
    });
  }
});

describe('things that must pass', () => {
  test('E3 from two different authors', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => {
      d.evidence = 'E3';
      d.sources = [d.sources[1], { ...d.sources[1], url: 'https://example.com/blog/fixture-2', author: 'Fixture Author Three' }];
    });
    assert.deepEqual(run(root).findings, []);
  });

  test('claiming less than the best source supports', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d.evidence = 'E5'; });
    assert.deepEqual(run(root).findings, []);
  });

  test('a ## line inside a code fence is not a section', () => {
    const root = copyFixture();
    editText(root, A, (t) => t.replace('fixture snippet\n', 'fixture snippet\n## Not a section\n'));
    assert.deepEqual(run(root).findings, []);
  });

  test('an overdue review_by does not fail validation', () => {
    assert.deepEqual(validateRepo({ root: fixtureRoot, today: '2030-01-01' }).findings, []);
  });

  test('limiting to some files still resolves references across the repo', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d['review-by'] = 'x'; }); // A is broken, but not checked
    const result = run(root, { files: [path.join(root, T)] });
    assert.equal(result.checked, 1);
    assert.deepEqual(result.findings, []);
  });
});

describe('version ranges compare numerically', () => {
  test('2.1.337 is newer than 2.1.99', () => {
    assert.ok(satisfies('2.1.337', parseRange('>=2.1.99')));
    assert.ok(!satisfies('2.1.99', parseRange('>=2.1.337')));
  });
  test('all comparators must hold; * matches anything', () => {
    assert.ok(satisfies('2.1.400', parseRange('>=2.1.300 <2.2.0')));
    assert.ok(!satisfies('2.2.0', parseRange('>=2.1.300 <2.2.0')));
    assert.ok(satisfies('9.9.9', parseRange('*')));
  });
  test('malformed ranges are rejected', () => {
    assert.equal(parseRange('>= 2.1'), null);
    assert.equal(parseRange('latest'), null);
  });
});

describe('line numbers', () => {
  test('a schema error points at the offending key', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d['review-by'] = d.review_by; });
    const [finding] = run(root).findings;
    const expected = fs.readFileSync(path.join(root, A), 'utf8').split('\n').findIndex((l) => l.startsWith('review-by:')) + 1;
    assert.equal(finding.line, expected);
  });
  test('a section error points at its heading', () => {
    const root = copyFixture();
    editText(root, A, (t) => `${t}\n## Notes\n\nExtra text.\n`);
    const [finding] = run(root).findings;
    const expected = fs.readFileSync(path.join(root, A), 'utf8').split('\n').indexOf('## Notes') + 1;
    assert.equal(finding.line, expected);
  });
});

describe('command line', () => {
  const cli = (args, env = {}) => spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTIONS: '', ...env },
  });

  test('exit 0 and a summary on a clean repo', () => {
    const out = cli(['--root', fixtureRoot, '--today', TODAY]);
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stderr, /3 entries checked, 0 problems/);
  });

  test('exit 1 with path:line: CODE lines on problems', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d.status = 'done'; });
    const out = cli(['--root', root, '--today', TODAY]);
    assert.equal(out.status, 1);
    assert.match(out.stdout, /CTX-0001-fixture-unverified-entry\.md:\d+: SCHEMA \/status/);
  });

  test('GitHub Actions annotations when GITHUB_ACTIONS=true', () => {
    const root = copyFixture();
    editFrontmatter(root, A, (d) => { d.status = 'done'; });
    const out = cli(['--root', root, '--today', TODAY], { GITHUB_ACTIONS: 'true' });
    assert.equal(out.status, 1);
    assert.match(out.stdout, /^::error file=.*CTX-0001-fixture-unverified-entry\.md,line=\d+,title=SCHEMA::/m);
  });

  test('exit 2 on bad usage', () => {
    assert.equal(cli(['--nope']).status, 2);
    assert.equal(cli(['--today', 'tomorrow', '--root', fixtureRoot]).status, 2);
    assert.equal(cli(['--root', fixtureRoot, 'no/such/file.md']).status, 2);
  });
});
