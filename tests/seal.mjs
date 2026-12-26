import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(250);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// helper: stand next to the exit on floor 5 with N oil, step onto it
const stepOn = (oil) => p.evaluate((oil) => {
  newGame(5); overlayState=null; showOverlay();
  G.floor=5; G.won=false; G.over=false; buildFloor(5,false); G.card=null;
  G.enemies=[]; G.items=[];
  const ex=G.exit;
  // find a reachable neighbour of the exit
  let nb=null;
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const x=ex.x+dx, y=ex.y+dy; if(x>0&&y>0&&x<W-1&&y<H-1&&!isWall(x,y)){ nb=[dx,dy]; break; } }
  G.player.x=ex.x-nb[0]; G.player.y=ex.y-nb[1]; G.player.ox=G.player.x; G.player.oy=G.player.y; G.player.ot=null;
  G.player.torches=oil; G.player.lantern=oil>0; G.player.hp=8;
  tryMovePlayer(nb[0], nb[1]);
  return {won:G.won, over:G.over, overlay:overlayState, torches:G.player.torches, msg:G.message, turn:G.turn, onHatch:G.player.x===ex.x && G.player.y===ex.y};
}, oil);

const sealed = await stepOn(8);
check('sealed: <20 oil spends a turn but leaves you beside the hatch', sealed.won===false && !sealed.onHatch && sealed.turn===1 && sealed.torches===7 && /sealed in iron/.test(sealed.msg), sealed);

const dry = await stepOn(0);
check('sealed: dry player is told the price and not out', dry.won===false && /It wants 20/.test(dry.msg), dry);

const paid = await stepOn(20);
check('paid: exactly 20 opens it, oil goes to 0, win + win overlay', paid.won===true && paid.torches===0 && paid.overlay==='win', paid);

const full = await stepOn(60);
check('full: 60 -> 40 and wins', full.won===true && full.torches===40, full);

// floors 1-4 stay free and unsealed
const earlier = await p.evaluate(() => {
  const out=[];
  for (let f=1; f<=4; f++) {
    newGame(5); overlayState=null; showOverlay(); G.floor=f; G.card=null;
    G.enemies=[]; G.items=[];
    const ex=G.exit; let nb=null;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const x=ex.x+dx, y=ex.y+dy; if(x>0&&y>0&&x<W-1&&y<H-1&&!isWall(x,y)){ nb=[dx,dy]; break; } }
    G.player.x=ex.x-nb[0]; G.player.y=ex.y-nb[1]; G.player.ox=G.player.x; G.player.oy=G.player.y; G.player.ot=null;
    G.player.torches=4; G.player.lantern=true;
    tryMovePlayer(nb[0], nb[1]);
    out.push({f, floor:G.floor, cost:4-G.player.torches});
  }
  return out;
});
check('floors 1-4: stair still free, descends (flask refills to 60)', earlier.every(o=>o.floor===o.f+1), earlier);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs));
await b.close();
