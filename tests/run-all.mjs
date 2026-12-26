// Runs the Lantern QA suite in order, parses each script's output, and exits non-zero
// if any script failed or reported a page error.
//
//   node run-all.mjs            # the full suite (no screenshots, no 200-seed sweep)
//   node run-all.mjs --quick    # skip the fuzzers and balance
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const quick = process.argv.includes('--quick');

// [script, args, minimum expectation]
const suite = [
  ['smoke.mjs', [], 'smoke'],
  ['verify.mjs', [], 'checks'],
  ['features.mjs', [], 'checks'],
  ['moth.mjs', [], 'checks'],
  ['seal.mjs', [], 'checks'],
  ['iron.mjs', [], 'checks'],
  ['fairness.mjs', [], 'checks'],
  ['record.mjs', [], 'checks'],
  ['audio.mjs', [], 'checks'],
  ['a11y.mjs', [], 'checks'],
  ['entry.mjs', [], 'checks'],
  ['keys.mjs', [], 'json'],
  ['listen.mjs', [], 'json'],
  ['cistern.mjs', [], 'checks'],
  ['anim2.mjs', [], 'json'],
  ['final.mjs', [], 'json'],
  ['baseline.mjs', [], 'perf'],
  ...(quick ? [] : [['fuzz.mjs', [], 'checks'], ['fuzz1.mjs', [], 'checks']]),
  ...(quick ? [] : [['balance.mjs', ['24'], 'json']]),
];

let failed = 0;
const rows = [];
for (const [script, args, kind] of suite) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(DIR, script), ...args], { cwd: DIR, encoding: 'utf8', timeout: 300000 });
  const out = (r.stdout || '') + (r.stderr || '');
  let ok = r.status === 0;
  let note = '';
  if (kind === 'checks') {
    const m = out.match(/^FAIL (\d+)/m) || out.match(/PASS \d+ FAIL (\d+)/);
    ok = ok && !!m && m[1] === '0';
    note = m ? `FAIL ${m[1]}` : 'no PASS/FAIL line';
  } else if (kind === 'json') {
    const clean = /"errors":\s*\[\s*\]|errors \[\]/.test(out) && !/"errors":\[[^\]]/.test(out) && !/errors \[[^\]]/.test(out);
    ok = ok && clean;
    note = clean ? 'errors []' : 'errors reported';
  } else if (kind === 'perf') {
    ok = ok && /perf \{/.test(out) && /errors \[\]/.test(out);
    note = (out.match(/perf (\{[^}]*\})/) || [])[1] || '';
  } else if (kind === 'smoke') {
    ok = ok && /errors \[\]/.test(out);
    note = 'errors []';
  }
  if (!ok) { failed++; console.log(`--- ${script} output ---\n${out.slice(-1500)}`); }
  rows.push({ script, ok, ms: Date.now() - t0, note });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${script.padEnd(16)} ${String(Date.now() - t0).padStart(6)} ms  ${note}`);
}
console.log(`\n${rows.filter(r => r.ok).length}/${rows.length} scripts passed${failed ? ` — ${failed} FAILED` : ''}`);
process.exit(failed ? 1 : 0);
