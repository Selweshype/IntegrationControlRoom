import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { handle, MAX_CHARS } from '../lib/correct.js';
import { createHmac } from 'node:crypto';
import { unlock, resetLimits } from '../lib/access.js';
import { HEADERS } from '../lib/headers.js';

process.env.MISTRAL_API_KEY = 'test-key';
process.env.ACCESS_CODE = 'Blue bike  lamp rain';
const SITE = { host: 'fix.example', origin: 'https://fix.example' };
const [, , setCookie] = await unlock('POST', SITE, { code: 'blue bike lamp rain' });
const H = { ...SITE, cookie: setCookie.split(';')[0] };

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

test('the corrector needs the access cookie', async () => {
  const calls = fakeMistral('{"language":"en","corrected":"Hi."}');
  assert.deepEqual(await handle('POST', SITE, { text: 'hi' }), [401, { error: 'locked' }]);
  const bad = { ...SITE, cookie: 'fmt_access=made-up' };
  assert.deepEqual(await handle('POST', bad, { text: 'hi' }), [401, { error: 'locked' }]);
  assert.equal(calls.length, 0, 'Mistral must not be called without access');
});

test('the right code unlocks; capitals and extra spaces do not matter', async () => {
  const [status, body, cookie] = await unlock('POST', SITE, { code: '  BLUE bike lamp  Rain ' });
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true });
  assert.match(cookie, /^fmt_access=[0-9a-z]+\.[\w-]+; Path=\/api; Max-Age=\d+; HttpOnly; SameSite=Strict; Secure$/);
  assert.equal(cookie.toLowerCase().includes('blue'), false, 'the cookie never holds the code');
  const [, , local] = await unlock('POST', { host: 'localhost:3000', origin: 'http://localhost:3000' }, { code: 'blue bike lamp rain' });
  assert.doesNotMatch(local, /Secure/);
});

test('a wrong code, another site or GET does not unlock', async () => {
  assert.deepEqual((await unlock('POST', SITE, { code: 'blue bike lamp' })).slice(0, 2), [401, { error: 'wrong_code' }]);
  assert.equal((await unlock('POST', { host: 'fix.example', origin: 'https://evil.example' }, { code: 'blue bike lamp rain' }))[0], 403);
  assert.equal((await unlock('POST', { host: 'fix.example' }, { code: 'blue bike lamp rain' }))[0], 403);
  assert.equal((await unlock('GET', SITE, null))[0], 405);
});

test('with no usable code on the server, nobody gets in', async () => {
  const saved = process.env.ACCESS_CODE;
  try {
    for (const code of [undefined, 'short']) {
      if (code === undefined) delete process.env.ACCESS_CODE;
      else process.env.ACCESS_CODE = code;
      assert.deepEqual(await handle('POST', H, { text: 'hi' }), [503, { error: 'setup' }]);
      assert.deepEqual(await unlock('POST', SITE, { code: 'short' }), [503, { error: 'setup' }]);
    }
  } finally {
    process.env.ACCESS_CODE = saved;
  }
});

// Makes a cookie the way the server does, with a chosen time.
function cookieMadeAt(seconds, code = 'blue bike lamp rain') {
  const t = seconds.toString(36);
  const mac = createHmac('sha256', code).update('fix-my-text access v2|' + t).digest('base64url');
  return { ...SITE, cookie: `fmt_access=${t}.${mac}` };
}

test('the server refuses old, future, forged and first-version cookies', async () => {
  const calls = fakeMistral('{"language":"en","corrected":"Hi."}');
  const nowS = Math.floor(Date.now() / 1000);
  assert.equal((await handle('POST', cookieMadeAt(nowS - 3600), { text: 'hi' }))[0], 200);
  for (const h of [
    cookieMadeAt(nowS - 366 * 24 * 3600), // older than a year
    cookieMadeAt(nowS + 3600), // made in the future
    cookieMadeAt(nowS, 'another code here'), // made with another code
    { ...SITE, cookie: 'fmt_access=' + createHmac('sha256', 'blue bike lamp rain').update('fix-my-text access v1').digest('base64url') },
  ]) {
    assert.deepEqual(await handle('POST', h, { text: 'hi' }), [401, { error: 'locked' }]);
  }
  assert.equal(calls.length, 1);
});

test('after 5 wrong codes from one address, that address must wait, even with the right code', async () => {
  resetLimits();
  const A = { ...SITE, 'x-real-ip': '203.0.113.1' };
  const B = { ...SITE, 'x-real-ip': '203.0.113.2' };
  const wrong = await Promise.all([1, 2, 3, 4, 5].map((i) => unlock('POST', A, { code: 'wrong guess ' + i })));
  assert.ok(wrong.every((r) => r[0] === 401));
  assert.deepEqual(await unlock('POST', A, { code: 'blue bike lamp rain' }), [429, { error: 'too_many' }]);
  assert.equal((await unlock('POST', B, { code: 'blue bike lamp rain' }))[0], 200, 'other addresses still get in');
  assert.equal((await handle('POST', H, { text: 'hi' }))[0] !== 401, true, 'unlocked phones keep working');
  resetLimits();
});

test('after 20 wrong codes from many addresses, unlocking pauses for everyone', async () => {
  resetLimits();
  await Promise.all(Array.from({ length: 20 }, (_, i) => unlock('POST', { ...SITE, 'x-real-ip': '198.51.100.' + i }, { code: 'wrong guess ' + i })));
  assert.deepEqual(await unlock('POST', { ...SITE, 'x-real-ip': '192.0.2.9' }, { code: 'blue bike lamp rain' }), [429, { error: 'too_many' }]);
  resetLimits();
  assert.equal((await unlock('POST', { ...SITE, 'x-real-ip': '192.0.2.9' }, { code: 'blue bike lamp rain' }))[0], 200);
});

test('Mistral is asked for at most 4096 tokens per answer', async () => {
  const calls = fakeMistral('{"language":"en","corrected":"Hi."}');
  await handle('POST', H, { text: 'hi' });
  assert.equal(JSON.parse(calls[0].init.body).max_tokens, 4096);
});
