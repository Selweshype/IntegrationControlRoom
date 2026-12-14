import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { handle, MAX_CHARS } from '../lib/correct.js';
import { HEADERS } from '../lib/headers.js';

process.env.MISTRAL_API_KEY = 'test-key';
const H = { host: 'fix.example', origin: 'https://fix.example' };

function fakeMistral(content, status = 200) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
  };
  return calls;
}

test('only POST is accepted', async () => {
  assert.equal((await handle('GET', H, null))[0], 405);
});

test('empty and too long text are refused', async () => {
  assert.equal((await handle('POST', H, { text: '   ' }))[0], 400);
  assert.equal((await handle('POST', H, { text: 'x'.repeat(MAX_CHARS + 1) }))[0], 413);
});

test('calls from another site, or with no Origin, are refused', async () => {
  const [status] = await handle('POST', { host: 'fix.example', origin: 'https://evil.example' }, { text: 'hi' });
  assert.equal(status, 403);
  assert.equal((await handle('POST', { host: 'fix.example' }, { text: 'hi' }))[0], 403);
});

test('returns the corrected text and language', async () => {
  const calls = fakeMistral('{"language":"nl","corrected":"Ik vind hem leuk."}');
  const [status, body] = await handle('POST', H, { text: 'ik vindt hem leuk' });
  assert.equal(status, 200);
  assert.deepEqual(body, { language: 'nl', corrected: 'Ik vind hem leuk.' });
  assert.equal(calls[0].url, 'https://api.mistral.ai/v1/chat/completions');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer test-key');
  const sent = JSON.parse(calls[0].init.body);
  assert.match(sent.messages[1].content, /<message>\nik vindt hem leuk\n<\/message>/);
});

test('upstream errors become a short error, never the text', async () => {
  fakeMistral('', 500);
  const [status, body] = await handle('POST', H, { text: 'secret name Jan' });
  assert.equal(status, 502);
  assert.equal(JSON.stringify(body).includes('Jan'), false);
  fakeMistral('', 429);
  assert.equal((await handle('POST', H, { text: 'hi' }))[0], 429);
  fakeMistral('not json');
  assert.equal((await handle('POST', H, { text: 'hi' }))[0], 502);
});

test('hosting headers match the local server headers', async () => {
  const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)));
  const got = Object.fromEntries(cfg.headers[0].headers.map((h) => [h.key, h.value]));
  assert.deepEqual(got, HEADERS);
});

test('the page has no storage, cookies or outside addresses', async () => {
  for (const f of ['index.html', 'app.js', 'app.css']) {
    const s = await readFile(new URL(`../public/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /localStorage|sessionStorage|indexedDB|document\.cookie/, f);
    assert.doesNotMatch(s, /https?:\/\/(?!www\.w3\.org)/, f);
  }
});
