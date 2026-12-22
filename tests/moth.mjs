import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(250);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// moth drinks oil, does not hurt hp
const drink = await p.evaluate(() => {
  newGame(3); overlayState=null; showOverlay(); G.items=[]; G.enemies=[];
  // find an open 3-wide run
  let spot=null;
  for (let y=1;y<H-1 && !spot;y++) for (let x=1;x<W-3 && !spot;x++) {
    if (G.map[y][x]!=='#' && G.map[y][x+1]!=='#' && G.map[y][x+2]!=='#') spot={x,y};
  }
  G.player.x=spot.x; G.player.y=spot.y; G.player.ox=spot.x; G.player.oy=spot.y; G.player.ot=null;
  G.player.torches=60; G.player.shaded=false; G.player.hp=8;
  const e={type:K.MOTH,x:spot.x+1,y:spot.y,hp:1,alive:true,ox:spot.x+1,oy:spot.y,ot:null};
  G.enemies=[e];
  playerWait();
  return {hp:G.player.hp, torches:G.player.torches, sated:e.sated, msg:G.message, eAlive:e.alive};
});
check('moth drinks oil on contact and never wounds', drink.hp===8 && drink.torches<60 && drink.sated>0, drink);

// hood hides the lantern from the moth: it wanders instead of approaching
const hide = await p.evaluate(() => {
  newGame(3); overlayState=null; showOverlay(); G.items=[]; G.enemies=[];
  let spot=null;
  for (let y=1;y<H-1 && !spot;y++) for (let x=1;x<W-3 && !spot;x++) {
    if (G.map[y][x]!=='#' && G.map[y][x+1]!=='#' && G.map[y][x+2]!=='#' && G.map[y][x+3]!=='#') spot={x,y};
  }
  G.player.x=spot.x; G.player.y=spot.y; G.player.ox=spot.x; G.player.oy=spot.y; G.player.ot=null;
  G.player.torches=60; G.player.shaded=true;
  const e={type:K.MOTH,x:spot.x+3,y:spot.y,hp:1,alive:true,ox:spot.x+3,oy:spot.y,ot:null};
  G.enemies=[e];
  const t0=G.player.torches;
  for (let i=0;i<6;i++) playerWait();
  return {torches:G.player.torches, t0, msg:G.message, ePos:[e.x,e.y]};
});
check('hooded lantern is not drunk from (6 turns)', hide.torches >= hide.t0-9 && hide.torches <= hide.t0, hide);

// unhooded, the moth reaches the lantern within a few turns
const reach = await p.evaluate(() => {
  newGame(3); overlayState=null; showOverlay(); G.items=[]; G.enemies=[];
  let spot=null;
  for (let y=1;y<H-1 && !spot;y++) for (let x=1;x<W-4 && !spot;x++) {
    if (G.map[y][x]!=='#' && G.map[y][x+1]!=='#' && G.map[y][x+2]!=='#' && G.map[y][x+3]!=='#' && G.map[y][x+4]!=='#') spot={x,y};
  }
  G.player.x=spot.x; G.player.y=spot.y; G.player.ox=spot.x; G.player.oy=spot.y; G.player.ot=null;
  G.player.torches=60; G.player.shaded=false;
  const e={type:K.MOTH,x:spot.x+4,y:spot.y,hp:1,alive:true,ox:spot.x+4,oy:spot.y,ot:null};
  G.enemies=[e];
  let turns=0;
  for (let i=0;i<8 && G.player.torches>=59;i++) { playerWait(); turns++; }
  return {turns, torches:G.player.torches, msg:G.message};
});
check('open lantern is found and drunk within 8 turns', reach.torches < 60, reach);

// spawns: floor 4 gets 1, floor 5 gets 2, floors 1-3 none
const spawn = await p.evaluate(() => {
  const out={};
  for (let seed=1; seed<=15; seed++) { newGame(seed); for (let f=1; f<=5; f++) { if(f>1) buildFloor(f,false); out[f]=out[f]||{n:0,m:0}; out[f].n++; out[f].m += G.enemies.filter(e=>e.type===K.MOTH).length; } }
  const r={}; for (const f in out) r[f]=+(out[f].m/out[f].n).toFixed(2);
  return r;
});
check('moths spawn only from floor 4 (f4=1, f5=2)', spawn['1']===0 && spawn['2']===0 && spawn['3']===0 && spawn['4']===1 && spawn['5']===2, spawn);

// killing a moth works like any other
const kill = await p.evaluate(() => {
  newGame(3); overlayState=null; showOverlay(); G.items=[]; G.enemies=[];
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(isWall(nx,ny)||(nx===G.exit.x&&ny===G.exit.y)) continue;
    const e={type:K.MOTH,x:nx,y:ny,hp:1,alive:true}; G.enemies=[e]; tryMovePlayer(dx,dy); return {dead:!e.alive, msg:G.message}; }
  return null;
});
check('a moth can be struck down in one step', kill && kill.dead, kill);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs));
await b.close();
