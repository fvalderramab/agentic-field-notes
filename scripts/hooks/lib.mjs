// Helpers shared by this repo's Claude Code hook scripts.

import path from 'node:path';
import process from 'node:process';

/** The hook's JSON input from stdin. */
export async function readHookInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text === '' ? {} : JSON.parse(text);
}

/** The project root: CLAUDE_PROJECT_DIR when Claude Code sets it, else the hook's cwd. */
export function projectDir(input) {
  return process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
}

/** `file` relative to `root` with forward slashes, or null when it lies outside `root`. */
export function relativeInside(root, file) {
  const rel = path.relative(root, path.resolve(root, file));
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join('/');
}
