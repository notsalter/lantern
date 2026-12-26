import assert from 'node:assert/strict';
import { open } from './harness.mjs';

const { browser, page, errs } = await open();
// A known route on seed 10. After selecting the seed, all actions are real keys.
const route = 'wwwwwwdwwwwwaaaaaawssdssssssssddddddddaaaawwwwawwwwwwaaaawwwwwwwwdwwwwaaaawasddddddddsssds';
const arrows = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' };
try {
  await page.evaluate(() => newGame(10));
  await page.keyboard.press('Enter');
  for (const move of route) await page.keyboard.press(arrows[move]);
  const result = await page.evaluate(() => ({
    won: G.won, floor: G.floor, turn: G.turn, hp: G.player.hp,
    overlay: overlayState, oil: G.player.torches,
    hud: torchEl.getAttribute('aria-label'),
  }));
  console.log('moves', route.length, JSON.stringify(result), 'errors', JSON.stringify(errs));
  assert.equal(result.won, true, 'the route must pay the seal and win');
  assert.equal(result.floor, 5);
  assert.equal(result.overlay, 'win');
  assert.equal(result.oil, 1);
  assert.match(result.hud, /oil 1 of/);
  assert.deepEqual(errs, []);
} finally {
  await browser.close();
}
