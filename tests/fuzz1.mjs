// Phase 9, second half: 2,000 random inputs with a state-validity check after every single input,
// reporting which input first breaks an invariant (independent of fuzz.mjs, which checks validity too).
import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(String(e.message||e)));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const r = await p.evaluate(() => {
  const keys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','.','h','r','m','Enter',' '];
  const bad = []; let exceptions = []; let inputs = 0, dead = 0, wins = 0, titles = 0;
  for (let i = 0; i < 2000; i++) {
    inputs++;
    try {
      if (overlayState) {
        const r = Math.random();
        if (r < 0.5) { const btns = document.querySelectorAll('#overlay button'); if (btns.length) btns[Math.floor(Math.random()*btns.length)].click(); else handleOverlayAction(); }
        else if (overlayState === 'title') { overlayState = null; showOverlay(); }
        else { newGame((Math.random()*0xffffffff)>>>0); overlayState = null; showOverlay(); }
      } else {
        const r = Math.random();
        if (r < 0.8) onKey({ key: keys[Math.floor(Math.random()*keys.length)], preventDefault(){} });
        else if (r < 0.85) toggleHood();
        else if (r < 0.9) playerWait();
        else if (r < 0.93) { G.player.hp = 0; endTurn(); }
        else if (r < 0.955) { descend(); if (!G.won && overlayState !== 'win') { overlayState = null; showOverlay(); } }
        else if (r < 0.96) { G.floor = 5; G.player.torches = 60; G.player.x = G.exit.x; G.player.y = G.exit.y; win(); }
        else { newGame((Math.random()*0xffffffff)>>>0); overlayState = null; showOverlay(); }
      }
    } catch (e) { exceptions.push(i + ': ' + (e && e.message)); if (exceptions.length > 5) break; }
    if (overlayState === 'dead') dead++; else if (overlayState === 'win') wins++; else if (overlayState === 'title') titles++;
    if (overlayState === null) {
      const pl = G.player;
      if (!(pl.hp >= 0 && pl.hp <= 8)) bad.push(i+':hp'+pl.hp);
      if (!(pl.torches >= 0 && pl.torches <= 60)) bad.push(i+':oil'+pl.torches);
      if (pl.x < 0 || pl.y < 0 || pl.x >= W || pl.y >= H || isWall(pl.x, pl.y)) bad.push(i+':pos');
      if (G.floor < 1 || G.floor > 5) bad.push(i+':floor'+G.floor);
      if (bad.length > 5) break;
    }
  }
  return { inputs, bad, exceptions, dead, wins, titles, floor: G.floor, turn: G.turn, hp: G.player.hp, oil: G.player.torches };
});
console.log(JSON.stringify(r));
console.log('PASS', (r.bad.length===0 && r.exceptions.length===0) ? 1 : 0, 'FAIL', (r.bad.length===0 && r.exceptions.length===0) ? 0 : 1, 'errors', JSON.stringify(errs.slice(0,3)));
await b.close();
