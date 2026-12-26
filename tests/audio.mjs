import { launch, open, GAME_URL, ROOT, fs, path } from './harness.mjs';
const b = await launch(['--no-sandbox','--autoplay-policy=no-user-gesture-required']);
const p = await b.newPage({ viewport:{width:900,height:1150} });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(GAME_URL);
await p.waitForTimeout(300);
const ok=[], bad=[]; const check=(n,c,x)=>{(c?ok:bad).push(n+(x!==undefined?' '+JSON.stringify(x):''));};

// 1. no AudioContext before first gesture when audio is off
const pre = await p.evaluate(() => ({ ac: AC === null, over: overlayState }));
check('no AudioContext before the first gesture', pre.ac === true, pre);

// 2. every cue renders non-zero output through an OfflineAudioContext
const cues = ['step','wade','wadeFar','listenWater','hood','unhood','crack','heartbeat','gutter','listen','moth','bump','pickup','kill','hurt','descend','seal','death','win','title'];
const offline = await p.evaluate(async (cues) => {
  // build a small offline context per cue: render 0.7s and measure peak
  const out = {};
  for (const c of cues) {
    const oc = new OfflineAudioContext(1, 44100, 44100);
    const realAC = AC;
    AC = oc; G.audioOn = true; window.__offline = true;
    // disable drone; sfx uses tone/noise which schedule on AC
    try { sfx(c); } catch (e) { out[c] = 'err:' + e.message; AC = realAC; continue; }
    const buf = await oc.startRendering();
    const d = buf.getChannelData(0);
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    out[c] = +peak.toFixed(4);
    AC = realAC;
  }
  return out;
}, cues);
const zero = Object.entries(offline).filter(([,v]) => typeof v !== 'number' || v <= 0.0005);
check(`all ${cues.length} sfx cues render non-zero offline`, zero.length === 0, zero.length ? zero : offline);

// 3. floor drone renders non-zero, and its base pitch drops with depth
const dr = await p.evaluate(async () => {
  const out = {};
  const realAC = AC;
  for (const floor of [1, 5]) {
    const oc = new OfflineAudioContext(1, 44100 * 1.0, 44100);
    AC = oc; G.audioOn = true; drone = null;
    newGame(1); G.floor = floor; G.player.torches = 60;
    const oldStart = startDrone;
    // startDrone uses AC.currentTime — fine on the offline context
    startDrone();
    const base = drone ? drone.base : null;
    const buf = await oc.startRendering();
    const d = buf.getChannelData(0);
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    out[floor] = { base, peak: +peak.toFixed(4) };
    drone = null;
  }
  AC = realAC;
  return out;
});
check('floor drone renders non-zero and drops in pitch with depth', dr[1].peak > 0.001 && dr[5].peak > 0.001 && dr[5].base < dr[1].base, dr);

// 4. with audio off nothing schedules (no throw, sfx no-op)
const off = await p.evaluate(() => {
  G.audioOn = false; AC = null;
  try { sfx('win'); sfx('step'); sfx('wade'); sfx('listenWater'); sfx('heartbeat'); return { ac: AC === null, ok: true }; } catch (e) { return { ok: false, e: e.message }; }
});
check('sfx is a safe no-op with audio disabled', off.ok && off.ac === true, off);

// 5. per-floor footsteps differ (timbres not identical): probe the parameters indirectly
const timbre = await p.evaluate(() => {
  const calls = [];
  const origNoise = noise, origTone = tone;
  noise = (dur, gain, cutoff) => calls.push(['n', dur, gain, cutoff]);
  tone = (freq, dur, type, gain) => calls.push(['t', freq, dur, type]);
  const out = {};
  G.audioOn = true; AC = {};
  for (let f = 1; f <= 5; f++) { G.floor = f; calls.length = 0; stepSound(); out[f] = calls.slice(); }
  noise = origNoise; tone = origTone;
  AC = null;
  return out;
});
const sig = Object.values(timbre).map(v => JSON.stringify(v));
check('footstep timbre differs on every floor', new Set(sig).size === 5, Object.fromEntries(Object.entries(timbre).map(([k,v])=>[k, JSON.stringify(v)])));

// 6. proximity cue is distinct per creature type and rises with proximity
const cue = await p.evaluate(() => {
  const calls = [];
  const origTone = tone;
  tone = (freq, dur, type, gain) => calls.push([freq, type]);
  G.audioOn = true; AC = {};
  const out = {};
  for (const t of [K.WALKER, K.STALKER, K.PALE, K.MOTH]) {
    calls.length = 0; creatureCue(t, 0.2); const near = JSON.stringify(calls);
    calls.length = 0; creatureCue(t, 0.95); const close = JSON.stringify(calls);
    out[t] = { near, close, changed: near !== close };
  }
  tone = origTone; AC = null;
  return out;
});
const allChanged = Object.values(cue).every(v => v.changed);
const distinct = new Set(Object.values(cue).map(v => v.near)).size;
check('proximity cue rises per creature and differs by type', allChanged && distinct === 4, cue);

console.log('PASS', ok.length); ok.forEach(o=>console.log('  +', o));
console.log('FAIL', bad.length); bad.forEach(o=>console.log('  -', o));
console.log('errors', JSON.stringify(errs));
await b.close();
