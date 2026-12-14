// Runs the 20 test messages through the corrector, one at a time.
// Usage: node test/run.mjs [model] [outfile] [messages file, default test/messages.json]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { correctText } from '../lib/correct.js';

const model = process.argv[2] || 'mistral-small-latest';
const outFile = process.argv[3] || `test/out/${model}.json`;
const msgs = JSON.parse(await readFile(process.argv[4] || new URL('./messages.json', import.meta.url)));
const out = { model, en: [], nl: [] };
for (const lang of ['en', 'nl']) {
  for (const text of msgs[lang]) {
    const t0 = Date.now();
    const r = await correctText(text, { model });
    out[lang].push({ input: text, output: r.corrected, language: r.language, ms: Date.now() - t0 });
  }
}
await mkdir(new URL('./out/', import.meta.url), { recursive: true });
await writeFile(outFile, JSON.stringify(out, null, 2));
const all = [...out.en, ...out.nl];
const ms = all.map((x) => x.ms).sort((a, b) => a - b);
const wrong = ['en', 'nl'].reduce((n, lang) => n + out[lang].filter((x) => x.language !== lang).length, 0);
console.log(`${model}: median ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms, wrong language ${wrong}`);
