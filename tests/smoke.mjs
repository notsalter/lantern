import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch();
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
await p.goto(GAME_URL);
await p.waitForTimeout(300);
await p.keyboard.press('Enter'); await p.waitForTimeout(80);
for (const k of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','d','s','a','w','.']) { await p.keyboard.press(k); await p.waitForTimeout(30); }
console.log(JSON.stringify(await p.evaluate(()=>({turn:G.turn, hp:G.player.hp, fuel:G.player.torches, overlay:overlayState}))), 'errors', JSON.stringify(errs));
await b.close();
