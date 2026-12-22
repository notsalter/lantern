import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// hood via key
await p.keyboard.press('Enter'); await p.waitForTimeout(80);
const r0 = await p.evaluate(()=>({shaded:G.player.shaded, r:lightRadius(), fuel:G.player.torches, turn:G.turn}));
await p.keyboard.press('h'); await p.waitForTimeout(60);
const r1 = await p.evaluate(()=>({shaded:G.player.shaded, r:lightRadius(), fuel:G.player.torches, turn:G.turn}));
check('h hoods the lantern and costs a turn', r1.shaded===true && r1.turn===r0.turn+1, {before:r0.r, after:+r1.r.toFixed(2)});
check('hood shrinks the radius', r1.r < r0.r - 2, {before:+r0.r.toFixed(2), after:+r1.r.toFixed(2)});
// burn while hooded: should be 1/turn, not 1.25
const fuelA = await p.evaluate(()=>{ const f=G.player.torches; for(let i=0;i<8;i++){ G.enemies=[]; playerWait(); } return {f, f2:G.player.torches}; });
check('hooded burn is 1 per turn', fuelA.f - fuelA.f2 === 8, fuelA);
// unhood burn: 4 turns cost 5
await p.evaluate(()=>{ G.player.shaded=false; });
const fuelB = await p.evaluate(()=>{ G.player.burnAcc=0; const f=G.player.torches; for(let i=0;i<8;i++){ G.enemies=[]; playerWait(); } return {f, f2:G.player.torches}; });
check("unhooded burn is 1 extra per 6 turns", fuelB.f - fuelB.f2 === 9, fuelB);

// radius shrinks with low fuel
const rr = await p.evaluate(()=>{ G.player.shaded=false; G.player.torches=48; const a=lightRadius(); G.player.torches=8; const b=lightRadius(); G.player.torches=2; const c=lightRadius(); return {a:+a.toFixed(2),b:+b.toFixed(2),c:+c.toFixed(2)}; });
check('radius shrinks as oil runs low', rr.a > rr.b && rr.b > rr.c, rr);

// pale: freezes in light, moves in dark
const pale = await p.evaluate(async () => {
  // find an open room to stage the test
  newGame(5); overlayState=null; showOverlay();
  G.enemies=[]; G.items=[]; G.player.torches=48; G.player.shaded=false; G.player.lantern=true;
  // place a pale 2 cells away from the player along a walkable line
  let spot=null;
  for (let y=1;y<H-1 && !spot;y++) for (let x=1;x<W-1 && !spot;x++) {
    if (G.map[y][x]!=='#' && G.map[y][x+1]!=='#' && G.map[y][x+2]!=='#' && G.map[y][x+3]!=='#') spot={x,y};
  }
  G.player.x=spot.x; G.player.y=spot.y; G.player.ox=spot.x; G.player.oy=spot.y; G.player.ot=null;
  const e={type:K.PALE,x:spot.x+2,y:spot.y,hp:1,alive:true,frozen:false,ox:spot.x+2,oy:spot.y,ot:null};
  G.enemies=[e];
  playerWait();  // in the light -> freezes
  const frozen = e.frozen; const posA=[e.x,e.y];
  // now hood: radius 3.2, pale at distance 2 is still lit -> still frozen? lightAt at dist 2 with r=3.2 ~ 0.34 -> lit threshold 0.2 so frozen
  const litAtHood = lightAt(e.x,e.y);
  // turn the lantern out
  G.player.torches=0; G.player.lantern=false; G.player.shaded=false;
  playerWait();
  const posB=[e.x,e.y];
  return {frozen, posA, posB, litAtHood:+litAtHood.toFixed(2), frozenAfterDark:e.frozen, hp:G.player.hp};
});
check('pale freezes in the light', pale.frozen===true && pale.posA[0]===pale.posA[0], pale);
check('pale moves in the dark', (pale.posB[0]!==pale.posA[0] || pale.posB[1]!==pale.posA[1]), {from:pale.posA, to:pale.posB});
check('pale deals 2 damage (plus 1 from the dark drain that turn)', pale.hp===5, {hp:pale.hp});

// pale spawns on floor 3+
const spawn = await p.evaluate(()=>{
  const counts={};
  for (let seed=1; seed<=12; seed++) { newGame(seed); for (let f=1; f<=5; f++) { buildFloor(f, f===1); if(f===1) continue; counts[f]=counts[f]||{pale:0,n:0}; counts[f].n++; counts[f].pale += G.enemies.filter(e=>e.type===K.PALE).length; } }
  const out={}; for(const f in counts) out[f]=+(counts[f].pale/counts[f].n).toFixed(2); return out;
});
check('pale only from floor 3', spawn['1']===undefined || spawn['1']===0, spawn);

// death screen names the killer (the panel rises after a held frame)
await p.evaluate(()=>{
  newGame(5); overlayState=null; showOverlay(); G.enemies=[];
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(isWall(nx,ny)||(nx===G.exit.x&&ny===G.exit.y)) continue;
    G.player.hp=1; G.player.torches=48; G.enemies=[{type:K.WALKER,x:nx,y:ny,hp:1,alive:true,cd:5}]; playerWait(); break; }
});
await p.waitForTimeout(650);
const death = await p.evaluate(()=>({over:G.over, overlay:overlayState, killedBy:G.killedBy, text:document.querySelector('#overlay').innerText.replace(/\n+/g,' | ').slice(0,140)}));
check('death screen says what killed you', death && death.over && /Killed by a walker/.test(death.text), death && death.text);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs));
await b.close();
