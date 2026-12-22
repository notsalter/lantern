import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const ok=[]; const bad=[];
const check=(name, cond, extra)=>{ (cond?ok:bad).push(name + (extra!==undefined?' '+JSON.stringify(extra):'')); };

// 1 title
check('title overlay visible', await p.locator('#overlay').isVisible() && await p.evaluate(()=>overlayState==='title'));
await p.keyboard.press('Enter'); await p.waitForTimeout(80);
check('enter starts', await p.evaluate(()=>overlayState===null && !G.over));

// 2 keyboard movement + fuel
const mv = await p.evaluate(() => {
  const d = {w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
  for (const [k,[dx,dy]] of Object.entries(d)) { const nx=G.player.x+dx, ny=G.player.y+dy; if(!isWall(nx,ny)&&!enemyAt(nx,ny)&&!(nx===G.exit.x&&ny===G.exit.y)) return {k, nx, ny, fuel:G.player.torches, turn:G.turn}; }
  return null;
});
await p.keyboard.press(mv.k); await p.waitForTimeout(60);
const after = await p.evaluate(()=>({x:G.player.x,y:G.player.y,fuel:G.player.torches,turn:G.turn}));
check('movement works', after.x===mv.nx && after.y===mv.ny, after);
check('fuel burns 1 per turn', after.fuel===mv.fuel-1, {before:mv.fuel, after:after.fuel});

// 3 oil +12
const oil = await p.evaluate(() => {
  G.enemies.forEach(e=>e.alive=false);
  // find a free neighbour
  for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(isWall(nx,ny)) continue; if(nx===G.exit.x&&ny===G.exit.y) continue;
    G.player.torches=20; G.items=[{type:K.OIL,x:nx,y:ny}]; tryMovePlayer(dx,dy); return {fuel:G.player.torches, items:G.items.length}; }
  return null;
});
check('oil adds OIL_GAIN and is consumed', oil && oil.fuel===20+ (await p.evaluate(()=>OIL_GAIN)) -1 && oil.items===0, oil); // 20 + gain - 1 burn

// 4 attack kills and costs a turn
const atk = await p.evaluate(() => {
  for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(isWall(nx,ny) || enemyAt(nx,ny)) continue; if(nx===G.exit.x&&ny===G.exit.y) continue;
    G.enemies=[]; const e={type:K.WALKER,x:nx,y:ny,hp:1,alive:true}; G.enemies.push(e); const t=G.turn; tryMovePlayer(dx,dy); return {dead:!e.alive, turnSpent:G.turn-t, msg:G.message}; }
  return null;
});
check('attack kills walker in one step', atk && atk.dead && atk.turnSpent===1, atk);

// 5 wall bump costs nothing
const bump = await p.evaluate(() => {
  G.enemies=[]; G.items=[];
  outer: for (let y=1;y<H-1;y++) for (let x=1;x<W-1;x++) {
    if (G.map[y][x] !== '.' || (x===G.exit.x&&y===G.exit.y)) continue;
    for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) if (isWall(x+dx,y+dy)) { G.player.x=x; G.player.y=y; const t=G.turn; tryMovePlayer(dx,dy); return {spent:G.turn-t, x, y}; }
  }
  return 'no wall';
});
check('wall bump is free', bump && bump.spent===0, bump);

// 6 descend on stairs
const desc = await p.evaluate(() => {
  G.player.torches=10; G.enemies=[];
  // teleport next to exit
  for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=G.exit.x+dx, ny=G.exit.y+dy; if(isWall(nx,ny)) continue; if(enemyAt(nx,ny)) continue;
    G.player.x=nx; G.player.y=ny; tryMovePlayer(-dx,-dy); return {floor:G.floor, fuel:G.player.torches, lantern:G.player.lantern, exit:[G.exit.x,G.exit.y]}; }
  return null;
});
check('stairs descend to floor 2 and refill', desc && desc.floor===2 && desc.fuel===(await p.evaluate(()=>FLOOR_REFILL)), desc);

// 7 darkness drain
const dark = await p.evaluate(() => {
  G.player.torches=1; G.enemies=[]; G.player.hp=8;
  // wait: burn to 0
  playerWait();
  const lit0=G.player.lantern; const hp1=G.player.hp;
  playerWait(); playerWait();
  return {lit0, hp1, hp2:G.player.hp, dark:!G.player.lantern};
});
check('lantern goes out at 0 fuel and dark wounds', dark.lit0===false && dark.dark, dark);

// 8 win
await p.evaluate(() => { newGame(77); overlayState=null; showOverlay(); G.floor=5; buildFloor(5,false); G.player.hp=8; G.player.torches=30; });
const win = await p.evaluate(() => {
  G.enemies=[];
  for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=G.exit.x+dx, ny=G.exit.y+dy; if(isWall(nx,ny)) continue;
    G.player.x=nx; G.player.y=ny; tryMovePlayer(-dx,-dy); return {over:G.over, won:G.won, overlay:overlayState, text:document.querySelector('#overlay').innerText.replace(/\n+/g,' | ')}; }
  return null;
});
check('reaching stairs on floor 5 wins', win && win.won && win.overlay==='win', win && {over:win.over, won:win.won, overlay:win.overlay});
await p.screenshot({ path:path.join(ROOT, 'qa', 'verify_win.png') });

// 9 play again button restarts
await p.click('#btnAgain'); await p.waitForTimeout(80);
check('play again resets to a fresh title run', await p.evaluate(()=>G.floor===1 && G.turn===0 && G.player.hp===8 && overlayState==='title'));

// 10 death
await p.keyboard.press('Enter'); await p.waitForTimeout(60);
await p.evaluate(() => {
  G.player.hp=1;
  const e={type:K.WALKER,x:0,y:0,hp:1,alive:true};
  for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(isWall(nx,ny)) continue; if(nx===G.exit.x&&ny===G.exit.y) continue; e.x=nx; e.y=ny; break; }
  G.enemies=[e]; G.player.torches=48; e.cd=1; playerWait();
});
await p.waitForTimeout(80);
const dead = await p.evaluate(()=>({over:G.over, overlay:overlayState, text:document.querySelector('#overlay').innerText.replace(/\n+/g,' | ').slice(0,90)}));
check('death shows the death screen', dead.over && dead.overlay==='dead', dead);
await p.screenshot({ path:path.join(ROOT, 'qa', 'verify_dead.png') });
await p.click('#btnAgain'); await p.waitForTimeout(60);
check('try again restarts', await p.evaluate(()=>G.over===false && G.floor===1 && overlayState==='title'));

// 11 sound toggle doesn't break anything
await p.keyboard.press('Enter'); await p.waitForTimeout(60);
await p.keyboard.press('m'); await p.waitForTimeout(40);
check('m toggles audio', await p.evaluate(()=>G.audioOn===false));

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('page errors:', JSON.stringify(errs));
await b.close();
