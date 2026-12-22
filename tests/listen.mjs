import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(250);
await p.keyboard.press('Enter'); await p.waitForTimeout(60);
const a = await p.evaluate(()=>{ G.enemies=[]; playerWait(); return {msg:G.message, turn:G.turn, fuel:G.player.torches}; });
await p.keyboard.press('.'); await p.waitForTimeout(50);
const b2 = await p.evaluate(()=>{ return {msg:G.message, turn:G.turn}; });
// force exit adjacent and listen
const c = await p.evaluate(()=>{ const p=G.player; for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) { const nx=p.x+dx,ny=p.y+dy; if(isWall(nx,ny)) continue; G.exit.x=nx; G.exit.y=ny; break; } playerWait(); return {msg:G.message, exit:[G.exit.x,G.exit.y], p:[G.player.x,G.player.y]}; });
console.log(JSON.stringify({a,b2,c,errors:errs}));
await b.close();
