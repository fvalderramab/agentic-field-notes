#!/usr/bin/env node
// Validates knowledge-base entries (entries/<area>/<ID>-<slug>.md) and the
// setup and playbook manifests that cite them.
//
// Entries: the YAML frontmatter against schemas/entry.schema.json, then the
// rules a JSON Schema can't express — dates, evidence basis, cross-references,
// version ranges and the section layout. Manifests: schemas/manifest.schema.json,
// then where each one sits and whether its evidence links resolve (see
// scripts/lib/manifests.mjs). Validation is time-independent except for the
// future-date check: an overdue review_by is the stale report's job, not CI's.
//
// Usage: node scripts/validate.mjs [files|dirs...] [--root DIR] [--today YYYY-MM-DD]
// Exit codes: 0 clean, 1 problems found, 2 usage or internal error.

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { checkManifests, listManifestFiles, readManifest } from './lib/manifests.mjs';
import { asArray, isObject, lineOf, parseYaml, readText, schemaFindings, splitFrontmatter } from './lib/yaml.mjs';

/** Area folder for each ID prefix: three letters from the folder's first word. */
export const AREAS = Object.freeze({
  CTX: 'context',
  SKL: 'skills',
  SUB: 'subagents-orchestration',
  HKS: 'hooks-verification',
  PRM: 'permissions-sandbox',
  MCP: 'mcp-tools',
  WFL: 'workflows',
  AUT: 'autonomy',
});

/** Longest allowed gap between last_verified and review_by, by volatility. */
export const REVIEW_WINDOW_DAYS = Object.freeze({ high: 90, medium: 180, low: 365 });

/** Required `##` sections, in order. TESTING_NOTES is required only for tested statuses. */
export const SECTIONS = Object.freeze([
  'Claim',
  'Why it matters',
  'How to apply',
  'Evidence',
  'My testing notes',
  'Caveats',
  'History',
]);
const TESTING_NOTES = 'My testing notes';
const TESTED_STATUSES = new Set(['tried', 'adopted', 'rejected']);

const LEVEL_RANK = Object.freeze({ E1: 1, E2: 2, E3: 3, E4: 4, E5: 5 });
const EVIDENCE_HINT = Object.freeze({
  E1: 'E1 needs a source with level E1',
  E2: 'E2 needs a source with level E2, or a tested_on.experiment that exists',
  E3: 'E3 needs two or more sources at E4 or better, by different authors',
  E4: 'E4 needs a source at E4 or better',
});

const ID_RE = /^[A-Z]{3}-\d{4}$/;
const EXP_DIR_RE = /^(EXP-\d{4})(?:-[a-z0-9]+(?:-[a-z0-9]+)*)?$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const VERSION_RE = /^\d+\.\d+\.\d+$/;
const COMPARATOR_RE = /^(>=|<=|>|<|=)?(\d+\.\d+\.\d+)$/;
const DAY_MS = 86_400_000;

export class UsageError extends Error {}

// ---------------------------------------------------------------- helpers

/** 'YYYY-MM-DD' -> whole days since the epoch, or null if not a real date. */
export function dayNumber(value) {
  const m = typeof value === 'string' ? DATE_RE.exec(value) : null;
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date.getTime() / DAY_MS;
}

const dayString = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);

function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

/** ">=2.1.300 <2.2.0" -> [['>=', '2.1.300'], ['<', '2.2.0']]; "*" -> []; invalid -> null. */
export function parseRange(range) {
  if (typeof range !== 'string') return null;
  const trimmed = range.trim();
  if (trimmed === '*') return [];
  const comparators = [];
  for (const part of trimmed.split(/\s+/)) {
    const m = COMPARATOR_RE.exec(part);
    if (!m) return null;
    comparators.push([m[1] ?? '=', m[2]]);
  }
  return comparators;
}

/** True when version (x.y.z) meets every comparator. Compares numerically: 2.1.337 > 2.1.99. */
export function satisfies(version, comparators) {
  return comparators.every(([op, bound]) => {
    const c = compareVersions(version, bound);
    switch (op) {
      case '>=': return c >= 0;
      case '<=': return c <= 0;
      case '>': return c > 0;
      case '<': return c < 0;
      default: return c === 0;
    }
  });
}

// ---------------------------------------------------------------- reading

function listEntryFiles(root) {
  const dir = path.join(root, 'entries');
  if (!fs.existsSync(dir)) return [];
  const files = [];
  const walk = (current) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, item.name);
      if (item.isDirectory()) walk(abs);
      else if (item.isFile() && item.name.endsWith('.md') && !(current === dir && item.name === 'README.md')) {
        files.push(abs);
      }
    }
  };
  walk(dir);
  return files.sort();
}

function listExperiments(root) {
  const dir = path.join(root, 'experiments');
  const ids = new Set();
  if (!fs.existsSync(dir)) return ids;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const m = item.isDirectory() ? EXP_DIR_RE.exec(item.name) : null;
    if (m) ids.add(m[1]);
  }
  return ids;
}

function readEntry(abs, root) {
  const entry = {
    abs,
    rel: path.relative(root, abs).split(path.sep).join('/'),
    data: null,
    parsed: null,
    bodyLines: [],
    bodyStartLine: 1,
    problems: [],
  };
  const fm = splitFrontmatter(readText(abs));
  if (!fm) {
    addProblem(entry, 1, 'FM_MISSING', 'file must start with YAML frontmatter between two "---" lines');
    return entry;
  }
  entry.bodyStartLine = fm.bodyStartLine;
  entry.bodyLines = fm.body.split(/\r?\n/);

  const parsed = parseYaml(fm.yaml, 2); // frontmatter starts on file line 2
  if (parsed.errors.length > 0) {
    for (const err of parsed.errors) addProblem(entry, err.line, 'FM_YAML', err.message);
    return entry;
  }
  if (!isObject(parsed.data)) {
    addProblem(entry, 1, 'FM_YAML', 'frontmatter must be a YAML mapping of fields');
    return entry;
  }
  Object.assign(entry, { data: parsed.data, parsed });
  return entry;
}

function addProblem(entry, line, code, message) {
  entry.problems.push({ file: entry.abs, line, code, message });
}

/** File line of the frontmatter node at `segments`. */
const at = (entry, segments) => lineOf(entry.parsed, segments);

// ---------------------------------------------------------------- checks

function checkSchema(entry) {
  for (const f of schemaFindings('entry.schema.json', entry.data, entry.parsed, '(frontmatter)')) {
    addProblem(entry, f.line, 'SCHEMA', f.message);
  }
}

function checkLocation(entry, ctx) {
  const parts = entry.rel.split('/');
  const areaNames = Object.values(AREAS);
  if (parts.length !== 3 || parts[0] !== 'entries' || !areaNames.includes(parts[1])) {
    addProblem(entry, 1, 'AREA_UNKNOWN', `entries must sit directly in an area folder: ${areaNames.map((a) => `entries/${a}/`).join(', ')}`);
  }
  const { id } = entry.data;
  if (typeof id !== 'string' || !ID_RE.test(id)) return; // reported by the schema
  const line = at(entry, ['id']);
  const prefix = id.slice(0, 3);
  const area = AREAS[prefix];
  if (!area) {
    addProblem(entry, line, 'ID_FOLDER', `"${prefix}" is not an area prefix (${Object.keys(AREAS).join(', ')})`);
  } else if (parts.length === 3 && parts[1] !== area) {
    addProblem(entry, line, 'ID_FOLDER', `${id} belongs in entries/${area}/, not entries/${parts[1]}/`);
  }
  if (!new RegExp(`^${id}-[a-z0-9]+(?:-[a-z0-9]+)*\\.md$`).test(parts[parts.length - 1])) {
    addProblem(entry, line, 'ID_FILENAME', `file name must be ${id}-<kebab-case-slug>.md`);
  }
  const others = (ctx.ids.get(id) ?? []).filter((e) => e !== entry);
  if (others.length > 0) {
    addProblem(entry, line, 'ID_DUPLICATE', `${id} is also used by ${others.map((e) => e.rel).join(', ')}`);
  }
}

function checkDates(entry, ctx) {
  const d = entry.data;
  const captured = dayNumber(d.captured);
  const verified = dayNumber(d.last_verified);
  const reviewBy = dayNumber(d.review_by);

  if (captured !== null && verified !== null && verified < captured) {
    addProblem(entry, at(entry, ['last_verified']), 'DATE_ORDER', `last_verified (${d.last_verified}) is before captured (${d.captured})`);
  }
  if (verified !== null && reviewBy !== null) {
    const window = REVIEW_WINDOW_DAYS[d.volatility];
    if (reviewBy <= verified) {
      addProblem(entry, at(entry, ['review_by']), 'DATE_ORDER', `review_by (${d.review_by}) must be after last_verified (${d.last_verified})`);
    } else if (window !== undefined && reviewBy - verified > window) {
      addProblem(
        entry,
        at(entry, ['review_by']),
        'REVIEW_WINDOW',
        `review_by is ${reviewBy - verified} days after last_verified; volatility "${d.volatility}" allows ${window} (latest ${dayString(verified + window)})`,
      );
    }
  }

  const dated = [['captured'], ['last_verified']];
  asArray(d.tested_on).forEach((_, i) => dated.push(['tested_on', i, 'date']));
  asArray(d.sources).forEach((_, i) => dated.push(['sources', i, 'accessed'], ['sources', i, 'published']));
  for (const segments of dated) {
    const value = segments.reduce((obj, key) => (obj == null ? undefined : obj[key]), d);
    const n = dayNumber(value);
    if (n !== null && n > ctx.today + 1) {
      addProblem(entry, at(entry, segments), 'DATE_FUTURE', `${segments.join('.')} (${value}) is after today (${dayString(ctx.today)})`);
    }
  }
}

function checkEvidence(entry, ctx) {
  const d = entry.data;
  const claimed = LEVEL_RANK[d.evidence];
  if (claimed === undefined) return;
  const sources = asArray(d.sources).filter(isObject);
  const ranks = sources.map((s) => LEVEL_RANK[s.level]).filter(Boolean);

  const bases = [5];
  if (ranks.includes(1)) bases.push(1);
  const hasExperiment = asArray(d.tested_on).some((t) => isObject(t) && ctx.experiments.has(t.experiment));
  if (ranks.includes(2) || hasExperiment) bases.push(2);
  const independent = new Set(
    sources
      .filter((s) => (LEVEL_RANK[s.level] ?? 9) <= 4)
      .map((s) => (typeof s.author === 'string' && s.author.trim() ? `author:${s.author.trim().toLowerCase()}` : `url:${s.url}`)),
  );
  if (independent.size >= 2) bases.push(3);
  if (ranks.some((r) => r <= 4)) bases.push(4);

  const best = Math.min(...bases);
  if (claimed < best) {
    addProblem(entry, at(entry, ['evidence']), 'EVIDENCE_OVERCLAIM', `evidence ${d.evidence} claims more than the sources support (best: E${best}); ${EVIDENCE_HINT[d.evidence]}`);
  }
}

function checkReferences(entry, ctx) {
  const d = entry.data;
  asArray(d.related).forEach((ref, i) => {
    if (typeof ref !== 'string') return;
    const line = at(entry, ['related', i]);
    if (ref === d.id) addProblem(entry, line, 'REF_UNKNOWN', `related[${i}] is the entry itself`);
    else if (!ctx.ids.has(ref) && !ctx.experiments.has(ref)) {
      addProblem(entry, line, 'REF_UNKNOWN', `related[${i}] ${ref} matches no entry or experiment`);
    }
  });
  if (typeof d.superseded_by === 'string') {
    const line = at(entry, ['superseded_by']);
    if (d.superseded_by === d.id) addProblem(entry, line, 'REF_UNKNOWN', 'superseded_by is the entry itself');
    else if (!ctx.ids.has(d.superseded_by)) addProblem(entry, line, 'REF_UNKNOWN', `superseded_by ${d.superseded_by} matches no entry`);
  }
  asArray(d.tested_on).forEach((t, i) => {
    if (isObject(t) && typeof t.experiment === 'string' && !ctx.experiments.has(t.experiment)) {
      addProblem(entry, at(entry, ['tested_on', i, 'experiment']), 'REF_UNKNOWN', `tested_on[${i}].experiment ${t.experiment} has no experiments/${t.experiment}-*/ folder`);
    }
  });
}

function checkVersions(entry) {
  const d = entry.data;
  const ranges = new Map(); // tool -> [{ text, comparators }]
  asArray(d.applies_to).forEach((a, i) => {
    if (!isObject(a) || a.versions === undefined) return;
    const comparators = parseRange(a.versions);
    if (comparators === null) {
      addProblem(entry, at(entry, ['applies_to', i, 'versions']), 'VERSION_RANGE', `"${a.versions}" is not a version range such as ">=2.1.300 <2.2.0" or "*"`);
      return;
    }
    if (typeof a.tool === 'string') ranges.set(a.tool, [...(ranges.get(a.tool) ?? []), { text: a.versions, comparators }]);
  });
  asArray(d.tested_on).forEach((t, i) => {
    if (!isObject(t) || typeof t.version !== 'string' || !VERSION_RE.test(t.version)) return;
    const candidates = ranges.get(t.tool);
    if (!candidates || candidates.some((r) => satisfies(t.version, r.comparators))) return;
    addProblem(
      entry,
      at(entry, ['tested_on', i, 'version']),
      'VERSION_RANGE',
      `tested_on[${i}].version ${t.version} is outside applies_to for ${t.tool} (${candidates.map((r) => r.text).join(' or ')})`,
    );
  });
}

function checkSections(entry) {
  const headings = [];
  let fence = null;
  entry.bodyLines.forEach((text, index) => {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})/.exec(text);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      return;
    }
    if (fence !== null) return;
    const h = /^##[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(text);
    if (h) headings.push({ title: h[1].trim(), index, line: entry.bodyStartLine + index });
  });

  const seen = new Map();
  let furthest = -1;
  for (const h of headings) {
    const position = SECTIONS.indexOf(h.title);
    if (position === -1) {
      addProblem(entry, h.line, 'SECTION_UNKNOWN', `unexpected section "## ${h.title}" (allowed: ${SECTIONS.join(', ')}; use ### for subsections)`);
      continue;
    }
    if (seen.has(h.title)) {
      addProblem(entry, h.line, 'SECTION_ORDER', `"## ${h.title}" appears more than once`);
      continue;
    }
    seen.set(h.title, h);
    if (position < furthest) {
      addProblem(entry, h.line, 'SECTION_ORDER', `"## ${h.title}" must come before "## ${SECTIONS[furthest]}"`);
    }
    furthest = Math.max(furthest, position);
  }

  const { status } = entry.data;
  for (const title of SECTIONS) {
    if (seen.has(title)) continue;
    if (title === TESTING_NOTES) {
      if (TESTED_STATUSES.has(status)) {
        addProblem(entry, entry.bodyStartLine, 'SECTION_MISSING', `status "${status}" requires a "## ${TESTING_NOTES}" section`);
      }
    } else {
      addProblem(entry, entry.bodyStartLine, 'SECTION_MISSING', `missing section "## ${title}"`);
    }
  }

  headings.forEach((h, k) => {
    if (seen.get(h.title) !== h) return;
    const end = k + 1 < headings.length ? headings[k + 1].index : entry.bodyLines.length;
    const content = entry.bodyLines
      .slice(h.index + 1, end)
      .join('\n')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();
    if (content === '') {
      addProblem(entry, h.line, 'SECTION_EMPTY', `"## ${h.title}" has no content (HTML comments don't count)`);
    }
  });
}

// ---------------------------------------------------------------- entry point

/**
 * Validate the entries and manifests under `root`. `files` limits which ones
 * are reported on; cross-references always resolve against the whole repo.
 * Returns { checked, manifests, findings: [{ file, line, code, message }] },
 * where checked counts entries and manifests counts manifests.
 */
export function validateRepo({ root = process.cwd(), files = [], today } = {}) {
  const rootAbs = path.resolve(root);
  const todayText = today ?? new Date().toISOString().slice(0, 10);
  const todayNumber = dayNumber(todayText);
  if (todayNumber === null) throw new UsageError(`--today must be a date like 2026-12-05, got "${todayText}"`);

  const all = listEntryFiles(rootAbs).map((f) => readEntry(f, rootAbs));
  const allManifests = listManifestFiles(rootAbs).map((f) => readManifest(f, rootAbs));
  const ctx = { today: todayNumber, experiments: listExperiments(rootAbs), ids: new Map() };
  const entriesById = new Map();
  for (const entry of all) {
    const id = entry.data?.id;
    if (typeof id !== 'string') continue;
    ctx.ids.set(id, [...(ctx.ids.get(id) ?? []), entry]);
    if (!entriesById.has(id)) entriesById.set(id, entry);
  }

  let targets = all;
  let manifestTargets = allManifests;
  if (files.length > 0) {
    const wanted = files.map((f) => {
      const abs = path.resolve(f);
      if (!fs.existsSync(abs)) throw new UsageError(`no such file or directory: ${f}`);
      return { abs, isDir: fs.statSync(abs).isDirectory() };
    });
    const isWanted = (item) => wanted.some((w) => (w.isDir ? item.abs.startsWith(w.abs + path.sep) : item.abs === w.abs));
    targets = all.filter(isWanted);
    manifestTargets = allManifests.filter(isWanted);
  }

  for (const entry of targets) {
    if (entry.data === null) continue; // frontmatter problems already recorded
    checkSchema(entry);
    checkLocation(entry, ctx);
    checkDates(entry, ctx);
    checkEvidence(entry, ctx);
    checkReferences(entry, ctx);
    checkVersions(entry);
    checkSections(entry);
  }
  checkManifests(manifestTargets, allManifests, entriesById);
  return {
    checked: targets.length,
    manifests: manifestTargets.length,
    findings: [...targets.flatMap((e) => e.problems), ...manifestTargets.flatMap((m) => m.problems)],
  };
}

const USAGE = 'usage: node scripts/validate.mjs [files|dirs...] [--root DIR] [--today YYYY-MM-DD]';

function parseArgs(argv) {
  const opts = { files: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--root' || arg === '--today') {
      if (i + 1 >= argv.length) throw new UsageError(`${arg} needs a value`);
      opts[arg.slice(2)] = argv[(i += 1)];
    } else if (arg.startsWith('-')) throw new UsageError(`unknown option ${arg}`);
    else opts.files.push(arg);
  }
  return opts;
}

// GitHub workflow-command escaping: https://docs.github.com/actions/reference/workflow-commands-for-github-actions
const escapeData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeProperty = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    console.error(`validate: ${err.message}\n${USAGE}`);
    return 2;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  let result;
  try {
    result = validateRepo(opts);
  } catch (err) {
    console.error(`validate: ${err instanceof UsageError ? err.message : err.stack}`);
    return 2;
  }
  const annotate = process.env.GITHUB_ACTIONS === 'true';
  for (const f of result.findings) {
    const file = path.relative(process.cwd(), f.file) || f.file;
    if (annotate) console.log(`::error file=${escapeProperty(file)},line=${f.line},title=${f.code}::${escapeData(f.message)}`);
    else console.log(`${file}:${f.line}: ${f.code} ${f.message}`);
  }
  const n = result.findings.length;
  console.error(
    `validate: ${plural(result.checked, 'entry', 'entries')} and ${plural(result.manifests, 'manifest', 'manifests')} checked, ${plural(n, 'problem', 'problems')}`,
  );
  return n > 0 ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
