import { open, check } from './harness.mjs';

const { browser, page, errs } = await open();
const { check: test, report } = check();
try {
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    window.cisternFixture = ({ wet = false, wall = false, hazard = false, low = false, threat = true, visible = false, near = false, frozen = false, late = false, dyingLight = false } = {}) => {
      newGame(11, null);
      G.floor = wet ? 3 : 2;
      G.map = Array.from({ length: H }, () => Array(W).fill('#'));
      for (const [x, y] of [[5,4],[5,5],[6,5],[7,5],[8,5],[8,6],[8,7],[8,8]]) G.map[y][x] = '.';
      if (wall) G.map[7][8] = '#';
      G.exit = { x: 5, y: 4 };
      Object.assign(G.player, { x:5, y:5, ox:5, oy:5, ot:null, shaded:false, torches:dyingLight ? 1 : low ? 17 : 40 });
      G.water = new Uint8Array(W * H);
      if (wet) for (const y of [5,6,7,8]) G.water[y * W + 8] = 1;
      G.enemies = threat ? [{ type: frozen ? K.PALE : K.WALKER, x:visible ? 7 : hazard ? 6 : 8, y:visible || hazard ? 5 : near ? 7 : 8, alive:true, frozen, cd:0 }] : [];
      if (late) G.enemies.push({type:K.STALKER, x:8, y:6, alive:true});
      G.audioOn = false;
      AC = null;
      renderAll();
    };
  });
  async function listen(opts) {
    await page.evaluate(opts => window.cisternFixture(opts), opts);
    await page.keyboard.press('.');
    return page.evaluate(() => ({text:document.querySelector('#msg').textContent, turn:G.turn, oil:G.player.torches, hp:G.player.hp, muted:AC === null}));
  }
  const wet = await listen({wet:true});
  test('wet footsteps carry around a bend; stair direction and mute still work', /Water stirs to the east/.test(wet.text) && /stair wind comes from the north/.test(wet.text) && wet.muted, wet);
  test('listening spends a turn and burns normal oil', wet.turn === 1 && wet.oil === 39, wet);
  const dry = await listen({});
  test('dry footsteps do not carry as far as wet ones', !/Water|footstep/.test(dry.text), dry);
  const near = await listen({near:true});
  test('dry stone gives a rough direction to a nearby hidden creature', /A footstep carries from the east/.test(near.text) && !/walker/.test(near.text), near);
  const frozen = await listen({near:true,frozen:true});
  test('a frozen pale thing stays silent', !/footstep/.test(frozen.text), frozen);
  const closed = await listen({wet:true,wall:true});
  test('a disconnected chamber is not audible', !/Water|footstep/.test(closed.text), closed);
  const visible = await listen({visible:true});
  test('listening does not mark a visible enemy', !/Water|footstep/.test(visible.text), visible);
  const hurt = await listen({wet:true,hazard:true,late:true});
  test('damage takes priority over a later enemy cue', hurt.hp === 7 && /lands a blow/.test(hurt.text), hurt);
  const low = await listen({wet:true,low:true,late:true});
  test('low oil takes priority over a later enemy cue', low.oil === 16 && /burning low/.test(low.text), low);
  const gutter = await listen({dyingLight:true,late:true});
  test('a lantern outage takes priority over a later enemy cue', gutter.oil === 0 && /gutters out/.test(gutter.text), gutter);
  await page.evaluate(() => window.cisternFixture({wet:true,threat:false}));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const step = await page.evaluate(() => ({x:G.player.x, turn:G.turn, oil:G.player.torches, wake:G.fx.some(f=>f.type==='splash'&&f.x===8&&f.y===5)}));
  test('stepping into shallow water makes a wake but costs a normal step', step.x === 8 && step.turn === 3 && step.oil === 37 && step.wake, step);
  const floors = await page.evaluate(() => {
    newGame(10, null);
    const build = floor => { G.floor = floor; buildFloor(floor, false); return G.water ? [...G.water] : []; };
    const a = build(3), b = build(3); const dryAtHatch = a[G.exit.y * W + G.exit.x] === 0;
    const legal = a.every((wet,i)=>!wet || G.map[Math.floor(i/W)][i%W] === '.');
    return { same:a.join()===b.join(), volume:a.filter(Boolean).length, legal, dryAtHatch, dry:build(4).every(v=>!v) };
  });
  test('the same Cistern seed makes the same water on floor tiles, not on the hatch or elsewhere', floors.same && floors.volume > 0 && floors.legal && floors.dryAtHatch && floors.dry, floors);
  const pigment = await page.evaluate(() => {
    newGame(10, null); G.floor = 3; buildFloor(3, false);
    const i = G.water.findIndex(v => v === 1), x = i % W, y = Math.floor(i / W);
    const sample = () => [...sceneCtx.getImageData(cellPx(x), cellPx(y), 1, 1).data];
    const water = sample();
    G.water.fill(0); buildScene();
    return { water, stone: sample() };
  });
  test('the cached Cistern scene paints water, not recolored light over stone', pigment.water[2] > pigment.water[0] && pigment.stone[0] > pigment.stone[2], pigment);
  const obscured = await page.evaluate(() => {
    window.cisternFixture({wet:true,threat:false});
    G.map[5][7] = '#'; G.water[5 * W + 6] = 1;
    G.seen[5 * W + 8] = 1;
    G.fade = 0;
    buildScene();
    const clock = performance.now;
    performance.now = () => 12345;
    try {
      const grab = x => [...ctx.getImageData(cellPx(x) - 14, cellPx(5) + 1, 29, 18).data].join();
      draw();
      const clear = grab(6), shadow = grab(8);
      G.fx = [{ type:'splash', x:6, y:5, t:0.9 }, { type:'splash', x:8, y:5, t:0.9 }];
      draw();
      return { litWake: clear !== grab(6), hiddenWake: shadow !== grab(8) };
    } finally { performance.now = clock; }
  });
  test('light reveals a wake on this side of a wall, never in remembered shadow', obscured.litWake && !obscured.hiddenWake, obscured);
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.reload();
  const reduced = await page.evaluate(() => {
    newGame(10, null); G.floor = 3; buildFloor(3, false); G.enemies = [];
    const [dx,dy] = [[0,-1],[1,0],[0,1],[-1,0]].find(([dx,dy])=>waterAt(G.player.x+dx,G.player.y+dy));
    tryMovePlayer(dx,dy);
    return { motion: matchMedia('(prefers-reduced-motion: reduce)').matches, wake: G.fx.some(f=>f.type==='splash'), turn:G.turn };
  });
  test('reduced motion keeps water playable without emitting a wake', reduced.motion && !reduced.wake && reduced.turn === 1, reduced);
  const phone = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
  phone.on('pageerror', e => errs.push(e.message));
  await phone.goto(page.url());
  await phone.locator('#btnStart').tap();
  await phone.locator('#pad [data-act="wait"]').tap();
  const tap = await phone.evaluate(() => ({turn:G.turn, text:msgEl.textContent}));
  test('touch Listen uses the same turn and announces its result', tap.turn === 1 && /listen|footstep|Wings/.test(tap.text), tap);
  await phone.close();
  test('no page errors', !errs.length, errs);
  process.exitCode = report() ? 1 : 0;
} finally {
  await browser.close();
}
