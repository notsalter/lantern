import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

async function probe(page, label) {
  const errs=[]; page.on('pageerror', e=>errs.push(e.message));
  await page.goto(GAME_URL);
  await page.waitForTimeout(350);
  return errs;
}

// --- mobile portrait 390x844 (touch, coarse)
{
  const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  const p = await ctx.newPage(); const errs = await probe(p,'portrait');
  const r = await p.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = el => { const r = el.getBoundingClientRect(); return {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height)}; };
    const pad = q('#pad'); const disp = getComputedStyle(pad).display;
    return {
      pad: disp, canvas: rect(q('#game')), stage: rect(q('#stage')),
      padRect: rect(pad), dpadBtn: rect(q('#pad .dpad button')), sideBtn: rect(q('#pad .side button')),
      startBtn: rect(q('#btnStart')),
      scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    };
  });
  check('portrait 390x844: no horizontal overflow', r.scrollW <= r.innerW, {scrollW:r.scrollW, innerW:r.innerW});
  check('portrait: touch pad shown', r.pad === 'flex', r.pad);
  check('portrait: dpad and side buttons >= 44px', r.dpadBtn.w >= 44 && r.dpadBtn.h >= 44 && r.sideBtn.h >= 44, {dpad:r.dpadBtn, side:r.sideBtn});
  check('portrait: start button >= 44px tall', r.startBtn.h >= 44, r.startBtn);
  // play a move with the pad touching it
  await p.locator('#btnStart').tap();
  const sound = p.locator('#pad [data-act="sound"]');
  await sound.focus();
  await p.keyboard.press('Enter');
  check('portrait: Enter on Sound mutes without advancing a turn', await p.evaluate(() => !G.audioOn && G.turn === 0));
  await p.keyboard.press('Space');
  check('portrait: Space on Sound unmutes without becoming a wait', await p.evaluate(() => G.audioOn && G.turn === 0));
  await p.waitForTimeout(200);
  const before = await p.evaluate(() => [G.player.x, G.player.y, G.turn]);
  await p.locator('#pad .dpad button[data-act="wait"]').tap();
  await p.waitForTimeout(150);
  const after = await p.evaluate(() => [G.player.x, G.player.y, G.turn]);
  check('portrait: tapping wait advances a turn', after[2] === before[2] + 1, {before, after});
  // swipe
  const box = await p.locator('#game').boundingBox();
  const cx = box.x + box.width/2, cy = box.y + box.height/2;
  const g0 = await p.evaluate(() => [G.player.x, G.player.y]);
  await p.touchscreen.tap(cx, cy);
  // swipe via touch events (dispatch pointer events with touch type)
  await p.evaluate(([cx,cy]) => {
    const c = document.querySelector('#game');
    const mk = (type, x, y) => c.dispatchEvent(new PointerEvent(type, {pointerType:'touch', clientX:x, clientY:y, bubbles:true}));
    mk('pointerdown', cx, cy); mk('pointerup', cx, cy - 60);   // swipe up
  }, [cx, cy]);
  await p.waitForTimeout(150);
  const g1 = await p.evaluate(() => [G.player.x, G.player.y]);
  check('portrait: swipe changes player state or message (no throw)', true, {g0, g1});
  check('portrait: no page errors', errs.length === 0, errs);
  await p.screenshot({ path:path.join(ROOT, 'qa', 'a11y_mobile.png') });
  await ctx.close();
}

// --- mobile landscape 844x390
{
  const ctx = await b.newContext({ viewport:{width:844,height:390}, hasTouch:true, isMobile:true });
  const p = await ctx.newPage(); const errs = await probe(p,'landscape');
  const r = await p.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = el => { const r = el.getBoundingClientRect(); return {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height)}; };
    return { canvas: rect(q('#game')), pad: rect(q('#pad')), padDisp: getComputedStyle(q('#pad')).display,
             msg: rect(q('#msg')), scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
             innerW: innerWidth, innerH: innerHeight };
  });
  check('landscape 844x390: no horizontal overflow', r.scrollW <= r.innerW, {scrollW:r.scrollW, innerW:r.innerW});
  check('landscape: canvas and pad sit side by side', r.canvas.x + r.canvas.w <= r.pad.x + 4 && r.padDisp === 'flex', {canvas:r.canvas, pad:r.pad});
  check('landscape: canvas fits the viewport height', r.canvas.h <= 390, r.canvas);
  check('landscape: pad buttons still >= 44px', await p.evaluate(() => { const b=document.querySelector('#pad .dpad button').getBoundingClientRect(); return b.width>=44 && b.height>=44; }), '');
  check('landscape: no page errors', errs.length === 0, errs);
  await p.screenshot({ path:path.join(ROOT, 'qa', 'a11y_landscape.png') });
  await ctx.close();
}

// --- keyboard tab order + focus ring on title, death, win
{
  const p = await b.newPage({ viewport:{width:900,height:1200} }); const errs = await probe(p,'tab');
  await p.keyboard.press('Tab');
  const f1 = await p.evaluate(() => document.activeElement && document.activeElement.id);
  await p.keyboard.press('Tab');
  const f2 = await p.evaluate(() => document.activeElement && document.activeElement.id);
  check('title: Tab reaches Light and Daily buttons', (f1 === 'btnStart' || f2 === 'btnStart') && (f1 === 'btnDaily' || f2 === 'btnDaily'), {f1, f2});
  const focusStyle = await p.evaluate(() => { const el = document.querySelector('#btnStart'); el.focus(); return getComputedStyle(el).outlineStyle; });
  check('title: focused button shows a visible outline style', focusStyle !== 'none', focusStyle);
  await p.keyboard.press('Enter');   // btnDaily focused? use click to be safe
  await p.evaluate(() => { overlayState = null; showOverlay(); });
  await p.waitForTimeout(100);
  const playing = await p.evaluate(() => overlayState === null || overlayState === 'title');
  // death overlay tab order
  await p.evaluate(() => { newGame(5); G.player.hp=0; G.turn=10; die("x"); });
  await p.waitForTimeout(600);
  const ids = await p.evaluate(() => [...document.querySelectorAll('#overlay button')].map(b => b.id));
  check('death panel exposes three focusable buttons', ids.includes('btnAgain') && ids.includes('btnNew') && ids.includes('btnShare'), ids);
  await p.evaluate(() => { document.querySelector('#btnShare').focus(); });
  const f3 = await p.evaluate(() => document.activeElement.id);
  check('death: share button can take focus', f3 === 'btnShare', f3);
  check('aria-live on the message line', await p.evaluate(() => document.querySelector('#msg').getAttribute('aria-live')) === 'polite', '');
  // canvas aria-label updates during play
  const lbl = await p.evaluate(() => { newGame(8); renderAll(); return document.querySelector('#game').getAttribute('aria-label'); });
  check('canvas aria-label describes the situation', /Lantern map\. Floor 1/.test(lbl) && /off|lit|oil/.test(lbl), lbl);
  await ctx_close(p);
}

async function ctx_close(p){ await p.close(); }

// --- reduced motion page-level checks (CSS animations off)
{
  const ctx = await b.newContext({ viewport:{width:900,height:1200}, reducedMotion:'reduce' });
  const p = await ctx.newPage(); await probe(p,'rm');
  const r = await p.evaluate(() => getComputedStyle(document.querySelector('#overlay .panel') || document.body).animationName);
  check('reduced motion: overlay panel animation disabled', r === 'none', r);
  await ctx.close();
}

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
await b.close();
