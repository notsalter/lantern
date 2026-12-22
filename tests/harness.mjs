// Shared launch helpers for the Lantern QA scripts.
//
// Portable by design: the game is resolved relative to this file and Playwright is
// imported from an ordinary `playwright` install when present, falling back to a
// sibling checkout's node_modules. Set LANTERN_PLAYWRIGHT or LANTERN_CHROME to point
// at something else.
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GAME_URL = pathToFileURL(path.join(ROOT, 'index.html')).href;

async function loadPlaywright() {
  const candidates = [];
  if (process.env.LANTERN_PLAYWRIGHT) candidates.push(process.env.LANTERN_PLAYWRIGHT);
  candidates.push('playwright', 'playwright-core');
  for (const c of candidates) {
    try { return await import(c.startsWith('/') ? pathToFileURL(c).href : c); } catch (e) {}
  }
  throw new Error('playwright not found — run `npm install` in the repo or set LANTERN_PLAYWRIGHT');
}

export async function launch(extraArgs = []) {
  const { chromium } = await loadPlaywright();
  const opts = { args: ['--no-sandbox', ...extraArgs] };
  if (process.env.LANTERN_CHROME) opts.executablePath = process.env.LANTERN_CHROME;
  return chromium.launch(opts);
}

export async function open({ width = 900, height = 1150 } = {}) {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width, height } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(GAME_URL);
  await page.waitForTimeout(300);
  return { browser, page, errs };
}

export function check() {
  const ok = [], bad = [];
  const check = (name, cond, extra) => { (cond ? ok : bad).push(name + (extra !== undefined && !cond ? ' ' + JSON.stringify(extra) : '')); };
  const report = (extra) => {
    console.log('PASS', ok.length); ok.forEach(o => console.log('  +', o));
    console.log('FAIL', bad.length); bad.forEach(o => console.log('  -', o));
    if (extra !== undefined) console.log(...extra);
    return bad.length;
  };
  return { check, report, ok, bad };
}

export { fs, path, fileURLToPath, pathToFileURL };
