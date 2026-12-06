// Tests for scripts/fetch-source.mjs: URL rewriting, file names, and saving
// a response with its metadata. Fetches go to a local server, never the network.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { MAX_BYTES, fetchSource, fileStem, rewriteUrl } from '../scripts/fetch-source.mjs';
import { tempDir } from './helpers.mjs';

describe('rewriteUrl', () => {
  test('Claude Code docs pages fetch their Markdown export', () => {
    assert.equal(rewriteUrl('https://code.claude.com/docs/en/goal'), 'https://code.claude.com/docs/en/goal.md');
    assert.equal(rewriteUrl('https://code.claude.com/docs/en/plugins/loading#trust'), 'https://code.claude.com/docs/en/plugins/loading.md');
    assert.equal(rewriteUrl('https://code.claude.com/docs/en/goal.md'), 'https://code.claude.com/docs/en/goal.md');
  });

  test('GitHub blob links fetch the raw file', () => {
    assert.equal(
      rewriteUrl('https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md'),
      'https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md',
    );
  });

  test('other URLs are kept, without the fragment', () => {
    assert.equal(rewriteUrl('https://arxiv.org/abs/2602.11988#x'), 'https://arxiv.org/abs/2602.11988');
  });

  test('only http(s) URLs are accepted', () => {
    assert.throws(() => rewriteUrl('file:///etc/passwd'), /only http\(s\)/);
    assert.throws(() => rewriteUrl('not a url'), /not a URL/);
  });
});

describe('fileStem', () => {
  test('host plus the last path parts, kebab-case', () => {
    assert.equal(fileStem('https://code.claude.com/docs/en/goal.md'), 'code-claude-com-en-goal');
    assert.equal(fileStem('https://www.example.com/'), 'example-com');
  });
});

describe('fetchSource', () => {
  let server;
  let base;
  before(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/page.md') {
        res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8' });
        res.end('# Page\n\nSome text.\n');
      } else if (req.url === '/huge') {
        res.writeHead(200, { 'content-type': 'text/plain' });
        res.end(Buffer.alloc(MAX_BYTES + 1, 'a'));
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());

  test('saves the body and a .meta.json, and never overwrites', async () => {
    const out = tempDir('afn-fetch-');
    const now = new Date('2026-12-05T12:00:00Z');
    const first = await fetchSource(`${base}/page.md`, out, now);
    const second = await fetchSource(`${base}/page.md`, out, now);
    assert.equal(path.basename(first.file), '2026-12-05-127-0-0-1-page.md');
    assert.equal(path.basename(second.file), '2026-12-05-127-0-0-1-page-2.md');
    assert.equal(fs.readFileSync(first.file, 'utf8'), '# Page\n\nSome text.\n');
    const meta = JSON.parse(fs.readFileSync(`${first.file}.meta.json`, 'utf8'));
    assert.equal(meta.status, 200);
    assert.equal(meta.bytes, Buffer.byteLength('# Page\n\nSome text.\n'));
    assert.match(meta.sha256, /^[0-9a-f]{64}$/);
    assert.equal(meta.fetched_at, '2026-12-05T12:00:00.000Z');
  });

  test('refuses an HTTP error or an oversized body, saving nothing', async () => {
    const out = tempDir('afn-fetch-');
    await assert.rejects(fetchSource(`${base}/missing`, out), /HTTP 404/);
    await assert.rejects(fetchSource(`${base}/huge`, out), /larger than/);
    assert.deepEqual(fs.readdirSync(out), []);
  });
});
