import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
// sample immediately after keydown at 0/20/50/90 ms, no awaits before the first sample
const out = await p.evaluate(async () => {
  newGame(7); overlayState=null; showOverlay(); renderAll();
  // find a free step
  let k=null, target=null;
  for (const [key,[dx,dy]] of Object.entries({ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]})) {
    const nx=G.player.x+dx, ny=G.player.y+dy;
    if (!isWall(nx,ny) && !enemyAt(nx,ny) && !(nx===G.exit.x&&ny===G.exit.y)) { k=key; target=[nx,ny]; break; }
  }
  window.dispatchEvent(new KeyboardEvent('keydown', {key:k}));
  const t0=performance.now();
  const res=[];
  const snap=(label)=>{ const v=visPos(G.player, performance.now(), MOVE_MS); res.push({label, dt:+(performance.now()-t0).toFixed(1), vx:+v[0].toFixed(2), vy:+v[1].toFixed(2)}); };
  snap('immediate');
  await new Promise(r=>setTimeout(r,25)); snap('25ms');
  await new Promise(r=>setTimeout(r,25)); snap('50ms');
  await new Promise(r=>setTimeout(r,40)); snap('90ms');
  await new Promise(r=>setTimeout(r,80)); snap('170ms');
  return {k, target, res, ot:G.player.ot!=null, ox:G.player.ox, oy:G.player.oy};
});
console.log(JSON.stringify(out));
console.log('errors', JSON.stringify(errs));
await b.close();
