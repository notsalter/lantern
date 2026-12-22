import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(250);
await p.keyboard.press('Enter'); await p.waitForTimeout(80);
// find a walkable direction from current pos and test both arrow + wasd + dot + h + r
const dir = await p.evaluate(()=>{ for (const [name,dx,dy] of [['Right',1,0],['Left',-1,0],['Down',0,1],['Up',0,-1]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(!isWall(nx,ny)&&!enemyAt(nx,ny)&&!(nx===G.exit.x&&ny===G.exit.y)) return name; } return null; });
const before = await p.evaluate(()=>[G.player.x,G.player.y]);
await p.keyboard.press('Arrow'+dir); await p.waitForTimeout(50);
const afterArrow = await p.evaluate(()=>[G.player.x,G.player.y]);
// find next walkable direction and use wasd
const dir2 = await p.evaluate(()=>{ const map={Right:'d',Left:'a',Down:'s',Up:'w'}; for (const [name,dx,dy] of [['Right',1,0],['Left',-1,0],['Down',0,1],['Up',0,-1]]) { const nx=G.player.x+dx, ny=G.player.y+dy; if(!isWall(nx,ny)&&!enemyAt(nx,ny)&&!(nx===G.exit.x&&ny===G.exit.y)) return {key:map[name], nx, ny}; } return null; });
await p.keyboard.press(dir2.key); await p.waitForTimeout(50);
const afterWasd = await p.evaluate(()=>[G.player.x,G.player.y]);
const t0 = await p.evaluate(()=>G.turn);
await p.keyboard.press('.'); await p.waitForTimeout(40);
const t1 = await p.evaluate(()=>G.turn);
await p.keyboard.press('h'); await p.waitForTimeout(40);
const shaded = await p.evaluate(()=>G.player.shaded);
// r restarts to title
await p.keyboard.press('r'); await p.waitForTimeout(80);
const reset = await p.evaluate(()=>({overlay:overlayState, turn:G.turn, floor:G.floor}));
// Enter at title should not double-fire from the r keydown
await p.keyboard.press('Enter'); await p.waitForTimeout(60);
const started = await p.evaluate(()=>({overlay:overlayState, turn:G.turn}));
console.log(JSON.stringify({dir, before, afterArrow, dir2, afterWasd, waitTurn:t1-t0, shaded, reset, started, errors:errs}));
await b.close();
