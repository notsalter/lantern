// Is the hood a good decision at all? Compare hood rules x burn rates for the planner,
// and check the naive/explorer bots at each burn so we see the whole field.
import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const seeds = Number(process.argv[2] || 120);
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
await p.goto(GAME_URL);
await p.waitForTimeout(300);
for (const burn of [6, 4, 3]) {
  const r = await p.evaluate(({seeds, burn}) => {
    BURN_OPEN = burn;
    renderAll = () => { try { computeLightField(G.player.x+0.5, G.player.y+0.5); } catch(e){} };
    draw = () => {}; renderHUD = () => {}; renderMsg = () => {}; flash = (t) => { G.message = t; }; sfx = () => {};
    const DIRS=[[0,-1],[0,1],[-1,0],[1,0]], cell=(x,y)=>y*W+x;
    const adj = () => G.enemies.find(e=>e.alive&&cheb([e.x,e.y],[G.player.x,G.player.y])<=1)||null;
    function bfsStep(sx,sy,goals,avoid){ const N=W*H, prev=new Int32Array(N).fill(-2), q=new Int32Array(N); let qh=0,qt=0; const st=cell(sx,sy); prev[st]=-1; q[qt++]=st; let target=-1;
      while(qh<qt){ const u=q[qh++]; if(goals.has(u)&&u!==st){target=u;break;} const x=u%W,y=(u/W)|0; for(const [dx,dy] of DIRS){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||G.map[ny][nx]==='#') continue; const v=cell(nx,ny); if(prev[v]!==-2) continue; if(avoid&&enemyAt(nx,ny)) continue; prev[v]=u; q[qt++]=v; } }
      if(target<0) return null; let cur=target; while(prev[cur]!==-1&&prev[cur]!==st) cur=prev[cur]; if(cur===st) return null; return [cur%W,(cur/W)|0]; }
    function distField(sx,sy){ const N=W*H, dist=new Float32Array(N).fill(1e9); const st=cell(sx,sy); dist[st]=0; const q=new Int32Array(N); let qh=0,qt=0; q[qt++]=st;
      while(qh<qt){ const u=q[qh++], x=u%W, y=(u/W)|0; for(const [dx,dy] of DIRS){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||G.map[ny][nx]==='#') continue; const v=cell(nx,ny); if(dist[v]<1e8) continue; dist[v]=dist[u]+1; q[qt++]=v; } }
      return dist; }
    const nearEnemy = r => { const q=G.player; return G.enemies.some(e=>e.alive&&Math.max(Math.abs(e.x-q.x),Math.abs(e.y-q.y))<=r); };
    function planner(seed, rule){
      newGame(seed); overlayState=null; let g=0;
      while(!G.over&&g++<3000){ const pl=G.player; const a=adj(); if(a){ tryMovePlayer(a.x-pl.x,a.y-pl.y); continue; }
        // hood rules
        if (rule !== 'none') {
          let wantHood = false;
          if (rule === 'default') wantHood = !nearEnemy(5) && (pl.torches<=50 || G.floor>=2);
          else if (rule === 'smart') wantHood = pl.torches <= 28 && !nearEnemy(6);
          else if (rule === 'travel') wantHood = !nearEnemy(6) && (pl.torches <= 28 || G.floor >= 4);
          if (pl.lantern && !pl.shaded && wantHood) { toggleHood(); continue; }
          const release = rule === 'smart' ? nearEnemy(4) : nearEnemy(3);
          if (pl.lantern && pl.shaded && (release || !wantHood && rule === 'travel')) { toggleHood(); continue; }
        }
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
      return {won:!!G.won, turn:G.turn, floor:G.floor, oil:G.stats.oil, death:G.won?'':(G.deathText||'stuck')};
    }
    const out = {};
    for (const rule of ['none','default','smart','travel']) {
      const rows=[]; for(let s=1;s<=seeds;s++) rows.push(planner(s,rule));
      const w=rows.filter(r=>r.won), bf={}; for(const r of rows) if(!r.won) bf[r.floor]=(bf[r.floor]||0)+1;
      const ts=w.map(r=>r.turn).sort((a,b)=>a-b);
      out[rule] = { wins:w.length, rate:+(w.length/seeds*100).toFixed(1), med:ts.length?ts[Math.floor(ts.length/2)]:null, byF:bf };
    }
    return out;
  }, {seeds, burn});
  console.log('burn', burn, JSON.stringify(r));
}
await b.close();
