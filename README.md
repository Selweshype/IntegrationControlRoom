# Fix my text

A small web page for fixing a message before you send it.
Paste or type your text, tap **Correct**, and the corrected version appears underneath, ready to copy.

It fixes spelling, grammar, missing words, wrong word choice and sentences that don't read well.
It keeps your tone: a quick chat stays casual, a work email stays professional.
It works in English and Dutch, and it never translates: Dutch stays Dutch, English stays English.

## Privacy

- The app saves nothing: no accounts, no history, no analytics.
- One cookie keeps your phone unlocked (see **Access code**). It holds no text, and the page's scripts cannot read it.
- The text lives only on the screen. **Wipe** clears it, and so does closing the page.
- The page can only talk to its own server (a strict content security policy blocks everything else).
- The server passes your text to Mistral AI and sends the answer back. It does not log or save the text.
- Mistral keeps API requests for 30 days to check for misuse, then deletes them. Ask Mistral support for Zero Data Retention to stop this, and turn off model training in your Mistral account's privacy settings.
- The page says this in a short line, and the **Privacy** panel under it lists what not to paste (passwords, bank and ID numbers, health information, other people's private details, customer data).

## Access code

Only phones that know the access code can use the corrector, so nobody else can spend your Mistral credit.

- You choose the code and set it on the server as `ACCESS_CODE`. Use at least 12 characters, for example four random words.
- Capitals and extra spaces don't matter, so the code is easy to type on a phone.
- The first time you tap **Correct** on a phone, the page asks for the code. After that the phone stays unlocked (for up to a year).
- To lock out every phone, change `ACCESS_CODE` and redeploy. Each phone then asks for the new code.
- If `ACCESS_CODE` is missing or too short, nobody gets in.
- Wrong codes are limited: 5 tries per 15 minutes from one address, and 20 from all addresses together. Past a limit, unlocking waits 15 minutes. Phones that are already unlocked keep working.
- The server checks the cookie's age, so a copied cookie stops working after a year.

## Security

- Headers block other sites from loading the page in a frame, force HTTPS, and stop scripts from writing HTML into the page (Trusted Types).
- Each answer from Mistral is capped at 4096 tokens, which keeps the cost of one call small.
- The local server only listens on your own computer (set `HOST=0.0.0.0` to try it from a phone on your Wi-Fi).
- **App vernieuwen / Refresh app** at the bottom reloads the newest version. Home Screen apps have no reload button.

## Put it online (Vercel, free plan)

1. Sign in at vercel.com with GitHub and choose **Add New → Project**.
2. Import this repository. Keep the default settings (no build step).
3. Under **Environment Variables**, add two variables:
   - `MISTRAL_API_KEY`: your Mistral key. Use a separate key for the live site, not the one you build with.
   - `ACCESS_CODE`: the access code you made up (at least 12 characters).
4. Click **Deploy** and open the address Vercel gives you.
5. On your phone, open it in Safari and choose **Share → Add to Home Screen**.
6. Open it from the home screen, paste a message, tap **Correct** and enter your access code once.

The server part runs in Paris (`regions` in `vercel.json`), close to Mistral.
The app uses Mistral's main address (`api.mistral.ai`), which does not promise where the model runs.
Mistral offers a Europe-only address (`api.eu.mistral.ai`) at a slightly higher price.

Optional setting: `MISTRAL_MODEL` (default `mistral-medium-latest`; `mistral-small-latest` is cheaper but makes more mistakes).

Set a monthly spending limit in your Mistral account, so a leaked key can't cost much.

## Run it on your computer

Needs Node.js 20 or newer.

```
MISTRAL_API_KEY=your-key ACCESS_CODE='your access code' node server.js
```

Then open http://localhost:3000.

## Tests

```
npm test                              # checks without calling Mistral
MISTRAL_API_KEY=your-key node test/run.mjs mistral-medium-latest   # runs the 20 sample messages
MISTRAL_API_KEY=your-key node test/run.mjs mistral-medium-latest test/out/holdout.json test/holdout.json
```

`test/messages.json` holds the 20 messages used to tune the corrections.
`test/spelling.json` holds 34 messages with badly misspelled words and the real words that should come out; the run reports how many were found.
`test/holdout.json` holds 20 other messages that were never used for tuning, to check that the corrections work on new text too.
Results are written to `test/out/` (not saved in git).

## Files

| File | What it does |
|---|---|
| `public/` | The page: `index.html`, `app.css`, `app.js` |
| `api/correct.js` | The hosted function the page calls |
| `api/unlock.js` | The hosted function that checks the access code |
| `lib/access.js` | Access code check and the unlock cookie |
| `lib/correct.js` | The correction instructions and the call to Mistral |
| `lib/headers.js` | Security headers (same as `vercel.json`) |
| `server.js` | Local server for trying it out |
| `test/` | Sample messages and tests |
