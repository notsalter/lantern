// Simulate three policies against the real turn model. Rendering is stubbed, not exploration.
// Reports bot results, not estimates of human win rates.
// Usage: node balance.mjs [seeds] [out.json]
import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';

const seeds = Number(process.argv[2] || 200);
const outFile = process.argv.find(a => a.endsWith('.json') && !a.startsWith('{')) || null;
const override = (process.argv.find(a => a.startsWith('{')) || null);
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const result = await p.evaluate(({seeds, override}) => {
  if (override) { const o = JSON.parse(override); for (const k of Object.keys(o)) { if (k==='FLOOR_REFILL') FLOOR_REFILL=o[k]; else if (k==='OIL_GAIN') OIL_GAIN=o[k]; else if (k==='OIL_START') OIL_START=o[k]; else if (k==='SEAL_COST') SEAL_COST=o[k]; else if (k==='BURN_OPEN') BURN_OPEN=o[k]; else if (k==='WALKER_CADENCE') WALKER_CADENCE=o[k]; else if (k==='OIL_PER_FLOOR_BASE') OIL_PER_FLOOR_BASE=o[k]; else if (k==='OIL_PER_FLOOR_DIV') OIL_PER_FLOOR_DIV=o[k]; } }
  renderAll = () => {}; buildScene = () => {}; flash = (t) => { G.message = t; }; sfx = () => {};
  const DIRS = [STEPS.w, STEPS.s, STEPS.a, STEPS.d], cell=(x,y)=>y*W+x;
  const adj = () => G.enemies.find(e => e.alive && isCardinalStep(e.x - G.player.x, e.y - G.player.y));
  const playMove = tryMovePlayer;
  tryMovePlayer = (dx, dy) => {
    if (!DIRS.some(([x, y]) => x === dx && y === dy)) throw new Error(`Bot issued an illegal move: ${dx},${dy}`);
    playMove(dx, dy);
  };
  const moveMobs = moveEnemies;
  moveEnemies = () => {
    moveMobs();
    if (enemyAt(G.player.x, G.player.y)) throw new Error(`Enemy overlap: seed ${G.seed}, floor ${G.floor}, turn ${G.turn}`);
  };
  function bfsStep(sx,sy,goals,avoid){ const N=W*H, prev=new Int32Array(N).fill(-2), q=new Int32Array(N); let qh=0,qt=0; const st=cell(sx,sy); prev[st]=-1; q[qt++]=st; let target=-1;
    while(qh<qt){ const u=q[qh++]; if(goals.has(u)&&u!==st){target=u;break;} const x=u%W,y=(u/W)|0; for(const [dx,dy] of DIRS){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||G.map[ny][nx]==='#') continue; const v=cell(nx,ny); if(prev[v]!==-2) continue; if(avoid&&enemyAt(nx,ny)) continue; prev[v]=u; q[qt++]=v; } }
    if(target<0) return null; let cur=target; while(prev[cur]!==-1&&prev[cur]!==st) cur=prev[cur]; if(cur===st) return null; return [cur%W,(cur/W)|0]; }
  function distField(sx,sy){ const N=W*H, dist=new Float32Array(N).fill(1e9); const st=cell(sx,sy); dist[st]=0; const q=new Int32Array(N); let qh=0,qt=0; q[qt++]=st;
    while(qh<qt){ const u=q[qh++], x=u%W, y=(u/W)|0; for(const [dx,dy] of DIRS){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||G.map[ny][nx]==='#') continue; const v=cell(nx,ny); if(dist[v]<1e8) continue; dist[v]=dist[u]+1; q[qt++]=v; } }
    return dist; }
  const nearEnemy = r => { const q=G.player; return G.enemies.some(e=>e.alive&&Math.max(Math.abs(e.x-q.x),Math.abs(e.y-q.y))<=r); };
  const done = (seed,name) => ({ seed, bot:name, won:!!G.won, floor:G.floor, turns:G.turn, hp:G.player.hp, oil:G.stats.oil, kills:G.stats.kills, death:G.over && !G.won ? G.deathText : null });

  function naive(seed){
    newGame(seed); overlayState=null; let g=0;
    while(!G.over&&g++<1200){ const pl=G.player; const a=adj(); if(a){ tryMovePlayer(a.x-pl.x,a.y-pl.y); continue; }
      // a player with no plan who cannot pay the seal just stands at the door
      if (G.floor===FLOORS && pl.torches<SEAL_COST && Math.abs(pl.x-G.exit.x)+Math.abs(pl.y-G.exit.y)<=1) { playerWait(); continue; }
      const ns=bfsStep(pl.x,pl.y,new Set([cell(G.exit.x,G.exit.y)]),false); if(!ns) break;
      const bx=pl.x,by=pl.y; tryMovePlayer(ns[0]-pl.x,ns[1]-pl.y);
      if(pl.x===bx&&pl.y===by){ for(const [dx,dy] of DIRS){ if(!isWall(pl.x+dx,pl.y+dy)&&!enemyAt(pl.x+dx,pl.y+dy)){ tryMovePlayer(dx,dy); break; } } if(pl.x===bx&&pl.y===by) break; } }
    return done(seed,'naive');
  }
  function explorer(seed){
    newGame(seed); overlayState=null; let g=0;
    while(!G.over&&g++<1500){ const pl=G.player; const a=adj(); if(a){ tryMovePlayer(a.x-pl.x,a.y-pl.y); continue; }
      let ns=null; const exitKnown=G.seen[cell(G.exit.x,G.exit.y)]; const oils=G.items.filter(i=>G.seen[cell(i.x,i.y)]).map(i=>cell(i.x,i.y));
      if(pl.torches<26&&oils.length) ns=bfsStep(pl.x,pl.y,new Set(oils),true);
      if(!ns&&exitKnown) ns=bfsStep(pl.x,pl.y,new Set([cell(G.exit.x,G.exit.y)]),true);
      if(!ns){ const gg=new Set(); for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){ const i=cell(x,y); if(G.map[y][x]==='#'||G.seen[i]) continue; if(G.seen[i-1]||G.seen[i+1]||G.seen[i-W]||G.seen[i+W]) gg.add(i);} if(!gg.size) for(let y=0;y<H;y++)for(let x=0;x<W;x++) if(G.map[y][x]!=='#'&&!G.seen[cell(x,y)]) gg.add(cell(x,y)); ns=bfsStep(pl.x,pl.y,gg,true)||bfsStep(pl.x,pl.y,gg,false); }
      if(!ns) ns=bfsStep(pl.x,pl.y,new Set([cell(G.exit.x,G.exit.y)]),false); if(!ns) break;
      const bx=pl.x,by=pl.y; tryMovePlayer(ns[0]-pl.x,ns[1]-pl.y); if(pl.x===bx&&pl.y===by) break; }
    return done(seed,'explorer');
  }
  // planner: knows the map, hoods when nobody is near, goes for flasks when oil is tight
  // (or when the seal is out of reach), and will not step onto the last hatch it cannot pay for.
  function planner(seed){
    newGame(seed); overlayState=null; let g=0;
    while(!G.over&&g++<3000){ const pl=G.player; const a=adj(); if(a){ tryMovePlayer(a.x-pl.x,a.y-pl.y); continue; }
      // Keep the hood policy fixed so rule changes can be compared on the same seeds.
      const wantHood = !nearEnemy(6) && (pl.torches <= 28 || G.floor >= 4);
      if (pl.lantern && !pl.shaded && wantHood) { toggleHood(); continue; }
      if (pl.lantern && pl.shaded && (nearEnemy(4) || !wantHood)) { toggleHood(); continue; }
      const de=distField(pl.x,pl.y);
      const shortAtSeal = G.floor===FLOORS && pl.torches < SEAL_COST+2;
      let best=null, bestC=1e9;
      if (shortAtSeal || pl.torches < 30) for (const it of G.items) { const c=de[cell(it.x,it.y)]; if (c<bestC) { bestC=c; best={x:it.x,y:it.y}; } }
      const canExit = !(G.floor===FLOORS && pl.torches < SEAL_COST+1);
      if (canExit) { const c=de[cell(G.exit.x,G.exit.y)]; if (c < bestC + (shortAtSeal?0:6)) { best={x:G.exit.x,y:G.exit.y}; bestC=c; } }
      if (!best) for (const it of G.items) { const c=de[cell(it.x,it.y)]; if (c<bestC) { bestC=c; best={x:it.x,y:it.y}; } }
      if (!best) { playerWait(); continue; }
      const step = bfsStep(pl.x,pl.y,new Set([cell(best.x,best.y)]),true) || bfsStep(pl.x,pl.y,new Set([cell(best.x,best.y)]),false);
      if (!step) { playerWait(); continue; }
      const bx=pl.x,by=pl.y; tryMovePlayer(step[0]-pl.x, step[1]-pl.y);
      if (pl.x===bx&&pl.y===by) { let moved=false; for(const [dx,dy] of DIRS){ if(!isWall(pl.x+dx,pl.y+dy)&&!enemyAt(pl.x+dx,pl.y+dy)&&!(pl.x+dx===G.exit.x&&pl.y+dy===G.exit.y&&G.floor===FLOORS&&pl.torches<SEAL_COST)){ tryMovePlayer(dx,dy); moved=true; break; } } if(!moved) playerWait(); } }
    return done(seed,'planner');
  }
  const out = { cfg: { OIL_START, FLOOR_REFILL, OIL_GAIN, SEAL_COST, BURN_OPEN, WALKER_CADENCE, OIL_PER_FLOOR_BASE, OIL_PER_FLOOR_DIV }, naive: [], explorer: [], planner: [] };
  for (const s of Array.from({length: seeds}, (_, i) => i + 1)) { out.naive.push(naive(s)); out.explorer.push(explorer(s)); out.planner.push(planner(s)); }
  return out;
}, {seeds, override});
function summarize(rows) {
  const n = rows.length, wins = rows.filter(r => r.won);
  const byFloor = {}; const deaths = {};
  const incomplete = rows.filter(r => !r.won && !r.death).length;
  for (const r of rows) if (r.death) { byFloor[r.floor] = (byFloor[r.floor]||0)+1; deaths[r.death] = (deaths[r.death]||0)+1; }
  const ts = wins.map(r => r.turns).sort((a,b)=>a-b);
  return { n, wins: wins.length, incomplete, winRate:+(wins.length/n*100).toFixed(1), medianWinTurns: ts.length?ts[Math.floor(ts.length/2)]:null,
    avgOilWins: wins.length?+(wins.reduce((a,r)=>a+r.oil,0)/wins.length).toFixed(2):null,
    floor1DeathShare: byFloor[1]? +(byFloor[1]/(n-wins.length-incomplete)*100).toFixed(1):0, deathsByFloor: byFloor, deathText: deaths };
}
const summary = { seeds, cfg: result.cfg, bots: {} };
for (const name of ['naive','explorer','planner']) summary.bots[name] = summarize(result[name]);
console.log(JSON.stringify(summary, null, 1));
if (outFile) fs.writeFileSync(outFile, JSON.stringify({ summary, raw: result }, null, 1));
console.log('errors', JSON.stringify(errs));
await b.close();
if (errs.length) process.exitCode = 1;
