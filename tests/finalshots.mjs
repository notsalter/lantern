import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const out = path.join(ROOT, 'docs', 'assets');
 fs.mkdirSync(out, { recursive: true });
const errs=[];
async function newPage(w=900,h=1200){ const p = await b.newPage({ viewport:{width:w,height:h} }); p.on('pageerror', e=>errs.push(e.message)); await p.goto(GAME_URL); await p.waitForTimeout(350); return p; }

// title
let p = await newPage();
await p.evaluate(() => { localStorage.setItem('lantern.v1', JSON.stringify({best:{won:true,floor:5,turns:88,hp:4,seed:1}, history:[]})); overlayState='title'; showOverlay(); });
await p.waitForTimeout(250);
await p.screenshot({ path: out + '/title.png' }); await p.close();

// floor 1, fresh start
p = await newPage();
await p.locator('#btnStart').click(); await p.waitForTimeout(300);
await p.evaluate(() => { G.enemies = G.enemies.slice(0,2); });
await p.waitForTimeout(250);
await p.screenshot({ path: out + '/floor-1.png' });
// low oil
await p.evaluate(() => { G.player.torches = 7; G.player.lantern = true; G.turn = 33; G.player.x = G.player.x; renderAll(); });
await p.waitForTimeout(250);
await p.screenshot({ path: out + '/low-oil.png' });
// hooded
await p.evaluate(() => { G.player.torches = 30; G.player.lantern = true; toggleHood(); renderAll(); });
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/hooded.png' });
await p.close();

// floor 3 with all four creatures
p = await newPage();
await p.locator('#btnStart').click(); await p.waitForTimeout(200);
await p.evaluate(() => {
  newGame(11); overlayState=null; showOverlay();
  G.floor=3; buildFloor(3,false); G.card=null; G.fade=0;
  const pl=G.player; G.enemies=[]; G.items=[];
  const spots=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  const types=[K.WALKER,K.STALKER,K.PALE,K.MOTH,K.WALKER,K.STALKER,K.PALE,K.MOTH];
  let i=0;
  for (const [dx,dy] of spots) { const nx=pl.x+dx, ny=pl.y+dy; if(nx<0||ny<0||nx>=W||ny>=H||isWall(nx,ny)) continue; const t=types[i++]; G.enemies.push({type:t,x:nx,y:ny,hp:1,alive:true,frozen:t===K.PALE, ox:nx, oy:ny, ot:null, cd:0, sated:0}); }
  G.player.torches=40; renderAll();
});
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/floor-3-creatures.png' });
await p.close();

// sealed door
p = await newPage();
await p.locator('#btnStart').click(); await p.waitForTimeout(200);
await p.evaluate(() => {
  newGame(5); overlayState=null; showOverlay();
  G.floor=5; buildFloor(5,false); G.card=null; G.fade=0; G.items=[]; G.enemies=[];
  const ex=G.exit; let nb=null;
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const x=ex.x+dx, y=ex.y+dy; if(x>0&&y>0&&x<W-1&&y<H-1&&!isWall(x,y)){ nb=[dx,dy]; break; } }
  G.player.x=ex.x-nb[0]; G.player.y=ex.y-nb[1]; G.player.ox=G.player.x; G.player.oy=G.player.y; G.player.ot=null;
  G.player.torches=14; G.player.lantern=true; G.seen=new Uint8Array(W*H); renderAll();
});
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/sealed-door.png' });
// win screen
await p.evaluate(() => { G.turn=97; G.stats={kills:4,oil:4}; G.player.hp=3; G.player.torches=22; G.won=true; G.over=true; recordRun(); overlayState='win'; showOverlay(); });
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/win.png' });
// death screen with best beside
await p.evaluate(() => { newGame(9); overlayState=null; showOverlay(); G.turn=52; G.floor=3; G.stats={kills:2,oil:3}; G.player.hp=0; G.player.lantern=false; G.player.torches=0; G.killedBy='stalker'; die("The dark takes you."); });
await p.waitForTimeout(750);
await p.screenshot({ path: out + '/death.png' });
await p.close();

// mobile portrait
const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
p = await ctx.newPage(); p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL); await p.waitForTimeout(300);
await p.locator('#btnStart').tap(); await p.waitForTimeout(300);
await p.screenshot({ path: out + '/mobile.png' });
await ctx.close();
console.log('shots', fs.readdirSync(out).join(', '), 'errors', JSON.stringify(errs));
await b.close();
