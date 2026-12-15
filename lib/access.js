// Access code: only phones that entered the code can use the corrector.
// The code is set on the server as ACCESS_CODE. After the right code is entered,
// the phone gets a cookie that the page's scripts cannot read. The cookie holds the
// time it was made and a keyed hash, never the code itself and never any text.
// The server refuses a cookie older than a year, so it can't be reused forever.
// Changing ACCESS_CODE locks out every phone that used the old code.
// Wrong codes are limited (see tooMany), so the code can't be guessed by trying many.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const MIN_CODE = 12;
const COOKIE = 'fmt_access';
const YEAR = 60 * 60 * 24 * 365;

// Capitals and extra spaces don't matter, so the code is easy to type on a phone.
const normal = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

// The server's code, or null when it is missing or too short (then nobody gets in).
function serverCode() {
  const c = normal(process.env.ACCESS_CODE || '');
  return c.length >= MIN_CODE ? c : null;
}

// The access cookie: "<time made>.<keyed hash of the code and that time>".
function token(code, made) {
  const t = made.toString(36);
  return t + '.' + createHmac('sha256', code).update('fix-my-text access v2|' + t).digest('base64url');
}

const now = () => Math.floor(Date.now() / 1000);

// True when the cookie was made with this code less than a year ago.
function validToken(got, code) {
  const t = got.split('.')[0];
  const made = parseInt(t, 36);
  if (!/^[0-9a-z]{1,10}$/.test(t) || !Number.isFinite(made)) return false;
  const age = now() - made;
  return age >= -60 && age <= YEAR && same(got, token(code, made));
}

// Limits on wrong codes, kept only in this server's memory (never on disk).
// One address gets 5 tries per 15 minutes; all addresses together get 20.
// Past a limit every try is refused, the right code too, until the time is up.
// Phones that are already unlocked keep working.
const WINDOW = 15 * 60 * 1000;
const PER_ADDRESS = 5;
const ALL_ADDRESSES = 20;
const fails = new Map(); // address -> { n, until }
let total = { n: 0, until: 0 };

function address(headers) {
  const real = String(headers['x-real-ip'] || '').trim();
  const fwd = String(headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (real || fwd || 'unknown').slice(0, 64);
}

function tooMany(ip) {
  const t = Date.now();
  if (total.until <= t) total = { n: 0, until: 0 };
  const f = fails.get(ip);
  if (f && f.until <= t) fails.delete(ip);
  return total.n >= ALL_ADDRESSES || (fails.get(ip)?.n || 0) >= PER_ADDRESS;
}

function countFail(ip) {
  const t = Date.now();
  if (fails.size > 5000) for (const [k, v] of fails) if (v.until <= t) fails.delete(k);
  if (fails.size > 5000) fails.clear();
  const f = fails.get(ip) || { n: 0, until: t + WINDOW };
  f.n++;
  fails.set(ip, f);
  if (!total.until) total.until = t + WINDOW;
  total.n++;
}

// For tests only.
export function resetLimits() {
  fails.clear();
  total = { n: 0, until: 0 };
}

function same(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function readCookie(headers) {
  for (const part of String(headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return '';
}

// True when the call comes from the page itself. Browsers always send Origin
// on a POST, so a call without it did not come from the page.
export function sameOrigin(headers) {
  const origin = headers.origin;
  const host = headers['x-forwarded-host'] || headers.host;
  try {
    return Boolean(origin && host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

// 'setup' when the server has no usable code, 'locked' without a valid cookie, else null.
export function accessError(headers) {
  const code = serverCode();
  if (!code) return 'setup';
  const got = readCookie(headers);
  return got && validToken(got, code) ? null : 'locked';
}

// Handles POST /api/unlock with { code }. Returns [status, body, setCookie?].
export async function unlock(method, headers, body) {
  if (method !== 'POST') return [405, { error: 'method' }];
  if (!sameOrigin(headers)) return [403, { error: 'origin' }];
  const code = serverCode();
  if (!code) return [503, { error: 'setup' }];
  const ip = address(headers);
  if (tooMany(ip)) return [429, { error: 'too_many' }];
  const given = body && typeof body.code === 'string' ? normal(body.code.slice(0, 200)) : '';
  // Compare hashes, so the comparison takes the same time whatever was typed.
  const made = now();
  if (!same(token(given, made), token(code, made))) {
    countFail(ip);
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    return [401, { error: 'wrong_code' }];
  }
  fails.delete(ip);
  const host = String(headers['x-forwarded-host'] || headers.host || '');
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  // SameSite=Lax, not Strict: iPhone Home Screen apps drop Strict cookies when the app
  // is reopened, which asked for the code every time. Other sites still can't use the
  // cookie: browsers don't send Lax cookies on their POST requests, and sameOrigin()
  // refuses any call that doesn't come from this page.
  const cookie = `${COOKIE}=${token(code, made)}; Path=/api; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`;
  return [200, { ok: true }, cookie];
}
