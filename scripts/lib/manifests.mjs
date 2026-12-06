// Setup and playbook manifests: where they sit, their identity, and their
// evidence links. Each item names the entries that justify it (justified_by);
// those entries must exist and must not be rejected, deprecated or superseded.
// `requires` and `uses` must resolve.
//
// Setup items may also ship files (from <setup>/files/) and settings
// fragments, which /bootstrap applies to a project. Their checks: target paths
// are safe and unique, every listed file exists and every file there is
// listed, permission rules and hooks don't contradict or repeat each other,
// and a hook's script is shipped by the setup or one it requires.
//
// Every item also needs a plain-language section in the README beside its
// manifest: a "### `<item id>`" heading with four labelled parts.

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

/** Where /bootstrap writes the lockfile in a project. No setup may ship a file there. */
export const LOCKFILE_PATH = '.claude/setup.lock.json';

/** Paths no setup may ship: settings come only from settings fragments, and the lockfile belongs to /bootstrap. */
const RESERVED_PATHS = new Map([
  ['.claude/settings.json', 'settings come only from settings fragments'],
  ['.claude/settings.local.json', 'it is the project\'s personal settings file'],
  [LOCKFILE_PATH, '/bootstrap writes the lockfile there'],
]);

/** Hook events whose matcher Claude Code silently ignores (hooks reference, HKS-0002's source). */
const NO_MATCHER_EVENTS = new Set([
  'UserPromptSubmit', 'Stop', 'PostToolBatch', 'TeammateIdle', 'TaskCreated', 'TaskCompleted',
  'WorktreeCreate', 'WorktreeRemove', 'MessageDisplay', 'CwdChanged',
]);

/** The four labelled parts of every item's README section, in order. */
export const EXPLAIN_LABELS = Object.freeze(['What it does', 'Why', 'How I use it', 'When not to']);

/** `$CLAUDE_PROJECT_DIR/<path>` or `${CLAUDE_PROJECT_DIR}/<path>` inside a hook command. */
const PROJECT_DIR_PATH_RE = /\$\{?CLAUDE_PROJECT_DIR\}?\/([^\s"'`;|&)]+)/g;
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

function addProblem(manifest, line, code, message, file = manifest.abs) {
  manifest.problems.push({ file, line, code, message });
}

/** Why `p` can't be a target path in a project, or null when it can. */
export function filePathProblem(p) {
  if (p.includes('\\')) return 'must use / as its separator';
  if (p.startsWith('/') || /^[A-Za-z]:/.test(p)) return 'must be relative to the project root';
  const parts = p.split('/');
  if (parts.some((s) => s === '' || s === '.' || s === '..')) return 'must be normalized, with no empty, "." or ".." segments';
  if (parts[0] === '.git') return 'may not be inside .git/';
  if (RESERVED_PATHS.has(p)) return `is reserved: ${RESERVED_PATHS.get(p)}`;
  return null;
}

/** Every non-directory under `dir`, as /-separated paths relative to it, sorted. */
function listFilesUnder(dir) {
  const found = [];
  const walk = (abs, rel) => {
    for (const item of fs.readdirSync(abs, { withFileTypes: true })) {
      const childRel = rel ? `${rel}/${item.name}` : item.name;
      if (item.isDirectory()) walk(path.join(abs, item.name), childRel);
      else found.push(childRel);
    }
  };
  if (fs.existsSync(dir)) walk(dir, '');
  return found.sort();
}

/**
 * The manifest a file in a setup or playbook folder belongs to, such as its
 * README or a file under files/, as a repo-relative path, or null.
 */
export function owningManifest(root, rel) {
  const parts = toPosix(rel).split('/');
  if (parts[0] !== 'setups' && parts[0] !== 'playbooks') return null;
  for (let n = parts.length - 1; n >= 2; n -= 1) {
    const dir = parts.slice(0, n).join('/');
    for (const name of MANIFEST_FILES) {
      if (fs.existsSync(path.join(root, dir, name))) return `${dir}/${name}`;
    }
  }
  return null;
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

// ------------------------------------------------- files, settings, explanations

const isSetup = (m) => m.data !== null && m.data.kind !== 'playbook';
const itemLabel = (m, i) => `${m.data.id}/${asArray(m.data.items)[i]?.id ?? `items[${i}]`}`;

/**
 * What every setup ships, across the repo: target path -> [{ m, i, j }], each
 * permission rule -> [{ m, i, list, j }], and each hook handler (event,
 * matcher and command) -> [{ m, i, event, g, h }].
 */
function shippedIndex(all) {
  const files = new Map();
  const rules = new Map();
  const hooks = new Map();
  const push = (map, key, value) => map.set(key, [...(map.get(key) ?? []), value]);
  for (const m of all.filter(isSetup)) {
    asArray(m.data.items).forEach((item, i) => {
      if (!isObject(item)) return;
      asArray(item.files).forEach((f, j) => {
        if (isObject(f) && typeof f.path === 'string') push(files, f.path, { m, i, j });
      });
      const permissions = isObject(item.settings) && isObject(item.settings.permissions) ? item.settings.permissions : {};
      for (const list of ['allow', 'ask', 'deny']) {
        asArray(permissions[list]).forEach((rule, j) => {
          if (typeof rule === 'string') push(rules, rule, { m, i, list, j });
        });
      }
      const events = isObject(item.settings) && isObject(item.settings.hooks) ? item.settings.hooks : {};
      for (const [event, groups] of Object.entries(events)) {
        asArray(groups).forEach((group, g) => {
          if (!isObject(group)) return;
          asArray(group.hooks).forEach((handler, h) => {
            if (!isObject(handler) || typeof handler.command !== 'string') return;
            push(hooks, `${event}\0${group.matcher ?? ''}\0${handler.command}`, { m, i, event, g, h });
          });
        });
      }
    });
  }
  return { files, rules, hooks };
}

function checkFiles(m, shipped) {
  if (!isSetup(m)) return;
  const filesDir = path.join(path.dirname(m.abs), 'files');
  const filesRel = `${path.posix.dirname(m.rel)}/files`;
  const listed = new Set();
  asArray(m.data.items).forEach((item, i) => {
    if (!isObject(item)) return;
    asArray(item.files).forEach((f, j) => {
      if (!isObject(f) || typeof f.path !== 'string') return; // the schema reports the shape
      const line = lineOf(m.parsed, ['items', i, 'files', j, 'path']);
      const problem = filePathProblem(f.path);
      if (problem) {
        addProblem(m, line, 'FILE_PATH', `items[${i}].files[${j}] ${f.path} ${problem}`);
        return;
      }
      listed.add(f.path);
      const others = shipped.files.get(f.path).filter((o) => !(o.m === m && o.i === i && o.j === j));
      if (others.length > 0) {
        addProblem(m, line, 'FILE_DUPLICATE', `${f.path} is also shipped by ${others.map((o) => itemLabel(o.m, o.i)).join(', ')}; one item owns each file`);
      }
      let stat = null;
      try {
        stat = fs.lstatSync(path.join(filesDir, ...f.path.split('/')));
      } catch {
        // missing: reported below
      }
      if (!stat || !stat.isFile()) {
        addProblem(m, line, 'FILE_MISSING', `${filesRel}/${f.path} ${stat ? 'is not a regular file' : 'does not exist'}`);
        return;
      }
      const executable = (stat.mode & 0o111) !== 0;
      if (f.executable === true && !executable) {
        addProblem(m, line, 'FILE_EXEC', `${filesRel}/${f.path} is marked executable, but the file isn't: run chmod +x on it`);
      } else if (f.executable !== true && executable) {
        addProblem(m, line, 'FILE_EXEC', `${filesRel}/${f.path} is executable: add "executable: true", or clear the bit`);
      }
    });
  });
  for (const rel of listFilesUnder(filesDir)) {
    if (!listed.has(rel)) addProblem(m, lineOf(m.parsed, ['items']), 'FILE_ORPHAN', `${filesRel}/${rel} is not listed in any item's files`);
  }
}

function checkSettings(m, shipped, byId) {
  if (!isSetup(m)) return;
  // A setup may run a script that it, or a setup it requires, ships.
  const reachable = new Set([m.data.id, ...requiresClosure(m, byId)]);
  asArray(m.data.items).forEach((item, i) => {
    if (!isObject(item) || !isObject(item.settings)) return;
    const permissions = isObject(item.settings.permissions) ? item.settings.permissions : {};
    for (const list of ['allow', 'ask', 'deny']) {
      asArray(permissions[list]).forEach((rule, j) => {
        if (typeof rule !== 'string') return;
        const line = lineOf(m.parsed, ['items', i, 'settings', 'permissions', list, j]);
        const others = shipped.rules.get(rule).filter((o) => !(o.m === m && o.i === i && o.list === list && o.j === j));
        for (const o of others) {
          const where = itemLabel(o.m, o.i);
          const message = o.list === list
            ? `${rule} is also in ${list} of ${where}; one item owns each rule`
            : `${rule} is in ${list} here but in ${o.list} of ${where}`;
          addProblem(m, line, 'SETTINGS_CONFLICT', message);
        }
      });
    }
    const events = isObject(item.settings.hooks) ? item.settings.hooks : {};
    for (const [event, groups] of Object.entries(events)) {
      asArray(groups).forEach((group, g) => {
        if (!isObject(group)) return;
        if (group.matcher !== undefined && NO_MATCHER_EVENTS.has(event)) {
          addProblem(m, lineOf(m.parsed, ['items', i, 'settings', 'hooks', event, g, 'matcher']), 'HOOK_MATCHER', `Claude Code ignores a matcher on ${event}; remove it`);
        }
        asArray(group.hooks).forEach((handler, h) => {
          if (!isObject(handler) || typeof handler.command !== 'string') return;
          const line = lineOf(m.parsed, ['items', i, 'settings', 'hooks', event, g, 'hooks', h, 'command']);
          const key = `${event}\0${group.matcher ?? ''}\0${handler.command}`;
          const others = shipped.hooks.get(key).filter((o) => !(o.m === m && o.i === i && o.event === event && o.g === g && o.h === h));
          if (others.length > 0) {
            addProblem(m, line, 'SETTINGS_CONFLICT', `the same ${event} hook is also set by ${others.map((o) => itemLabel(o.m, o.i)).join(', ')}`);
          }
          for (const match of handler.command.matchAll(PROJECT_DIR_PATH_RE)) {
            const script = match[1];
            const owners = (shipped.files.get(script) ?? []).filter((o) => reachable.has(o.m.data.id));
            if (owners.length === 0) {
              addProblem(m, line, 'HOOK_SCRIPT', `the hook runs ${script}, which neither ${m.data.id} nor a setup it requires ships`);
            }
          }
        });
      });
    }
  });
}

/**
 * `### \`<id>\`` sections of a README: [{ id, line, labels: Set }], skipping
 * fenced code. A label counts when text follows it on its line, or when the
 * next non-blank line, such as a list, comes before another label or heading.
 */
function readmeSections(text) {
  const sections = [];
  let current = null;
  let pending = null; // a label alone on its line, waiting for content
  let fenced = false;
  text.split('\n').forEach((raw, index) => {
    const lineText = raw.trimEnd();
    if (/^(```|~~~)/.test(lineText.trim())) fenced = !fenced;
    if (fenced) return;
    const heading = /^(#{1,6})\s+(.*)$/.exec(lineText);
    if (heading) {
      pending = null;
      if (heading[1].length > 3) return;
      const id = /^`([a-z0-9]+(?:-[a-z0-9]+)*)`$/.exec(heading[2].trim());
      current = heading[1].length === 3 && id ? { id: id[1], line: index + 1, labels: new Set() } : null;
      if (current) sections.push(current);
      return;
    }
    if (!current || lineText.trim() === '') return;
    const label = EXPLAIN_LABELS.find((l) => lineText.startsWith(`**${l}:**`));
    if (label) {
      pending = null;
      if (lineText.slice(label.length + 5).trim() !== '') current.labels.add(label);
      else pending = label;
      return;
    }
    if (pending) {
      current.labels.add(pending);
      pending = null;
    }
  });
  return sections;
}

function checkExplanations(m) {
  const readmeAbs = path.join(path.dirname(m.abs), 'README.md');
  const readmeRel = `${path.posix.dirname(m.rel)}/README.md`;
  const items = asArray(m.data.items).filter((it) => isObject(it) && typeof it.id === 'string');
  if (!fs.existsSync(readmeAbs)) {
    if (items.length > 0) addProblem(m, 1, 'EXPLAIN_MISSING', `${readmeRel} is missing; it explains each item in plain language`);
    return;
  }
  const sections = readmeSections(readText(readmeAbs));
  const seen = new Map();
  for (const sec of sections) {
    if (seen.has(sec.id)) {
      addProblem(m, sec.line, 'EXPLAIN_SECTION', `"${sec.id}" has a second section; the first is on line ${seen.get(sec.id).line}`, readmeAbs);
      continue;
    }
    seen.set(sec.id, sec);
    if (!items.some((it) => it.id === sec.id)) {
      addProblem(m, sec.line, 'EXPLAIN_SECTION', `"${sec.id}" matches no item in ${m.rel}`, readmeAbs);
    }
  }
  asArray(m.data.items).forEach((item, i) => {
    if (!isObject(item) || typeof item.id !== 'string') return;
    const sec = seen.get(item.id);
    if (!sec) {
      addProblem(m, lineOf(m.parsed, ['items', i, 'id']), 'EXPLAIN_MISSING', `${readmeRel} has no "### \`${item.id}\`" section`);
      return;
    }
    const missing = EXPLAIN_LABELS.filter((label) => !sec.labels.has(label));
    if (missing.length > 0) {
      addProblem(m, sec.line, 'EXPLAIN_MISSING', `the "${item.id}" section lacks ${missing.map((l) => `**${l}:**`).join(', ')}`, readmeAbs);
    }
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
  const shipped = shippedIndex(all);
  for (const m of targets) {
    if (m.data === null) continue; // parse problems already recorded
    for (const f of schemaFindings('manifest.schema.json', m.data, m.parsed, '(manifest)')) {
      addProblem(m, f.line, 'SCHEMA', f.message);
    }
    checkLocation(m, byId);
    checkItems(m, entries);
    checkRequires(m, byId);
    checkUses(m, byId);
    checkFiles(m, shipped);
    checkSettings(m, shipped, byId);
    checkExplanations(m);
  }
}
