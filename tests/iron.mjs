import { open, check } from './harness.mjs';

const { browser, page, errs } = await open();
const { check: test, report } = check();
try {
  const paint = await page.evaluate(() => {
    function px(floor) {
      newGame(8, null);
      G.floor = floor;
      buildFloor(floor, false);
      let tile = null;
      for (let y = 1; y < H - 1 && !tile; y++) for (let x = 1; x < W - 1; x++) {
        if (G.map[y][x] === '.' && !(x === G.exit.x && y === G.exit.y)) tile = [x, y];
      }
      return {
        stone: [...sceneCtx.getImageData(cellPx(tile[0]) + 6, cellPx(tile[1]) + 8, 1, 1).data],
        hatch: [...sceneCtx.getImageData(cellPx(G.exit.x), cellPx(G.exit.y), 1, 1).data],
      };
    }
    return { iron: px(5), stone: px(2) };
  });
  test('floor five grate is darker and less warm than ordinary stone', paint.iron.stone[0] < paint.stone.stone[0] - 25 && paint.iron.stone[2] / paint.iron.stone[0] > paint.stone.stone[2] / paint.stone.stone[0], paint);
  test('the hatch stays darker than the grate around it', paint.iron.hatch[0] < paint.iron.stone[0] - 20, paint.iron);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const quick = await page.evaluate(() => {
    newGame(5, null); overlayState = null; showOverlay();
    G.floor = 5; buildFloor(5, false); G.enemies = []; G.items = [];
    const ex = G.exit;
    const step = [[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy]) => !isWall(ex.x - dx, ex.y - dy));
    G.player.x = ex.x - step[0]; G.player.y = ex.y - step[1];
    G.player.torches = 20; G.player.lantern = true;
    tryMovePlayer(step[0], step[1]);
    return { won: G.won, oil: G.player.torches, overlay: overlayState, shown: !overlayEl.classList.contains('hidden') };
  });
  test('reduced motion shows the result as soon as the price is paid', quick.won && quick.oil === 0 && quick.overlay === 'win' && quick.shown, quick);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  const held = await page.evaluate(() => {
    newGame(5, null); overlayState = null; showOverlay();
    G.floor = 5; buildFloor(5, false); G.enemies = []; G.items = [];
    const ex = G.exit;
    const step = [[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy]) => !isWall(ex.x - dx, ex.y - dy));
    G.player.x = ex.x - step[0]; G.player.y = ex.y - step[1];
    G.player.torches = 22;
    tryMovePlayer(step[0], step[1]);
    return { won: G.won, oil: G.player.torches, overlay: overlayState, shown: !overlayEl.classList.contains('hidden'), flare: !!(G.sealFlare && G.sealFlare.t > 0) };
  });
  test('the win is recorded before the card covers the opening', held.won && held.oil === 2 && held.overlay === 'win' && !held.shown && held.flare, held);
  await page.locator('#btnAgain').waitFor({ state: 'visible', timeout: 1500 });
  test('the result card follows the opening', await page.evaluate(() => overlayState === 'win' && !overlayEl.classList.contains('hidden')));
  test('no page errors', !errs.length, errs);
  process.exitCode = report() ? 1 : 0;
} finally {
  await browser.close();
}
