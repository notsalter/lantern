import { launch, GAME_URL, check } from './harness.mjs';
import { seed10Route } from './fixtures/seed10.mjs';

const browser = await launch();
const { check: test, report } = check();
const errors = [];
const cases = [[320,568,true], [390,844,true], [568,320,true], [844,390,true], [844,521,true], [700,780,false], [1024,600,false], [1280,800,false]];
try {
  for (const [width,height,touch] of cases) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(GAME_URL);
    const entry = await page.evaluate(() => {
      const onScreen = id => {
        const el = document.getElementById(id), b = el.getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && b.height >= 44 && el.contains(hit);
      };
      return {start:onScreen('btnStart'), daily:onScreen('btnDaily'), padInert:document.querySelector('#pad').inert,
        noOverflow:document.documentElement.scrollWidth <= innerWidth, scrollY};
    });
    test(`${width}×${height}: both start actions are visible and usable at first paint`, entry.start && entry.daily && entry.noOverflow && entry.scrollY === 0 && entry.padInert, entry);
    const open = touch ? 'tap' : 'click';
    await page.locator('#btnStart')[open]();
    const game = await page.evaluate((touch) => {
      const fits = el => { const b = el.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; };
      return { map:fits(canvas), msg:fits(msgEl), pad:!touch || fits(document.querySelector('#pad')), active:document.activeElement.id, turn:G.turn, scrollY };
    },touch);
    test(`${width}×${height}: dungeon, status and applicable pad fit after starting`, game.map && game.msg && game.pad && game.turn === 0 && game.active === 'game' && game.scrollY === 0, game);
    if (touch) await page.locator('#pad [data-act="wait"]').tap(); else await page.keyboard.press('.');
    test(`${width}×${height}: Listen spends one turn`, await page.evaluate(() => G.turn === 1));
    if (!touch && width === 700) {
      const desk = await page.evaluate(() => ({
        pad: getComputedStyle(document.querySelector('#pad')).display,
        w: Math.round(canvas.getBoundingClientRect().width),
      }));
      test('a narrow mouse window hides the pad and keeps a larger board', desk.pad === 'none' && desk.w >= 420, desk);
    }
    if (touch) {
      await page.locator('#pad [data-act="hood"]').tap();
      test(`${width}×${height}: hood exposes its current state`, await page.evaluate(() => !!G.player.shaded && document.querySelector('#pad [data-act="hood"]').getAttribute('aria-pressed') === 'true' && G.turn === 2));
      await page.locator('#pad [data-act="sound"]').tap();
      test(`${width}×${height}: Sound toggles without spending a turn`, await page.evaluate(() => !G.audioOn && document.querySelector('#pad [data-act="sound"]').getAttribute('aria-pressed') === 'false' && G.turn === 2));
    }
    await page.evaluate(() => { G.player.hp = 0; die('A walker found you.'); });
    await page.locator('#btnAgain').waitFor({state:'visible'});
    const result = await page.evaluate(() => {
      const el = document.getElementById('btnAgain');
      const r = el.getBoundingClientRect();
      return { visible: r.bottom <= innerHeight && r.right <= innerWidth && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)), active:document.activeElement.id,
        inert:document.querySelector('#pad').inert };
    });
    test(`${width}×${height}: death offers a visible, focused retry`, result.visible && result.active === 'btnAgain' && result.inert, result);
    if (!result.visible) { await page.close(); continue; }
    const seed = await page.evaluate(() => G.seed);
    await page.locator('#btnAgain')[open]();
    await page.locator('#btnStart')[open]();
    test(`${width}×${height}: retry starts the same seed`, await page.evaluate(seed => G.seed === seed && G.turn === 0,seed));
    await page.close();
  }

  const keys = await browser.newPage({viewport:{width:900,height:760},reducedMotion:'reduce'});
  keys.on('pageerror',e=>errors.push(e.message)); await keys.goto(GAME_URL);
  const summary=keys.locator('summary');
  if (await summary.count()) {
    await keys.keyboard.press('Tab'); await keys.keyboard.press('Tab'); await keys.keyboard.press('Tab');
    test('Tab reaches Field notes after the start buttons', await summary.evaluate(el => document.activeElement === el));
    await keys.keyboard.press('Enter');
    test('Enter expands field notes without starting a run', await keys.evaluate(() => document.querySelector('details').open && overlayState === 'title' && G.turn === 0));
    await keys.keyboard.press('Escape');
    test('Escape closes field notes and leaves focus on its summary', await summary.evaluate(el => !el.parentElement.open && document.activeElement === el));
  } else test('optional Field notes disclosure exists', false);
  await keys.locator('#btnDaily').focus(); await keys.keyboard.press('Space');
  test('Space activates the focused Daily button exactly once', await keys.evaluate(() => G.seed === dailySeed() && overlayState === null && G.turn === 0));

  const phone = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message)); await phone.goto(GAME_URL);
  await phone.locator('#btnDaily').tap();
  test('Daily starts with touch without scrolling', await phone.evaluate(() => G.seed === dailySeed() && overlayState === null && scrollY === 0));
  const before = await phone.evaluate(() => {
    const {x,y} = G.player;
    const [dx,dy] = Object.values(STEPS).find(([dx,dy]) => !isWall(x+dx,y+dy));
    return {x,y,dx,dy,turn:G.turn};
  });
  const box = await phone.locator('#game').boundingBox(), cx = box.x+box.width/2, cy = box.y+box.height/2;
  const cdp = await phone.context().newCDPSession(phone);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+before.dx*40,y:cy+before.dy*40}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const swiped = await phone.evaluate(() => ({x:G.player.x,y:G.player.y,turn:G.turn,scrollY}));
  test('a real touch gesture moves one cell instead of scrolling the map', swiped.x===before.x+before.dx && swiped.y===before.y+before.dy && swiped.turn===before.turn+1 && swiped.scrollY===0, swiped);
  await phone.close();

  const carry = await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  carry.on('pageerror',e=>errors.push(e.message)); await carry.goto(GAME_URL);
  await carry.evaluate(() => newGame(10)); await carry.locator('#btnStart').tap();
  for (const move of seed10Route) {
    await carry.keyboard.press(move);
    if (await carry.evaluate(() => G.floor === 3)) break;
  }
  const cistern = await carry.evaluate(() => ({floor:G.floor, message:msgEl.textContent, down:document.querySelector('[data-act=down]').getBoundingClientRect().bottom, h:innerHeight}));
  test('small portrait keeps the whole pad visible through the real Cistern arrival', cistern.floor===3 && /Cistern/.test(cistern.message) && cistern.down<=cistern.h, cistern);
  await carry.evaluate(() => { G.player.hp = 1; G.player.torches = 0; G.player.lantern = false; G.enemies = []; G.turn = 1; });
  await carry.locator('[data-act=wait]').focus(); await carry.keyboard.down('Enter');
  await carry.locator('#btnAgain').waitFor({state:'visible'});
  await carry.keyboard.down('Enter'); await carry.keyboard.up('Enter');
  test('held Enter does not skip the result when focus moves to retry', await carry.evaluate(() => overlayState === 'dead' && document.activeElement.id==='btnAgain'));
  await carry.keyboard.press('Enter');
  test('a fresh Enter activates the focused retry', await carry.evaluate(() => overlayState === 'title' && G.seed === 10));
  await carry.close();

  const copyPage = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  copyPage.on('pageerror',e=>errors.push(e.message)); await copyPage.goto(GAME_URL);
  await copyPage.locator('#btnStart').tap();
  await copyPage.context().grantPermissions(['clipboard-read','clipboard-write']);
  await copyPage.bringToFront();
  await copyPage.evaluate(async () => { await navigator.clipboard.writeText('Ready'); win(); });
  await copyPage.locator('#btnShare').tap();
  const copied = await copyPage.waitForFunction(() => {
    const text = document.querySelector('.copy-status').textContent;
    return text === 'Result copied.' || text === 'Could not copy the result.' ? text : null;
  }, null, {timeout:5000}).then(h => h.jsonValue()).catch(() => copyPage.locator('.copy-status').textContent());
  test('Copy result writes the run to the clipboard', copied === 'Result copied.' && await copyPage.evaluate(async () => (await navigator.clipboard.readText()).includes(`seed ${G.seed}`)), copied);
  const previous = await copyPage.evaluate(() => G.seed);
  await copyPage.locator('#btnNew').tap();
  test('New seed changes the upcoming dungeon without starting it', await copyPage.evaluate(old => G.seed !== old && G.turn === 0 && overlayState === 'title', previous));
  test('no browser errors', errors.length === 0,errors);
  process.exitCode=report()?1:0;
} finally { await browser.close(); }
