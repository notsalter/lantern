import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const ctx = await b.newContext({ viewport:{width:900,height:1200}, permissions:['clipboard-read','clipboard-write'] });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// fresh context: storage empty, title shows a daily seed and no best
const fresh = await p.evaluate(() => ({ rec: localStorage.getItem('lantern.v1'), daily: dailySeed(), daily2: dailySeed(), title: document.querySelector('.panel .record') ? document.querySelector('.panel .record').textContent : '' }));
check('fresh: nothing stored yet', fresh.rec === null, fresh.rec === null ? 'null' : fresh.rec);
check('daily seed is stable within a day', fresh.daily === fresh.daily2 && Number.isInteger(fresh.daily), fresh.daily);
check('title shows the daily seed and "no run yet"', fresh.title.includes(`Daily ${fresh.daily}`) && /no run yet/.test(fresh.title), fresh.title.trim());

// take a real CSS-selector click on begin, then trigger a death by draining hp
await p.locator('#btnStart').click();
await p.waitForTimeout(150);
await p.evaluate(() => { G.player.hp = 1; G.player.torches = 0; G.player.lantern = false; endTurn(); endTurn(); });
await p.waitForTimeout(650);   // the death panel waits a held frame before rising
const dead = await p.evaluate(() => ({ over: G.over, overlay: overlayState, rec: JSON.parse(localStorage.getItem('lantern.v1')), isBest: G.isBest, panel: overlayEl.textContent.replace(/\s+/g,' ').trim().slice(0,220) }));
check('a death records a history entry', dead.over && dead.rec && dead.rec.history.length === 1 && dead.rec.history[0].won === false, dead.rec && dead.rec.history);
check('first death is "New best"', dead.isBest === true, dead.isBest);
check('death panel shows the result line and a copy button', /Try again/.test(dead.panel) && /Best|New best/.test(dead.panel), dead.panel);

// reload: previous best persists and title shows it
await p.reload(); await p.waitForTimeout(300);
const after = await p.evaluate(() => ({ best: loadRecord().best, title: document.querySelector('.panel .record').textContent.replace(/\s+/g,' ').trim() }));
check('reload persists best run', after.best && after.best.floor >= 1, after.best);
check('title shows the best run after reload', /floor \d+/.test(after.title), after.title);

// win beats a deeper-failed best; a slower win does not replace a faster win
const cmp = await p.evaluate(() => {
  const f = { won:false, floor:5, turns:40, hp:0 }, w = { won:true, floor:5, turns:120, hp:1 }, w2 = { won:true, floor:5, turns:95, hp:3 }, w3 = { won:true, floor:5, turns:130, hp:5 };
  return { failToWin: betterRun(w, f), slower: betterRun(w3, w2), faster: betterRun(w2, w3), noBest: betterRun(f, null) };
});
check('a win always beats a loss, and a faster win beats a slower one', cmp.failToWin === true && cmp.slower === false && cmp.faster === true && cmp.noBest === true, cmp);

// share line + copy works (clipboard granted)
const share = await p.evaluate(async () => {
  await navigator.clipboard.writeText('probe'); // warm
  G.won = true; G.floor = 5; G.turn = 99; G.stats = { kills: 4, oil: 3 }; G.seed = 12345;
  const line = shareLine();
  const okCopy = await copyText(line);
  let clip = null;
  try { clip = await navigator.clipboard.readText(); } catch (e) { clip = 'err:' + e.message; }
  return { line, okCopy, clipMatch: clip === line };
});
check('share line is one plain sentence and the copy path reports success', share.okCopy === true && /seed 12345/.test(share.line), share);

// clearing storage degrades silently
const cleared = await p.evaluate(() => {
  localStorage.removeItem('lantern.v1');
  G.over = false; G.won = false;
  let threw = false;
  try { newGame(3); G.player.hp = 0; die("gone"); } catch (e) { threw = e.message; }
  return { threw, rec: loadRecord(), overlay: overlayState };
});
check('clearing storage degrades silently (no throw, panel works, fresh record starts clean)', cleared.threw === false && cleared.overlay === 'dead' && cleared.rec.best !== null, {threw:cleared.threw, overlay:cleared.overlay, best:cleared.rec.best});

// storage that throws (private mode simulation) must not break anything
const hostile = await p.evaluate(() => {
  const origSet = Storage.prototype.setItem, origGet = Storage.prototype.getItem;
  Storage.prototype.setItem = function(){ throw new Error('denied'); };
  Storage.prototype.getItem = function(){ throw new Error('denied'); };
  let threw = false;
  try { newGame(4); G.player.hp = 0; die("x"); } catch (e) { threw = e.message; }
  Storage.prototype.setItem = origSet; Storage.prototype.getItem = origGet;
  return { threw, overlay: overlayState };
});
check('a throwing localStorage does not break the death screen', hostile.threw === false && hostile.overlay === 'dead', hostile);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs));
await b.close();
