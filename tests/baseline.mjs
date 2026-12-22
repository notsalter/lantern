import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(300);

// frame time: recompute light + draw every frame for 1s
const perf = await p.evaluate(async () => {
  newGame(7); overlayState=null; showOverlay();
  const t0 = performance.now();
  const N = 200; for (let i=0;i<N;i++) computeLightField(8.5, 10.5);
  const lightMs = (performance.now()-t0)/N;
  // rAF pacing
  const times=[]; let n=0;
  await new Promise(res => { function f(t){ times.push(t); if(++n<90) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  const d=[]; for(let i=1;i<times.length;i++) d.push(times[i]-times[i-1]);
  d.sort((a,b)=>a-b);
  return { lightMs:+lightMs.toFixed(2), rafMedian:+d[Math.floor(d.length/2)].toFixed(1), rafMax:+d[d.length-1].toFixed(1) };
});
console.log('perf', JSON.stringify(perf), 'errors', JSON.stringify(errs));
await b.close();
