// Changes that only a person may approve, shared by the status-gate hook
// (before Claude writes a file) and scripts/gate.mjs (CI, over a pull
// request's diff):
//   - an entry's status set to adopted, rejected, deprecated or superseded
//   - an entry's evidence raised to E2
//   - an entry deleted (entries are deprecated or superseded, never deleted)
//   - any change under setups/ or playbooks/, the product
// Agents may draft all of these; a person approves them.

import { isObject, parseYaml, splitFrontmatter } from './yaml.mjs';

export const GATED_STATUSES = Object.freeze(['adopted', 'rejected', 'deprecated', 'superseded']);
export const GATED_EVIDENCE = 'E2';
export const APPROVAL_LABEL = 'human-approved';

const toPosix = (p) => p.replaceAll('\\', '/');

/** entries/<area>/<file>.md, not entries/README.md. */
export function isEntryPath(rel) {
  const parts = toPosix(rel).split('/');
  return parts.length === 3 && parts[0] === 'entries' && parts[2].endsWith('.md');
}

/** Anything under setups/ or playbooks/. */
export function isProductPath(rel) {
  const first = toPosix(rel).split('/')[0];
  return first === 'setups' || first === 'playbooks';
}

/** id, status and evidence from an entry's text; nulls when it can't be read. */
function entryFields(text) {
  const none = { id: null, status: null, evidence: null };
  if (typeof text !== 'string') return none;
  const fm = splitFrontmatter(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  if (!fm) return none;
  const { data } = parseYaml(fm.yaml, 2);
  if (!isObject(data)) return none;
  const str = (v) => (typeof v === 'string' ? v : null);
  return { id: str(data.id), status: str(data.status), evidence: str(data.evidence) };
}

/**
 * Gated changes between two versions of one file, by repo-relative path.
 * `before` is null for a new file and `after` is null for a deleted one.
 * Returns [{ path, kind, message }], where kind is status, evidence,
 * entry-deleted or product.
 */
export function gatedChanges(rel, before, after) {
  const file = toPosix(rel);
  if (before === after) return [];
  if (isProductPath(file)) {
    const what = before === null ? 'added' : after === null ? 'deleted' : 'changed';
    return [{ path: file, kind: 'product', message: `${file} ${what}` }];
  }
  if (!isEntryPath(file)) return [];
  const was = entryFields(before);
  if (after === null) {
    return [{ path: file, kind: 'entry-deleted', message: `${was.id ?? file} deleted (deprecate or supersede entries instead)` }];
  }
  const now = entryFields(after);
  const name = now.id ?? was.id ?? file;
  const changes = [];
  if (now.status !== null && GATED_STATUSES.includes(now.status) && now.status !== was.status) {
    changes.push({ path: file, kind: 'status', message: `${name}: status ${was.status ?? '(new entry)'} → ${now.status}` });
  }
  if (now.evidence === GATED_EVIDENCE && was.evidence !== GATED_EVIDENCE) {
    changes.push({ path: file, kind: 'evidence', message: `${name}: evidence ${was.evidence ?? '(new entry)'} → ${GATED_EVIDENCE}` });
  }
  return changes;
}

/**
 * The CI decision for a set of gated changes. `event` describes the workflow
 * run: { name, action, label, sender, owner }, from GitHub's event payload.
 *
 * On a pull request with gated changes, only the run triggered by the
 * repository owner applying the approval label passes. Any later event, such
 * as a new push or another label change, fails until the owner applies the
 * label again, so an approval always covers the latest commits.
 * Returns { pass, reportOnly, reason }.
 */
export function gateDecision(changes, event = {}) {
  if (changes.length === 0) return { pass: true, reportOnly: false, reason: 'No gated changes.' };
  if (event.name !== 'pull_request') {
    return { pass: true, reportOnly: true, reason: 'Not a pull request, so this run only reports the gated changes.' };
  }
  const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a !== '' && a.toLowerCase() === b.toLowerCase();
  if (event.action === 'labeled' && event.label === APPROVAL_LABEL) {
    if (same(event.sender, event.owner)) {
      return { pass: true, reportOnly: false, reason: `Approved: ${event.sender} applied "${APPROVAL_LABEL}" after the latest change.` };
    }
    return {
      pass: false,
      reportOnly: false,
      reason: `"${APPROVAL_LABEL}" was applied by ${event.sender || 'an unknown account'}, not by the repository owner (${event.owner || 'unknown'}).`,
    };
  }
  return {
    pass: false,
    reportOnly: false,
    reason: `These changes need the repository owner's approval. Review them, then apply the "${APPROVAL_LABEL}" label; if it is already on the pull request, remove it and apply it again, so the approval covers the latest commits.`,
  };
}
