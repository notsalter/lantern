import { open, check, GAME_URL } from './harness.mjs';

const { browser, page, errs } = await open();
const { check: test, report } = check();
const layout = () => page.evaluate(() => ({
  seed: G.seed, map: G.map, seen: [...G.seen],
  enemies: G.enemies.map(e => [e.type, e.x, e.y]),
  items: G.items.map(i => [i.type, i.x, i.y]),
}));

try {
  await page.locator('#btnStart').click();
  const first = await layout();
  await page.evaluate(() => die());
  await page.locator('#btnAgain').click();
  await page.keyboard.press('Enter');
  test('ordinary start and same-seed retry have identical opening state', JSON.stringify(first) === JSON.stringify(await layout()));
  await page.keyboard.press('m');
  const seeds = new Set([first.seed]);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('r');
    seeds.add(await page.evaluate(() => G.seed));
  }
  test('R does not cycle between two seeds', seeds.size === 5, [...seeds]);
  test('starting a new run preserves mute', await page.evaluate(() => G.audioOn === false));

  await page.goto(GAME_URL);
  await page.locator('#btnDaily').focus();
  await page.keyboard.press('Enter');
  test('Enter on Daily uses the daily seed', await page.evaluate(() => overlayState === null && G.seed === dailySeed()));

  const result = await page.evaluate(() => {
    function room(walls = []) {
      newGame(13);
      overlayState = null;
      G.map = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) =>
        x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.'));
      for (const [x, y] of walls) G.map[y][x] = '#';
      G.player.x = 5; G.player.y = 5;
      G.player.ox = 5; G.player.oy = 5; G.player.ot = null;
      G.enemies = []; G.items = [];
      G.exit = { x: W - 2, y: H - 2 };
      G.seen.fill(0); G.fade = 0;
      showOverlay();
    }
    const mob = (type, x, y) => ({ type, x, y, hp: 1, alive: true });
    room([[5, 4]]);
    playerWait();
    const blocked = 3 * W + 5, clear = 5 * W + 7;
    const sight = [lightAt(5, 3), G.light[blocked], G.seen[blocked], G.seen[clear], lightAt(13, 15)];
    const memory = G.seen.join();
    computeLightField(9.5, 9.5);
    const stableMemory = memory === G.seen.join();
    G.player.shaded = true;
    const finiteRange = [...G.map].every((row, y) => row.every((_, x) => Number.isFinite(lightAt(x, y))));
    room([[6, 5], [5, 6]]);
    const corner = [hasLOS(5, 5, 6, 6), hasLOS(6, 6, 5, 5)];
    room([[8, 8], [6, 6]]);
    G.player.x = G.player.ox = 10; G.player.y = G.player.oy = 8;
    renderAll();
    playerWait();
    const pinch = {
      los: hasLOS(10, 8, 4, 6),
      reverse: hasLOS(4, 6, 10, 8),
      mask: [...maskCtx.getImageData(cellPx(4), cellPx(6), 1, 1).data].slice(0, 3).join(),
      light: G.light[6 * W + 4], seen: G.seen[6 * W + 4],
    };
    room([[8, 8], [5, 7]]);
    const sameSide = [hasLOS(10, 8, 4, 6), hasLOS(4, 6, 10, 8)];
    room([[6, 5], [5, 6]]);
    G.enemies.push(mob(K.WALKER, 6, 6));
    playerWait();
    const diagonalHp = G.player.hp;
    tryMovePlayer(1, 1);
    const illegal = [G.turn, G.enemies[0].alive];
    room();
    G.enemies.push(mob(K.WALKER, 6, 5));
    playerWait();
    const cardinalHp = G.player.hp;
    room([[3, 5], [4, 4], [4, 6]]);
    G.enemies.push(mob(K.STALKER, 4, 5));
    playerWait();
    const retreat = [G.enemies[0].x, G.enemies[0].y, G.player.hp];
    room();
    G.player.torches = 59;
    G.items.push({ x: 6, y: 5, type: K.OIL });
    tryMovePlayer(1, 0);
    const pickup = G.fx.find(f => f.type === 'text')?.text;
    room();
    G.floor = FLOORS;
    G.player.torches = SEAL_COST + 2;
    renderAll();
    G.exit = { x: 6, y: 5 };
    tryMovePlayer(1, 0);
    const seal = [G.won, G.player.torches, torchEl.getAttribute('aria-label')];
    return { sight, stableMemory, finiteRange, corner, pinch, sameSide, diagonalHp, cardinalHp, illegal, retreat, pickup, seal };
  });
  test('a pillar blocks model light, rendered tile light and discovery', result.sight.slice(0, 4).join() === '0,0,0,1', result.sight);
  test('rendering from a tweened position cannot add explored tiles', result.stableMemory);
  test('light brightness is finite at the hooded fringe', result.finiteRange);
  test('a closed diagonal corner blocks sight in both directions', result.corner.every(v => v === false), result.corner);
  test('a ray cannot reveal a silhouette through opposing corner grazes', !result.pinch.los && !result.pinch.reverse && result.pinch.mask === '0,0,0' && result.pinch.light === 0 && result.pinch.seen === 0, result.pinch);
  test('corner grazes on one side leave the other side open', result.sameSide.every(Boolean), result.sameSide);
  test('an enemy cannot hit diagonally through a corner', result.diagonalHp === 8, result.diagonalHp);
  test('a cardinal enemy strike still wounds the player', result.cardinalHp === 7, result.cardinalHp);
  test('illegal diagonal player inputs cannot spend a turn or kill', result.illegal.join() === '1,true', result.illegal);
  test('a cornered stalker stays off the player tile', result.retreat.join() === '4,5,8', result.retreat);
  test('oil pickup animation displays actual fuel gained at cap', result.pickup === '+1', result.pickup);
  test('victory HUD reflects the oil after payment', result.seal[0] && result.seal[1] === 2 && /oil 2 of/.test(result.seal[2]), result.seal);
  test('no page errors', !errs.length, errs);
  process.exitCode = report() ? 1 : 0;
} finally {
  await browser.close();
}
