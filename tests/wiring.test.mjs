// Checks on how a few screens and files are wired (read as text).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
function walk(dir, out = []) {
  for (const name of readdirSync(join(ROOT, dir))) {
    const p = join(dir, name);
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|html|md|json|txt|xml)$/.test(name)) out.push(p);
  }
  return out;
}

test('support address: the business address, and no other mail address anywhere a person can see', () => {
  assert.match(read('src/links.ts'), /export const SUPPORT_EMAIL = 'bkdigitalleads@gmail\.com';/);
  for (const f of [...walk('src'), ...walk('docs'), ...walk('store'), 'App.tsx', 'app.json']) {
    for (const m of read(f).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z.]{2,}/g) ?? []) {
      if (/@(2x|3x)\./.test(m)) continue; // image file names
      assert.equal(m, 'bkdigitalleads@gmail.com', f);
    }
  }
});

test('exported PDF: margins are passed to the printer, since the iPhone ignores margins set in the page CSS', () => {
  const s = read('src/exporting.ts');
  assert.match(s, /const PDF_MARGINS = \{ top: \d+, right: \d+, bottom: \d+, left: \d+ \};/);
  assert.match(s, /Print\.printToFileAsync\(\{ html: pdfHtml\(pages, day\), margins: PDF_MARGINS \}\)/);
});

test('trial wait: the App Store answer about a free trial has a time limit on both screens that ask', () => {
  const trial = read('src/trial.ts');
  assert.match(trial, /const TRIAL_WAIT_MS = 5000;/);
  assert.match(trial, /export function withTrialWait<T>\(answer: Promise<T>, none: T\): Promise<T> \{\s*return Promise\.race\(/);
  assert.match(read('src/screens/Welcome.tsx'), /return withTrialWait\(offerPromise, null\);/);
  assert.match(read('src/screens/Paywall.tsx'), /setTrialEligible\(await withTrialWait\(getTrialEligibleIds\([^;]*\), new Set<string>\(\)\)\);/);
});
