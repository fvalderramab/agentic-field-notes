#!/usr/bin/env node
// PostToolUse hook for Write and Edit. After Claude writes an entry or a
// setup or playbook manifest, it validates that file and, on findings, exits 2
// with them on stderr, so Claude fixes them right away. Writing a manifest's
// README or one of its files/ re-validates that manifest, since its checks
// cover both. The write has already
// happened; this is feedback, not a block. A hook's matcher sees tool names
// only, so this script checks the path itself.

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { isEntryPath } from '../lib/gate.mjs';
import { isManifestPath, owningManifest } from '../lib/manifests.mjs';
import { validateRepo } from '../validate.mjs';
import { projectDir, readHookInput, relativeInside } from './lib.mjs';

/** Findings as text lines for the file in `input`, or [] when it isn't checked or is clean. */
export function findingsFor(input, root) {
  const file = input.tool_input?.file_path;
  if (typeof file !== 'string') return [];
  let rel = relativeInside(root, file);
  if (rel === null) return [];
  if (!isEntryPath(rel) && !isManifestPath(rel)) rel = owningManifest(root, rel);
  if (rel === null) return [];
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return [];
  const { findings } = validateRepo({ root, files: [abs] });
  return findings.map((f) => `${path.relative(root, f.file).split(path.sep).join('/')}:${f.line}: ${f.code} ${f.message}`);
}

async function main() {
  const input = await readHookInput();
  const root = projectDir(input);
  const lines = findingsFor(input, root);
  if (lines.length === 0) return 0;
  process.stderr.write(`The validator found problems in the file you just wrote. Fix them before you continue:\n${lines.join('\n')}\n`);
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main();
  } catch (err) {
    process.stderr.write(`validate-on-edit hook failed: ${err.message}\n`);
    process.exitCode = 1; // a non-blocking error: shown, and the session goes on
  }
}
