'use strict';
{
  const $ = (id) => document.getElementById(id);
  const MAX = 4000;

  const EN = {
    lang: 'en',
    title: 'Fix my text',
    wipe: 'Wipe',
    wipeAria: 'Wipe everything',
    paste: 'Paste',
    text: 'Your text',
    ph: 'Paste or type your message',
    go: 'Correct',
    busy: 'Correcting…',
    again: 'Correct again',
    copy: 'Copy',
    copied: 'Copied',
    share: 'Share',
    note: 'Nothing you type is stored. Wipe clears the screen.',
    fixed: (l) => `Corrected · ${l}`,
    words: (n) => `${n} ${n === 1 ? 'word' : 'words'} changed`,
    first: 'Type or paste a message first',
    same: (l) => `No mistakes found · ${l}`,
    langs: { en: 'English', nl: 'Dutch' },
    err: {
      too_long: `Too long. The limit is ${MAX} characters.`,
      busy: 'It is busy right now. Try again in a moment.',
      failed: 'Correcting did not work. Try again.',
      offline: 'No internet. Try again when you are online.',
    },
  };
  const NL = {
    lang: 'nl',
    title: 'Verbeter mijn tekst',
    wipe: 'Wissen',
    wipeAria: 'Alles wissen',
    paste: 'Plakken',
    text: 'Je tekst',
    ph: 'Plak of typ je bericht',
    go: 'Verbeteren',
    busy: 'Bezig met verbeteren…',
    again: 'Opnieuw verbeteren',
    copy: 'Kopiëren',
    copied: 'Gekopieerd',
    share: 'Delen',
    note: 'Niets wat je typt wordt opgeslagen. Wissen maakt het scherm leeg.',
    fixed: (l) => `Verbeterd · ${l}`,
    words: (n) => `${n} ${n === 1 ? 'woord' : 'woorden'} aangepast`,
    first: 'Plak of typ eerst je bericht',
    same: (l) => `Geen fouten gevonden · ${l}`,
    langs: { en: 'Engels', nl: 'Nederlands' },
    err: {
      too_long: `Te lang. Het maximum is ${MAX} tekens.`,
      busy: 'Het is even druk. Probeer het zo opnieuw.',
      failed: 'Verbeteren lukte niet. Probeer het opnieuw.',
      offline: 'Geen internet. Probeer het opnieuw als je online bent.',
    },
  };
  const T = /^nl\b/i.test(navigator.language || '') ? NL : EN;

  const ta = $('text');
  const go = $('go');
  const goLabel = $('goLabel');
  const result = $('result');
  const meta = $('meta');
  const fixed = $('fixed');
  const actions = $('actions');
  const paste = $('paste');
  const share = $('share');
  const count = $('count');

  // Interface text in the phone's language.
  document.documentElement.lang = T.lang;
  document.title = T.title;
  $('title').textContent = T.title;
  $('wipeLabel').textContent = T.wipe;
  $('wipe2Label').textContent = T.wipe;
  $('wipe2').setAttribute('aria-label', T.wipeAria);
  $('wipe').setAttribute('aria-label', T.wipeAria);
  $('pasteLabel').textContent = T.paste;
  $('textLabel').textContent = T.text;
  $('copyLabel').textContent = T.copy;
  $('shareLabel').textContent = T.share;
  $('note').textContent = T.note;
  ta.placeholder = T.ph;
  goLabel.textContent = T.go;

  // Everything lives in these variables only. Wipe clears them.
  let output = null;
  let busy = false;
  let gen = 0;

  const canPaste = !!(navigator.clipboard && navigator.clipboard.readText);
  share.hidden = !navigator.share;

  function grow() {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight + 2, window.innerHeight * 0.6) + 'px';
  }

  function update() {
    const n = ta.value.length;
    paste.hidden = !canPaste || n > 0;
    $('wipe').hidden = n === 0 && result.hidden;
    count.textContent = n > MAX - 500 ? `${n} / ${MAX}` : '';
    count.classList.toggle('over', n > MAX);
    go.disabled = busy || !ta.value.trim();
    if (!busy) goLabel.textContent = !ta.value.trim() ? T.first : output !== null ? T.again : T.go;
    grow();
  }

  // Compares the old and new text piece by piece (longest common subsequence).
  // Returns, for every piece of the new text, the matching piece of the old text or -1.
  function match(a, b) {
    const n = a.length;
    const m = b.length;
    const w = m + 1;
    const dp = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * w + j] = a[i] === b[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    const res = new Array(m).fill(-1);
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        res[j] = i;
        i++;
        j++;
      } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++;
      else j++;
    }
    return res;
  }

  // Words, numbers and punctuation are compared separately, so only what changed is marked.
  const TOKENS = /\s+|[\p{L}\p{N}\p{M}'’]+|[^\s\p{L}\p{N}\p{M}]/gu;
  const isSpace = (t) => /^\s/.test(t);

  // Only real word changes are marked. Capital letters and punctuation are fixed quietly.
  // Returns the number of changed words.
  function render(input, out) {
    fixed.textContent = '';
    const parts = out.match(TOKENS) || [];
    const words = parts.filter((p) => !isSpace(p));
    const before = (input.match(TOKENS) || []).filter((p) => !isSpace(p));
    const low = (x) => x.toLocaleLowerCase();
    const hit = words.length * (before.length + 1) > 4e6
      ? words.map((_, i) => i)
      : match(before.map(low), words.map(low));
    let k = 0;
    let count = 0;
    let mark = null;
    let pending = '';
    for (const p of parts) {
      const word = !isSpace(p) && hit[k++] < 0 && /[\p{L}\p{N}]/u.test(p);
      if (word) {
        if (!mark) {
          mark = document.createElement('mark');
          fixed.append(mark);
        }
        mark.append(pending + p);
        pending = '';
        count++;
      } else if (isSpace(p) && mark) {
        pending += p;
      } else {
        if (pending) fixed.append(pending);
        pending = '';
        mark = null;
        fixed.append(p);
      }
    }
    if (pending) fixed.append(pending);
    return count;
  }

  function showError(code) {
    output = null;
    result.hidden = false;
    update();
    result.classList.remove('stale');
    meta.textContent = T.err[code] || T.err.failed;
    meta.classList.add('bad');
    fixed.textContent = '';
    actions.hidden = true;
  }

  function show(input, data) {
    output = data.corrected;
    const name = T.langs[data.language] || (data.language || '').toUpperCase();
    const same = output.trim() === input.trim();
    meta.classList.remove('bad');
    const n = render(input, output);
    meta.textContent = (same ? T.same(name) : T.fixed(name) + (n ? ' · ' + T.words(n) : '')).replace(/ · $/, '');
    actions.hidden = false;
    result.classList.remove('stale');
    result.hidden = false;
    update();
    ta.blur();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    result.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }

  async function run() {
    const text = ta.value;
    if (busy || !text.trim()) return;
    if (text.length > MAX) return showError('too_long');
    const my = ++gen;
    busy = true;
    go.classList.add('busy');
    goLabel.textContent = T.busy;
    update();
    try {
      const r = await fetch('/api/correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        cache: 'no-store',
        credentials: 'omit',
      });
      const data = await r.json().catch(() => ({}));
      if (my !== gen) return;
      if (!r.ok || typeof data.corrected !== 'string') throw new Error(data.error || 'failed');
      show(text, data);
    } catch (e) {
      if (my !== gen) return;
      showError(navigator.onLine === false ? 'offline' : e.message);
    } finally {
      if (my === gen) {
        busy = false;
        go.classList.remove('busy');
        update();
      }
    }
  }

  function wipe(focus) {
    gen++;
    busy = false;
    output = null;
    ta.value = '';
    fixed.textContent = '';
    meta.textContent = '';
    result.hidden = true;
    go.classList.remove('busy');
    update();
    if (focus) ta.focus();
  }

  async function copy() {
    if (output === null) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(output);
      ok = true;
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = output;
      tmp.setAttribute('readonly', '');
      tmp.className = 'sr';
      document.body.append(tmp);
      tmp.select();
      try {
        ok = document.execCommand('copy');
      } catch {}
      tmp.remove();
    }
    if (ok) {
      const label = $('copyLabel');
      label.textContent = T.copied;
      setTimeout(() => (label.textContent = T.copy), 1600);
    }
  }

  ta.addEventListener('input', () => {
    if (output !== null) result.classList.add('stale');
    update();
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  });
  go.addEventListener('click', run);
  $('wipe').addEventListener('click', () => wipe(true));
  $('wipe2').addEventListener('click', () => {
    wipe(true);
    window.scrollTo(0, 0);
  });
  $('copy').addEventListener('click', copy);
  share.addEventListener('click', () => {
    if (output !== null) navigator.share({ text: output }).catch(() => {});
  });
  paste.addEventListener('click', async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) {
        ta.value = t.slice(0, MAX);
        update();
      }
    } catch {}
    ta.focus();
  });
  // Leaving the page clears it, so nothing is left behind.
  window.addEventListener('pagehide', () => wipe(false));
  window.addEventListener('resize', grow);

  update();
}
