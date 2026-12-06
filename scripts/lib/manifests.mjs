// Setup and playbook manifests: where they sit, their identity, and their
// evidence links. Each item names the entries that justify it (justified_by);
// those entries must exist and must not be rejected, deprecated or superseded.
// `requires` and `uses` must resolve. M3 adds the files and settings that
// /bootstrap applies, and their checks.

import fs from 'node:fs';
import path from 'node:path';
import { asArray, isObject, lineOf, parseYaml, readText, schemaFindings } from './yaml.mjs';

/** Entry statuses that no setup or playbook item may rely on. */
export const RETIRED_STATUSES = Object.freeze(['rejected', 'deprecated', 'superseded']);

/** Where manifests may live, for messages. */
export const MANIFEST_LOCATIONS = Object.freeze([
  'setups/baseline/setup.yaml',
  'setups/autonomy/<l1|l2|l3>/setup.yaml',
  'setups/project-types/<name>/setup.yaml',
  'playbooks/<name>/playbook.yaml',
]);

const MANIFEST_FILES = new Set(['setup.yaml', 'playbook.yaml']);
const AUTONOMY_FOLDER_RE = /^l([1-3])$/;

const toPosix = (p) => p.split(path.sep).join('/');

/** True when a repo-relative path names a manifest file: setup.yaml or playbook.yaml under setups/ or playbooks/. */
export function isManifestPath(rel) {
  const parts = toPosix(rel).split('/');
  return (parts[0] === 'setups' || parts[0] === 'playbooks') && MANIFEST_FILES.has(parts[parts.length - 1]);
}

/** Every setup.yaml and playbook.yaml under setups/ and playbooks/, sorted. Misplaced ones are included so they can be reported. */
export function listManifestFiles(root) {
  const found = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir, { withFileTypes: true });
    const holdsManifest = items.some((item) => item.isFile() && MANIFEST_FILES.has(item.name));
    for (const item of items) {
      const abs = path.join(dir, item.name);
      if (item.isDirectory()) {
        // A files/ folder beside a manifest mirrors a target project (M3); nothing in it is a manifest.
        if (!(holdsManifest && item.name === 'files')) walk(abs);
      } else if (item.isFile() && MANIFEST_FILES.has(item.name)) {
        found.push(abs);
      }
    }
  };
  walk(path.join(root, 'setups'));
  walk(path.join(root, 'playbooks'));
  return found.sort();
}

/** What a manifest at repo-relative `rel` must declare, or null if no manifest may live there. */
function expectedAt(rel) {
  const p = toPosix(rel).split('/');
  if (p.length === 3 && p[0] === 'setups' && p[1] === 'baseline' && p[2] === 'setup.yaml') {
    return { id: 'baseline', kind: 'baseline' };
  }
  if (p.length === 4 && p[0] === 'setups' && p[1] === 'autonomy' && p[3] === 'setup.yaml') {
    const m = AUTONOMY_FOLDER_RE.exec(p[2]);
    return m ? { id: p[2], kind: 'overlay', axis: 'autonomy', level: `L${m[1]}` } : null;
  }
  if (p.length === 4 && p[0] === 'setups' && p[1] === 'project-types' && p[3] === 'setup.yaml') {
    return { id: p[2], kind: 'overlay', axis: 'project-type' };
  }
  if (p.length === 3 && p[0] === 'playbooks' && p[2] === 'playbook.yaml') {
    return { id: p[1], kind: 'playbook' };
  }
  return null;
}

function addProblem(manifest, line, code, message) {
  manifest.problems.push({ file: manifest.abs, line, code, message });
}

/** Read and parse one manifest. Parse problems are recorded; `data` stays null when it doesn't parse. */
export function readManifest(abs, root) {
  const manifest = { abs, rel: toPosix(path.relative(root, abs)), data: null, parsed: null, problems: [] };
  const parsed = parseYaml(readText(abs), 1);
  if (parsed.errors.length > 0) {
    for (const err of parsed.errors) addProblem(manifest, err.line, 'MANIFEST_YAML', err.message);
    return manifest;
  }
  if (!isObject(parsed.data)) {
    addProblem(manifest, 1, 'MANIFEST_YAML', 'a manifest must be a YAML mapping of fields');
    return manifest;
  }
  Object.assign(manifest, { data: parsed.data, parsed });
  return manifest;
}

function checkLocation(m, byId) {
  const d = m.data;
  const expected = expectedAt(m.rel);
  if (!expected) {
    addProblem(m, 1, 'MANIFEST_LOCATION', `manifests live only at ${MANIFEST_LOCATIONS.join(', ')}`);
  } else {
    for (const key of ['kind', 'axis', 'level']) {
      if (expected[key] !== undefined && d[key] !== expected[key]) {
        addProblem(m, lineOf(m.parsed, [key]), 'MANIFEST_LOCATION', `${m.rel} must have ${key}: ${expected[key]}`);
      }
    }
    if (typeof d.id === 'string' && d.id !== expected.id) {
      addProblem(m, lineOf(m.parsed, ['id']), 'MANIFEST_ID', `id must be the folder name, "${expected.id}"`);
    }
  }
  const others = typeof d.id === 'string' ? (byId.get(d.id) ?? []).filter((o) => o !== m) : [];
  if (others.length > 0) {
    addProblem(m, lineOf(m.parsed, ['id']), 'MANIFEST_ID', `id "${d.id}" is also used by ${others.map((o) => o.rel).join(', ')}`);
  }
}

function checkItems(m, entries) {
  const seen = new Map();
  asArray(m.data.items).forEach((item, i) => {
    if (!isObject(item)) return;
    if (typeof item.id === 'string') {
      if (seen.has(item.id)) {
        addProblem(m, lineOf(m.parsed, ['items', i, 'id']), 'ITEM_DUPLICATE', `item id "${item.id}" is also used by items[${seen.get(item.id)}]`);
      } else {
        seen.set(item.id, i);
      }
    }
    asArray(item.justified_by).forEach((ref, j) => {
      if (typeof ref !== 'string') return;
      const line = lineOf(m.parsed, ['items', i, 'justified_by', j]);
      const entry = entries.get(ref);
      if (!entry) {
        addProblem(m, line, 'JUSTIFY_UNKNOWN', `items[${i}].justified_by ${ref} matches no entry`);
        return;
      }
      const { status, superseded_by: supersededBy, deprecated_reason: reason } = entry.data;
      if (!RETIRED_STATUSES.includes(status)) return;
      let hint = '';
      if (status === 'superseded' && typeof supersededBy === 'string') hint = `; cite ${supersededBy} instead`;
      else if (status === 'deprecated' && typeof reason === 'string') hint = ` (${reason})`;
      addProblem(m, line, 'JUSTIFY_RETIRED', `items[${i}].justified_by ${ref} is ${status}${hint}`);
    });
  });
}

/** Manifest ids reachable from `m` through requires, not counting `m`. */
function requiresClosure(m, byId) {
  const reached = new Set();
  const queue = asArray(m.data.requires).filter((r) => typeof r === 'string');
  while (queue.length > 0) {
    const id = queue.shift();
    if (reached.has(id) || id === m.data.id) continue;
    reached.add(id);
    queue.push(...asArray(byId.get(id)?.[0]?.data?.requires).filter((r) => typeof r === 'string'));
  }
  return reached;
}

/** A requires path that leads from `m` back to itself, as ids, or null. */
function findCycle(m, byId) {
  const start = m.data.id;
  if (typeof start !== 'string') return null;
  const visited = new Set();
  const stack = [[start, [start]]];
  while (stack.length > 0) {
    const [id, trail] = stack.pop();
    for (const next of asArray(byId.get(id)?.[0]?.data?.requires)) {
      if (typeof next !== 'string' || next === id) continue; // a manifest requiring itself is reported on its own
      if (next === start) return [...trail, start];
      if (!visited.has(next)) {
        visited.add(next);
        stack.push([next, [...trail, next]]);
      }
    }
  }
  return null;
}

function checkRequires(m, byId) {
  asArray(m.data.requires).forEach((ref, i) => {
    if (typeof ref !== 'string') return;
    const line = lineOf(m.parsed, ['requires', i]);
    if (ref === m.data.id) {
      addProblem(m, line, 'REQUIRES_UNKNOWN', `requires[${i}] is the manifest itself`);
      return;
    }
    const found = byId.get(ref);
    if (!found) addProblem(m, line, 'REQUIRES_UNKNOWN', `requires[${i}] ${ref} matches no manifest`);
    else if (found.every((f) => f.data.kind === 'playbook')) {
      addProblem(m, line, 'REQUIRES_UNKNOWN', `requires[${i}] ${ref} is a playbook; requires names setups`);
    }
  });
  const cycle = findCycle(m, byId);
  if (cycle) addProblem(m, lineOf(m.parsed, ['requires']), 'REQUIRES_UNKNOWN', `requires forms a cycle: ${cycle.join(' → ')}`);
}

function checkUses(m, byId) {
  if (m.data.kind !== 'playbook') return; // the schema rejects uses outside playbooks
  const required = requiresClosure(m, byId);
  asArray(m.data.items).forEach((item, i) => {
    if (!isObject(item)) return;
    asArray(item.uses).forEach((ref, j) => {
      if (typeof ref !== 'string' || ref.split('/').length !== 2) return; // the schema reports the shape
      const [manifestId, itemId] = ref.split('/');
      const line = lineOf(m.parsed, ['items', i, 'uses', j]);
      const setup = (byId.get(manifestId) ?? []).find((f) => f.data.kind !== 'playbook');
      if (!setup) {
        addProblem(m, line, 'USES_UNKNOWN', `items[${i}].uses ${ref}: there is no setup manifest "${manifestId}"`);
      } else if (!asArray(setup.data.items).some((it) => isObject(it) && it.id === itemId)) {
        addProblem(m, line, 'USES_UNKNOWN', `items[${i}].uses ${ref}: ${setup.rel} has no item "${itemId}"`);
      } else if (!required.has(manifestId)) {
        addProblem(m, line, 'USES_UNKNOWN', `items[${i}].uses ${ref}: "${manifestId}" must be in requires`);
      }
    });
  });
}

/**
 * Check the manifests in `targets`, a subset of `all`, against each other and
 * against `entries` (entry id -> entry whose frontmatter parsed). Problems are
 * added to each manifest's `problems`.
 */
export function checkManifests(targets, all, entries) {
  const byId = new Map();
  for (const m of all) {
    const id = m.data?.id;
    if (typeof id === 'string') byId.set(id, [...(byId.get(id) ?? []), m]);
  }
  for (const m of targets) {
    if (m.data === null) continue; // parse problems already recorded
    for (const f of schemaFindings('manifest.schema.json', m.data, m.parsed, '(manifest)')) {
      addProblem(m, f.line, 'SCHEMA', f.message);
    }
    checkLocation(m, byId);
    checkItems(m, entries);
    checkRequires(m, byId);
    checkUses(m, byId);
  }
}
