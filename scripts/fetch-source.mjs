#!/usr/bin/env node
// Fetches a source for /capture and saves the raw response to inbox/raw/,
// which is gitignored, with a .meta.json beside it. It prints only the saved
// path: the main session never reads the content. The source-reader subagent
// reads it, as data.
//
// Rewrites a few URLs to their raw form so quotes come out exact:
//   code.claude.com/docs/<page>            -> code.claude.com/docs/<page>.md
//   github.com/<owner>/<repo>/blob/<ref>/… -> raw.githubusercontent.com/<owner>/<repo>/<ref>/…
//
// Usage: node scripts/fetch-source.mjs <url> [--out DIR]
// Exit codes: 0 saved, 1 fetch failed, 2 usage error.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 30_000;
const USER_AGENT = 'agentic-field-notes-fetch/1.0';
const DEFAULT_OUT = fileURLToPath(new URL('../inbox/raw/', import.meta.url));
const USAGE = 'usage: node scripts/fetch-source.mjs <url> [--out DIR]';

const EXTENSIONS = [
  [/markdown/, '.md'],
  [/html/, '.html'],
  [/json/, '.json'],
  [/pdf/, '.pdf'],
  [/^text\//, '.txt'],
];

class UsageError extends Error {}

/** The URL to fetch for `input`: http(s) only, rewritten to a raw form where one exists. */
export function rewriteUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new UsageError(`not a URL: ${input}`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new UsageError(`only http(s) URLs are fetched, not ${url.protocol}`);
  url.hash = '';
  if (url.hostname === 'code.claude.com' && url.pathname.startsWith('/docs/') && !/\.(md|txt)$/.test(url.pathname)) {
    url.pathname = `${url.pathname.replace(/\/+$/, '')}.md`;
    url.search = '';
  }
  const blob = url.hostname === 'github.com' ? /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url.pathname) : null;
  if (blob) return `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3]}`;
  return url.toString();
}

/** A short, safe file-name stem for a URL: <host>-<last path parts>. */
export function fileStem(input) {
  const url = new URL(input);
  const host = url.hostname.replace(/^www\./, '');
  const tail = url.pathname.split('/').filter(Boolean).slice(-2).join('-').replace(/\.(md|html?|txt)$/, '');
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return [clean(host), clean(tail)].filter(Boolean).join('-').slice(0, 80) || 'source';
}

function extensionFor(contentType, finalUrl) {
  if (/\.md$/.test(new URL(finalUrl).pathname)) return '.md';
  for (const [pattern, ext] of EXTENSIONS) if (pattern.test(contentType)) return ext;
  return '.bin';
}

/** Read a response body, refusing more than MAX_BYTES. */
async function readCapped(response) {
  const chunks = [];
  let total = 0;
  for await (const chunk of response.body) {
    total += chunk.length;
    if (total > MAX_BYTES) throw new Error(`response is larger than ${MAX_BYTES} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Fetch `input` and save it under `outDir`. Returns { file, meta }. */
export async function fetchSource(input, outDir = DEFAULT_OUT, now = new Date()) {
  const target = rewriteUrl(input);
  const response = await fetch(target, {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': USER_AGENT, accept: 'text/markdown, text/plain;q=0.9, text/html;q=0.8, */*;q=0.5' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${target}`);
  const body = await readCapped(response);
  const contentType = response.headers.get('content-type') ?? '';
  const finalUrl = response.url || target;

  fs.mkdirSync(outDir, { recursive: true });
  const stem = `${now.toISOString().slice(0, 10)}-${fileStem(finalUrl)}`;
  const ext = extensionFor(contentType, finalUrl);
  let file = path.join(outDir, `${stem}${ext}`);
  for (let n = 2; fs.existsSync(file); n += 1) file = path.join(outDir, `${stem}-${n}${ext}`);

  const meta = {
    url: input,
    fetched_url: target,
    final_url: finalUrl,
    fetched_at: now.toISOString(),
    status: response.status,
    content_type: contentType,
    bytes: body.length,
    sha256: crypto.createHash('sha256').update(body).digest('hex'),
  };
  fs.writeFileSync(file, body);
  fs.writeFileSync(`${file}.meta.json`, `${JSON.stringify(meta, null, 2)}\n`);
  return { file, meta };
}

async function main(argv) {
  let url;
  let outDir = DEFAULT_OUT;
  try {
    for (let i = 0; i < argv.length; i += 1) {
      if (argv[i] === '--out') {
        if (i + 1 >= argv.length) throw new UsageError('--out needs a value');
        outDir = path.resolve(argv[(i += 1)]);
      } else if (argv[i] === '-h' || argv[i] === '--help') {
        console.log(USAGE);
        return 0;
      } else if (url === undefined) url = argv[i];
      else throw new UsageError(`unexpected argument ${argv[i]}`);
    }
    if (url === undefined) throw new UsageError('a URL is required');
    rewriteUrl(url); // validate before any network access
  } catch (err) {
    console.error(`fetch-source: ${err.message}\n${USAGE}`);
    return 2;
  }
  try {
    const { file } = await fetchSource(url, outDir);
    console.log(path.relative(process.cwd(), file) || file);
    return 0;
  } catch (err) {
    console.error(`fetch-source: ${err.message}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
