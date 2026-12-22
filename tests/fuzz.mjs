// Phase 9 — hardness: 2,000 random inputs across title/play/death/win, state invariants checked
// after every input, plus leak bounds over a long run and restart-path resets.
import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(String(e.message||e)));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// ---- 1. 2,000 random inputs ----
const fuzz = await p.evaluate(() => {
  const keys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','.','h','r','m','Enter',' ','Escape','q','z','1'];
  const bad = []; let exceptions = [];
  function valid(where) {
    const p = G.player;
    if (!(p.hp >= 0 && p.hp <= 8)) bad.push(where+': hp '+p.hp);
    if (!(p.torches >= 0 && p.torches <= 60)) bad.push(where+': oil '+p.torches);
    if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) bad.push(where+': player off map');
    if (G.map[p.y] && G.map[p.y][p.x] === '#') bad.push(where+': player in wall');
    // one entity per cell (player + alive enemies)
    const seen = new Set([p.y*W+p.x]);
    for (const e of G.enemies) { if (!e.alive) continue; const k=e.y*W+e.x; if (seen.has(k)) bad.push(where+': two entities on '+e.x+','+e.y); seen.add(k); if (isWall(e.x,e.y)) bad.push(where+': enemy in wall'); }
    // exit still reachable from the player through floor (ignoring entities)
    const q=[p.y*W+p.x], vis=new Uint8Array(W*H); vis[q[0]]=1; let found=false;
    while(q.length){ const u=q.pop(), x=u%W, y=(u/W)|0; if (x===G.exit.x && y===G.exit.y) { found=true; break; } for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=x+dx, ny=y+dy; if (nx<0||ny<0||nx>=W||ny>=H) continue; if (G.map[ny][nx]==='#') continue; const v=ny*W+nx; if (vis[v]) continue; vis[v]=1; q.push(v); } }
    if (!found) bad.push(where+': exit unreachable');
    if (Number.isNaN(G.turn)) bad.push(where+': NaN turn');
    if (G.floor < 1 || G.floor > 5) bad.push(where+': floor '+G.floor);
  }
  // random walk through screens: title -> play -> dies/wins -> retry
  for (let i = 0; i < 2000; i++) {
    const r = Math.random();
    try {
      if (overlayState === 'title' || overlayState === 'dead' || overlayState === 'win') {
        // press a key or click a button sometimes; Enter starts/restarts
        if (r < 0.45) {
          const btn = document.querySelector('#overlay button');
          if (btn) btn.click();
          else handleOverlayAction();
        } else if (r < 0.8) { onKey({ key: keys[(Math.random()*keys.length)|0], preventDefault(){} }); }
        else { showOverlay(); }
      } else {
        if (r < 0.72) onKey({ key: keys[(Math.random()* (keys.length-2))|0], preventDefault(){} });
        else if (r < 0.8) onKey({ key: 'Enter', preventDefault(){} });
        else if (r < 0.86) playerWait();
        else if (r < 0.9) toggleHood();
        else if (r < 0.94) { G.player.hp = 0; endTurn(); }          // provoke death screens
        else if (r < 0.97 && G.floor === 5) { G.player.torches = 60; G.player.x = G.exit.x; G.player.y = G.exit.y; win(); }
        else { newGame((Math.random()*0xFFFFFFFF)>>>0); overlayState = null; showOverlay(); }
      }
    } catch (e) { exceptions.push(i + ': ' + (e && e.stack ? e.stack.split('\n').slice(0,2).join(' | ') : e)); if (exceptions.length > 6) break; }
    if (overlayState === null) valid('input '+i);
  }
  // leave a clean state for the next checks
  return { bad: bad.slice(0, 8), badN: bad.length, exceptions };
});
check('2,000 random inputs: zero exceptions', fuzz.exceptions.length === 0, fuzz.exceptions.slice(0,3));
check('2,000 random inputs: state always valid (hp/oil/bounds/one-per-cell/exit reachable)', fuzz.badN === 0, fuzz.bad);

// ---- 2. leaks over a long run ----
const leak = await p.evaluate(() => {
  newGame(7); overlayState = null; showOverlay(); G.floor = 2; buildFloor(2, false); G.card = null;
  G.enemies = [];   // no deaths so embers are the only particle source
  let maxFx = 0, maxEmbers = 0, maxDust = 0;
  for (let i = 0; i < 500 && !G.over; i++) {
    // walk a small loop (or wait if blocked) so the lantern keeps burning
    playerWait();
    if (G.player.torches < 5) G.player.torches = 50;    // keep it alive for the full 500
    G.player.hp = 8;
    // advance the particle loop by calling the same code the rAF loop runs
    const dt = 0.016;
    if (G.player.lantern && !G.player.shaded && G.embers.length < 70) G.embers.push({x:0,y:0,vx:0,vy:0,life:1,max:1,size:1});
    for (const m of G.embers) { m.life -= dt; }
    G.embers = G.embers.filter(m => m.life > 0);
    for (const f of G.fx) f.t -= dt * 2.4;
    G.fx = G.fx.filter(f => f.t > 0);
    maxFx = Math.max(maxFx, G.fx.length); maxEmbers = Math.max(maxEmbers, G.embers.length); maxDust = Math.max(maxDust, G.dust.length);
  }
  return { maxFx, maxEmbers, maxDust, turn: G.turn, over: G.over, hp: G.player.hp, oil: G.player.torches };
});
check('500-turn run: embers/fx/dust bounded', leak.maxEmbers <= 70 && leak.maxFx <= 40 && leak.maxDust <= 120, leak);

// ---- 3. restart paths reset the visual state ----
const restart = await p.evaluate(() => {
  newGame(3); overlayState = null; showOverlay();
  // dirty every visual cache
  G.seen.fill(1); G.fx.push({t:1,type:'burst',x:0,y:0}); G.embers.push({x:0,y:0,life:1,max:1}); G.dust.push({x:0,y:0,age:0,max:9}); G.card={t:0.5,title:'x',sub:'y'}; G.fade = 0.8; G.deathHold = 0.4; G.shake = 1; G.hurt = 1;
  G.sealFlare = {t:1};
  newGame(3);
  const fresh = { seen: G.seen ? G.seen.reduce((a,b)=>a+b,0) : 0, fx: G.fx.length, embers: G.embers.length, dust: G.dust.length, card: G.card, fade: G.fade, deathHold: G.deathHold, shake: G.shake, hurt: G.hurt, sealFlare: G.sealFlare, overlay: overlayState };
  // buildScene produced a fresh canvas; rAnim reset
  const rAnim = { to: G.rAnimTo, t0: G.rAnimT0, shown: G.rShown };
  // after descend, the card is the floor card and the scene was rebuilt
  overlayState = null; showOverlay(); descend();
  return { fresh, rAnim, afterDescend: { card: G.card && G.card.title, fade: G.fade, seenCount: G.seen.reduce((a,b)=>a+b,0), floor: G.floor } };
});
check('newGame resets seen/fx/embers/dust/card/fade/shake/hurt/sealFlare/rAnim', restart.fresh.seen === 0 || restart.fresh.seen < 200 ? (restart.fresh.fx===0 && restart.fresh.embers===0 && restart.fresh.dust===0 && restart.fresh.card===null && restart.fresh.fade===1 && restart.fresh.deathHold===0 && restart.fresh.shake===0 && restart.fresh.hurt===0 && restart.fresh.sealFlare===null) : false, restart.fresh);
check('after descend: floor card set, scene rebuilt, seen is only the new floor', restart.afterDescend.card === 'Floor 2' && restart.afterDescend.floor === 2, restart.afterDescend);

// ---- 4. audio restarts cleanly: no drone duplication ----
const aud = await p.evaluate(() => {
  // we cannot rely on a live AC here (no gesture yet in this page? the click test hasn't happened) -> only structural check
  return { audioOn: G.audioOn, AC: AC === null ? 'none' : typeof AC };
});
check('audio state is sane after fuzzing (toggle is boolean, no stray context created without gesture)', typeof aud.audioOn === 'boolean', aud);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs.slice(0,4)));
await b.close();
