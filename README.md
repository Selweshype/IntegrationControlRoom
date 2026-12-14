# Fix my text

A small web page for fixing a message before you send it.
Paste or type your text, tap **Correct**, and the corrected version appears underneath, ready to copy.

It fixes spelling, grammar, missing words, wrong word choice and sentences that don't read well.
It keeps your tone: a quick chat stays casual, a work email stays professional.
It works in English and Dutch, and it never translates: Dutch stays Dutch, English stays English.

## Nothing is stored

- No accounts, no history, no cookies, no analytics.
- The text lives only on the screen. **Wipe** clears it, and so does closing the page.
- The page can only talk to its own server (a strict content security policy blocks everything else).
- The server passes your text to Mistral and sends the answer back. It does not log or save the text.
- On the Mistral side: use a paid plan (paid API data is not used for training) and ask Mistral support for Zero Data Retention.

## Put it online (Vercel, free plan)

1. Sign in at vercel.com with GitHub and choose **Add New → Project**.
2. Import this repository. Keep the default settings (no build step).
3. Under **Environment Variables**, add `MISTRAL_API_KEY` with your Mistral key.
   Use a separate key for the live site, not the one you build with.
4. Click **Deploy** and open the address Vercel gives you.
5. On your phone, open it in Safari and choose **Share → Add to Home Screen**.

The server part runs in Paris (`regions` in `vercel.json`), close to Mistral.
The app uses Mistral's main address (`api.mistral.ai`), which does not promise where the model runs.
Mistral offers a Europe-only address (`api.eu.mistral.ai`) at a slightly higher price.

Optional setting: `MISTRAL_MODEL` (default `mistral-medium-latest`; `mistral-small-latest` is cheaper but makes more mistakes).

Set a monthly spending limit in your Mistral account, so a leaked key can't cost much.

## Run it on your computer

Needs Node.js 20 or newer.

```
MISTRAL_API_KEY=your-key node server.js
```

Then open http://localhost:3000.

## Tests

```
npm test                              # checks without calling Mistral
MISTRAL_API_KEY=your-key node test/run.mjs mistral-medium-latest   # runs the 20 sample messages
MISTRAL_API_KEY=your-key node test/run.mjs mistral-medium-latest test/out/holdout.json test/holdout.json
```

`test/messages.json` holds the 20 messages used to tune the corrections.
`test/holdout.json` holds 20 other messages that were never used for tuning, to check that the corrections work on new text too.
Results are written to `test/out/` (not saved in git).

## Files

| File | What it does |
|---|---|
| `public/` | The page: `index.html`, `app.css`, `app.js` |
| `api/correct.js` | The hosted function the page calls |
| `lib/correct.js` | The correction instructions and the call to Mistral |
| `lib/headers.js` | Security headers (same as `vercel.json`) |
| `server.js` | Local server for trying it out |
| `test/` | Sample messages and tests |
