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
    note: 'This app saves nothing. Mistral AI corrects your text.',
    refresh: 'Refresh app',
    privTitle: 'Privacy: what happens to your text',
    priv: [
      ['What happens', [
        'This app saves nothing. Your text stays on this screen until you tap Wipe or close the page.',
        'To correct it, your text is sent to Mistral AI, a French AI company.',
        'Mistral keeps it for up to 30 days to check for misuse, then deletes it.',
        'One cookie remembers your access code. It holds none of your text.',
      ]],
      ['Do not paste', [
        'Passwords, PIN codes or access codes',
        'Bank or card numbers',
        'BSN, passport or ID numbers',
        'Health information',
        "Other people's private details, such as an address or phone number",
        'Customer data or work information your employer keeps out of AI tools',
      ]],
      ['Good habits', [
        'Write [name] instead of a real name.',
        'Paste only the part you want fixed.',
        'Tap Wipe when you are done.',
      ]],
    ],
    fixed: (l) => `Corrected · ${l}`,
    same: (l) => `No mistakes found · ${l}`,
    langs: { en: 'English', nl: 'Dutch' },
    lockTitle: 'Enter your access code',
    lockHint: 'You only need to do this once on this phone.',
    unlock: 'Unlock',
    unlocking: 'Checking…',
    show: 'Show',
    hide: 'Hide',
    lockErr: {
      wrong_code: 'That code is not right. Try again.',
      too_many: 'Too many wrong tries. Wait 15 minutes, then try again.',
      failed: 'Unlocking did not work. Try again.',
    },
    err: {
      setup: 'The access code is not set up on the server yet.',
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
    note: 'Deze app bewaart niets. Mistral AI verbetert je tekst.',
    refresh: 'App vernieuwen',
    privTitle: 'Privacy: wat er met je tekst gebeurt',
    priv: [
      ['Wat er gebeurt', [
        'Deze app bewaart niets. Je tekst blijft op dit scherm tot je op Wissen tikt of de pagina sluit.',
        'Om je tekst te verbeteren, gaat hij naar Mistral AI, een Frans AI-bedrijf.',
        'Mistral bewaart hem maximaal 30 dagen om misbruik op te sporen en verwijdert hem daarna.',
        'Eén cookie onthoudt je toegangscode. Daar staat niets van je tekst in.',
      ]],
      ['Plak hier niet', [
        'Wachtwoorden, pincodes of toegangscodes',
        'Bank- of pasnummers',
        'BSN-, paspoort- of ID-nummers',
        'Medische gegevens',
        'Privégegevens van anderen, zoals een adres of telefoonnummer',
        'Klantgegevens of werkinformatie die je werkgever niet in AI-tools wil',
      ]],
      ['Goede gewoontes', [
        'Schrijf [naam] in plaats van een echte naam.',
        'Plak alleen het stuk dat je wilt laten verbeteren.',
        'Tik op Wissen als je klaar bent.',
      ]],
    ],
    fixed: (l) => `Verbeterd · ${l}`,
    same: (l) => `Geen fouten gevonden · ${l}`,
    langs: { en: 'Engels', nl: 'Nederlands' },
    lockTitle: 'Vul je toegangscode in',
    lockHint: 'Dit hoef je maar één keer te doen op deze telefoon.',
    unlock: 'Ontgrendelen',
    unlocking: 'Controleren…',
    show: 'Toon',
    hide: 'Verberg',
    lockErr: {
      wrong_code: 'Die code klopt niet. Probeer het opnieuw.',
      too_many: 'Te vaak een verkeerde code. Wacht 15 minuten en probeer het dan opnieuw.',
      failed: 'Ontgrendelen lukte niet. Probeer het opnieuw.',
    },
    err: {
      setup: 'De toegangscode is nog niet ingesteld op de server.',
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
  const lock = $('lock');
  const codeIn = $('code');
  const codeErr = $('codeErr');
  const showCode = $('showCode');
  const unlockLabel = $('unlockLabel');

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
  $('privTitle').textContent = T.privTitle;
  $('refreshLabel').textContent = T.refresh;
  $('privShow').textContent = T.show;
  $('privHide').textContent = T.hide;
  for (const [head, items] of T.priv) {
    const h = document.createElement('h2');
    h.textContent = head;
    const ul = document.createElement('ul');
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      ul.append(li);
    }
    $('privBody').append(h, ul);
  }
  $('codeLabel').textContent = T.lockTitle;
  $('lockHint').textContent = T.lockHint;
  showCode.textContent = T.show;
  unlockLabel.textContent = T.unlock;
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
    if (!busy) goLabel.textContent = output !== null && ta.value.trim() ? T.again : T.go;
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
  }

  function showError(code) {
    output = null;
    lock.hidden = true;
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
    lock.hidden = true;
    const name = T.langs[data.language] || (data.language || '').toUpperCase();
    const same = output.trim() === input.trim();
    meta.classList.remove('bad');
    render(input, output);
    meta.textContent = (same ? T.same(name) : T.fixed(name)).replace(/ · $/, '');
    actions.hidden = false;
    result.hidden = false;
    update();
    // If the text was edited while waiting, this result is already out of date:
    // show it faded and leave the typing alone.
    const edited = ta.value !== input;
    result.classList.toggle('stale', edited);
    if (edited) return;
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
        credentials: 'same-origin',
      });
      const data = await r.json().catch(() => ({}));
      if (my !== gen) return;
      if (r.status === 401 && data.error === 'locked') return askCode();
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

  // Empties the code box and hides what was typed in it again.
  function clearCode() {
    codeIn.value = '';
    codeIn.type = 'password';
    showCode.textContent = T.show;
    showCode.setAttribute('aria-pressed', 'false');
    codeErr.textContent = '';
  }

  // First use on this phone: ask for the access code, then carry on correcting.
  function askCode() {
    result.hidden = true;
    lock.hidden = false;
    codeErr.textContent = '';
    update();
    codeIn.focus();
    lock.scrollIntoView({ block: 'nearest' });
  }

  let unlocking = false;
  async function unlock(e) {
    e.preventDefault();
    if (unlocking || !codeIn.value.trim()) return codeIn.focus();
    const my = gen;
    unlocking = true;
    unlockLabel.textContent = T.unlocking;
    codeErr.textContent = '';
    let data = {};
    let ok = false;
    try {
      const r = await fetch('/api/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeIn.value }),
        cache: 'no-store',
        credentials: 'same-origin',
      });
      data = await r.json().catch(() => ({}));
      ok = r.ok;
    } catch {
      data = { error: navigator.onLine === false ? 'offline' : 'failed' };
    }
    unlocking = false;
    unlockLabel.textContent = T.unlock;
    if (my !== gen) return; // Wipe ran meanwhile
    if (ok) {
      clearCode();
      lock.hidden = true;
      return run();
    }
    if (data.error === 'setup') return showError('setup');
    codeErr.textContent = T.lockErr[data.error] || T.err[data.error] || T.lockErr.failed;
    codeIn.select();
  }

  function wipe(focus) {
    gen++;
    busy = false;
    output = null;
    ta.value = '';
    fixed.textContent = '';
    meta.textContent = '';
    result.hidden = true;
    lock.hidden = true;
    clearCode();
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
  lock.addEventListener('submit', unlock);
  showCode.addEventListener('click', () => {
    const shown = codeIn.type === 'password';
    codeIn.type = shown ? 'text' : 'password';
    showCode.textContent = shown ? T.hide : T.show;
    showCode.setAttribute('aria-pressed', String(shown));
    codeIn.focus();
  });
  $('wipe').addEventListener('click', () => wipe(true));
  $('wipe2').addEventListener('click', () => {
    wipe(true);
    window.scrollTo(0, 0);
  });
  $('copy').addEventListener('click', copy);
  // Loads the newest version of the app. Home Screen apps have no reload button.
  $('refresh').addEventListener('click', () => {
    wipe(false);
    location.reload();
  });
  share.addEventListener('click', () => {
    if (output !== null) navigator.share({ text: output }).catch(() => {});
  });
  paste.addEventListener('click', async () => {
    const my = gen;
    try {
      const t = await navigator.clipboard.readText();
      // Skip it if Wipe ran (or the page was left) while reading.
      if (t && my === gen) {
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
