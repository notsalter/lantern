import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
await p.goto(GAME_URL);
await p.waitForTimeout(300);
// Full keyboard-only run on seed 10 (known winnable), using arrow keys, entering the title with Enter.
await p.evaluate(()=>{ newGame(10); overlayState='title'; showOverlay(); renderAll(); });
await p.keyboard.press('Enter'); await p.waitForTimeout(100);
let moves=0, result=null;
for (let i=0;i<500;i++) {
  const st = await p.evaluate(() => {
    if (G.over) return {over:true};
    const sx=G.player.x, sy=G.player.y;
    // step: BFS avoiding walls, then choose first move; attack adjacent enemy
    const adj=G.enemies.find(e=>e.alive&&Math.abs(e.x-sx)+Math.abs(e.y-sy)===1);
    if (adj) return {dx:adj.x-sx, dy:adj.y-sy, floor:G.floor, fuel:G.player.torches};
    // BFS to exit
    const q=[[sx,sy]], prev=new Map(); prev.set(sx+','+sy,null); let found=false;
    while(q.length){ const [x,y]=q.shift(); if(x===G.exit.x&&y===G.exit.y){found=true;break;}
      for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){ const nx=x+dx,ny=y+dy,k=nx+','+ny; if(nx<0||ny<0||nx>=W||ny>=H||prev.has(k)||G.map[ny][nx]==='#') continue; prev.set(k,[x,y]); q.push([nx,ny]); } }
    if(!found) return {stuck:true};
    let cur=G.exit.x+','+G.exit.y; let path=[];
    while(prev.get(cur)){ path.push(cur.split(',').map(Number)); cur=prev.get(cur)[0]+','+prev.get(cur)[1]; }
    const [nx,ny]=path[path.length-1];
    return {dx:nx-sx, dy:ny-sy, floor:G.floor, fuel:G.player.torches};
  });
  if (st.over) break;
  if (st.stuck) { console.log('stuck at', await p.evaluate(()=>[G.player.x,G.player.y])); break; }
  const key = st.dx===1?'ArrowRight':st.dx===-1?'ArrowLeft':st.dy===1?'ArrowDown':'ArrowUp';
  await p.keyboard.press(key); moves++;
  await p.waitForTimeout(14);
}
result = await p.evaluate(()=>({won:G.won, over:G.over, floor:G.floor, turn:G.turn, hp:G.player.hp, overlay:overlayState, msg:G.message}));
console.log('moves', moves, JSON.stringify(result), 'errors', JSON.stringify(errs));
await b.close();
