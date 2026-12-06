// Shared helpers for files read as YAML: entry frontmatter and setup or
// playbook manifests. They keep YAML node positions, so every finding can
// point at the line that caused it, and map JSON Schema errors to those lines.

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { LineCounter, parseDocument } from 'yaml';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const asArray = (v) => (Array.isArray(v) ? v : []);

/** A file's text without a leading byte-order mark. */
export function readText(abs) {
  const text = fs.readFileSync(abs, 'utf8');
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Split "---\n<yaml>\n---\n<body>". Returns null when the text has no frontmatter. */
export function splitFrontmatter(text) {
  const m = FRONTMATTER_RE.exec(text);
  if (!m) return null;
  return {
    yaml: m[1],
    body: text.slice(m[0].length),
    bodyStartLine: m[0].split('\n').length - (m[0].endsWith('\n') ? 0 : 1),
  };
}

/**
 * Parse YAML, keeping node positions. `firstLine` is the file line the YAML
 * starts on: 2 for frontmatter, 1 for a whole-file manifest. Duplicate keys
 * are errors. Returns { data, doc, lineCounter, offset, errors: [{ line, message }] };
 * data is null when there are errors.
 */
export function parseYaml(text, firstLine = 1) {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { lineCounter, uniqueKeys: true, prettyErrors: false });
  const offset = firstLine - 1;
  const errors = doc.errors.map((err) => ({
    line: lineCounter.linePos(err.pos[0]).line + offset,
    message: err.message.split('\n')[0],
  }));
  return { data: errors.length > 0 ? null : doc.toJS(), doc, lineCounter, offset, errors };
}

/** File line of the YAML node at `segments`, falling back to its nearest existing parent. */
export function lineOf(parsed, segments) {
  if (!parsed?.doc) return 1;
  for (let segs = segments; segs.length > 0; segs = segs.slice(0, -1)) {
    const node = parsed.doc.getIn(segs, true);
    if (node && node.range) return parsed.lineCounter.linePos(node.range[0]).line + parsed.offset;
  }
  return 1;
}

const validators = new Map();

/** The compiled validator for schemas/<name>, compiled once. */
function schemaValidator(name) {
  if (!validators.has(name)) {
    const schemaPath = fileURLToPath(new URL(`../../schemas/${name}`, import.meta.url));
    // strictRequired is off: `required` inside if/then/else names properties declared at the parent level.
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
    addFormats(ajv, ['date', 'uri']);
    validators.set(name, ajv.compile(JSON.parse(fs.readFileSync(schemaPath, 'utf8'))));
  }
  return validators.get(name);
}

/**
 * Validate `data` against schemas/<name>. Returns [{ line, message }], with
 * lines taken from `parsed`. `rootLabel` names the document in messages about
 * its top level, such as "(frontmatter)".
 */
export function schemaFindings(name, data, parsed, rootLabel) {
  const validate = schemaValidator(name);
  if (validate(data)) return [];
  const findings = [];
  for (const err of validate.errors) {
    if (err.keyword === 'if') continue; // "must match then schema" repeats the specific error
    const segments = err.instancePath
      .split('/')
      .slice(1)
      .map((s) => (/^\d+$/.test(s) ? Number(s) : s.replace(/~1/g, '/').replace(/~0/g, '~')));
    let message = err.message;
    let lineSegments = segments;
    if (err.keyword === 'additionalProperties') {
      message += `: "${err.params.additionalProperty}"`;
      lineSegments = [...segments, err.params.additionalProperty];
    } else if (err.keyword === 'enum') {
      message += `: ${err.params.allowedValues.join(', ')}`;
    } else if (err.keyword === 'const') {
      message += `: ${JSON.stringify(err.params.allowedValue)}`;
    } else if (err.keyword === 'false schema') {
      message = 'is not allowed here';
    }
    findings.push({ line: lineOf(parsed, lineSegments), message: `${err.instancePath || rootLabel} ${message}` });
  }
  return findings;
}
