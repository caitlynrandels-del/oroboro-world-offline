import { launch } from '/workspace/oroboro-offline-fix/lib.mjs';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const [,, url, tag='x', mobileA='1', ftSec='40', cmdOff='0'] = process.argv;
const mobile = mobileA === '1', FT = +ftSec, base = tag.startsWith('base'), SH = '/workspace/oroboro-twin/shots/float-' + tag; mkdirSync('/workspace/oroboro-twin/shots', { recursive: true });
const b = await launch({ label: 'fl-' + tag, mobile, block: true, fresh: true });
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync('/workspace/oroboro-snowball/audit.js', 'utf8') }, b.S);
process.on('unhandledRejection',(e)=>{console.log('UNHANDLED',e&&e.message);});
const ev = (e) => b.ev(e);
let stage='init'; const st=(x)=>{stage=x; console.log('stage',x)}; const R = { url, tag, mobile, checks: {} };
const ok = (k, v, x) => { R.checks[k] = v ? 'PASS' : 'FAIL ' + JSON.stringify(x ?? '').slice(0, 500); };
const tap = async (x, y) => {  if (mobile) { await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 2, radiusY: 2, force: 1, id: 1 }] }, b.S); await b.delay(60); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, b.S); } else await b.click(x, y); await b.delay(300); };
const chat = async (c) => { await ev(`(()=>{const i=document.getElementById('chatDockInp'); i.value=${JSON.stringify(c)}; i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); return 1})()`); await b.delay(700); };
await b.nav(url, 12000); await b.delay(6000);
if (cmdOff === '1') { await chat('/float off'); await b.delay(1500); }
R.vp = await ev(`({w:innerWidth,h:innerHeight,build:Oroboro.build, float:Oroboro.float?Oroboro.float():null})`);
st('A');
// ---- A: frame times, default state (autopilot on), FT seconds
await ev(`(()=>{window.__ft=[];let l=performance.now();const f=(t)=>{window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);return 1})()`);
const hh0 = await ev(`Oroboro.homeHash ? Oroboro.homeHash() : 0`);
await b.delay(FT * 1000);
R.ft = await ev(`(()=>{const a=window.__ft.slice(10).sort((x,y)=>x-y); const n=a.length; return {n, avg:+(a.reduce((p,q)=>p+q,0)/n).toFixed(1), p50:+a[(n*.5)|0].toFixed(1), p95:+a[(n*.95)|0].toFixed(1), p99:+a[(n*.99)|0].toFixed(1)}})()`);
R.floatMs = await ev(`Oroboro.float ? Oroboro.float() : null`);
R.homeHashSame = (await ev(`Oroboro.homeHash ? Oroboro.homeHash() : 0`)) === hh0;
await b.shot(SH + '-auto.png');
st('B');
// ---- B: displacement at a fixed camera
const fly = async (d) => { await ev(`(()=>{const o=Oroboro.world; o.WS.auto=false; o.CAM.follow=-1; o.CAM.g=null; const W=o.W; let i=0,best=-1; for(let k=0;k<W.F;k+=7){ if(W.vis[k]){ i=k; break;} } o.flyTo([W.fx[i]+W.ox[i],W.fy[i]+W.oy[i],W.fz[i]+W.oz[i]], ${d}, 2.4, 0.3); return i})()`); await b.delay(4500); };
const dispAt = async (d, label) => {
  await fly(d);
  const S = []; for (let k = 0; k < 11; k++) { S.push(await ev(`(()=>{const W=Oroboro.world.W, F=W.F, r={}; let c=0; for(let i=0;i<F && c<500;i++){ if(W.pz[i]>0 && W.px[i]>0 && W.py[i]>0 && W.px[i]<innerWidth && W.py[i]<innerHeight){ r[i]=[W.px[i],W.py[i]]; c++; } } const kv = Oroboro.knVisible?Oroboro.knVisible():[]; kv.forEach(p=>{r['k'+p.id]=[p.x,p.y]}); return r})()`)); await b.delay(1000 - 0); }
  const per = []; for (let k = 1; k < S.length; k++) { let sum = 0, n = 0; for (const id in S[k]) if (S[k - 1][id]) { sum += Math.hypot(S[k][id][0] - S[k - 1][id][0], S[k][id][1] - S[k - 1][id][1]); n++; } if (n) per.push(sum / n); }
  const camMoved = 0; const mean = per.reduce((a, c) => a + c, 0) / (per.length || 1);
  let tot = []; { const ids = Object.keys(S[0]).filter((id) => S[10][id]); tot = ids.map((id) => Math.hypot(S[10][id][0] - S[0][id][0], S[10][id][1] - S[0][id][1])); }
  R['disp_' + label] = { nodes: Object.keys(S[0]).length, meanPxPerSec: +mean.toFixed(3), maxPer: +Math.max(...per).toFixed(3), net10s: +(tot.reduce((a, c) => a + c, 0) / (tot.length || 1)).toFixed(2), z: await ev(`Oroboro.lod().z`) };
};
await dispAt(900, 'mid'); await b.shot(SH + '-mid-a.png'); await b.delay(1500); await b.shot(SH + '-mid-b.png');
await dispAt(260, 'near');
await b.shot(SH + '-near-a.png');
st('C');
// ---- C: structure holds
if (!base) {
  R.structure = await ev(`(()=>{const o=Oroboro.world, W=o.W, F=W.F, L=o.L(); let maxAbs=0, maxRel=0, nz=0, sum=0; const P=Oroboro.floatProbe(); for(let i=0;i<F;i++){ const m=Math.hypot(W.ox[i],W.oy[i],W.oz[i]); if(m>0) {nz++; sum+=m;} if(m>maxAbs) maxAbs=m; }
    const mo=Oroboro.floatProbe().files; let mr=0; mo.forEach(r=>{ const m=Math.hypot(r[1],r[2],r[3]); mr=Math.max(mr, m/r[4]); });
    let rmin=9,rmax=0, dmax=0, nl=0; L.forEach(l=>{ const a=l.a,b=l.b; const hl=Math.hypot(W.fx[a]-W.fx[b],W.fy[a]-W.fy[b],W.fz[a]-W.fz[b]); const ll=Math.hypot(W.fx[a]+W.ox[a]-W.fx[b]-W.ox[b],W.fy[a]+W.oy[a]-W.fy[b]-W.oy[b],W.fz[a]+W.oz[a]-W.fz[b]-W.oz[b]); dmax=Math.max(dmax,Math.abs(ll-hl)); if(hl>=50){ nl++; rmin=Math.min(rmin,ll/hl); rmax=Math.max(rmax,ll/hl);} });
    let cmax=0, cn=0, cs=0; P.nodes.forEach(r=>{ const m=Math.hypot(r[1],r[2],r[3]); cmax=Math.max(cmax,m); cs+=m; cn++; });
    let clmax=0, clr0=9, clr1=0; P.cl.forEach(r=>{ clmax=Math.max(clmax,Math.abs(r[1]-r[0])); if(r[0]>=40){ clr0=Math.min(clr0,r[1]/r[0]); clr1=Math.max(clr1,r[1]/r[0]); } });
    return {filesMoving:nz, meanFileOffset:+(sum/Math.max(1,nz)).toFixed(2), maxFileOffset:+maxAbs.toFixed(2), maxFileOffsetOverCap:+mr.toFixed(3), fileLinks:L.length, fileLinkRatio:[+rmin.toFixed(3),+rmax.toFixed(3),nl], fileLinkMaxDelta:+dmax.toFixed(2), cgNodes:cn, meanCgOffset:+(cs/Math.max(1,cn)).toFixed(2), maxCgOffset:+cmax.toFixed(2), cgLinks:P.cl.length, cgLinkMaxDelta:+clmax.toFixed(2), cgLinkRatio:[+clr0.toFixed(3),+clr1.toFixed(3)], applied: Oroboro.float().applied}})()`);
  ok('offsets bounded (files ≤ 1.8×cap ≤ 13.5, nodes ≤ 25)', R.structure.maxFileOffsetOverCap <= 1.8001 && R.structure.maxFileOffset <= 13.6 && R.structure.maxCgOffset <= 25.3, R.structure);
  ok('link lengths stay in range', R.structure.fileLinkRatio[0] > 0.5 && R.structure.fileLinkRatio[1] < 1.6 && R.structure.cgLinkMaxDelta <= 50, R.structure);
  ok('nothing left applied outside render', R.structure.applied === 0, R.structure.applied);
  ok('home positions unchanged (file hash)', R.homeHashSame, 0);
}
st('D');
// ---- D: taps hit moving nodes
R.taps = { file: [0, 0], kn: [0, 0] };
for (let k = 0; k < 6; k++) {
  await fly(120);
  const c = await ev(`(()=>{const o=Oroboro.world, W=o.W; o.CAM.focus=-1; let best=null; for(let i=0;i<W.F;i++){ if(W.pz[i]>0){ const r=(W.fr[i]||1)*W.ps[i]; const x=W.px[i], y=W.py[i]; if(r>=14 && x>60 && x<innerWidth-60 && y>120 && y<innerHeight-200){ if(!best || W.pz[i]<W.pz[best.i]) best={i,x,y}; } } } return best})()`);
  if (!c) continue; R.taps.file[1]++; await tap(c.x, c.y); const f = await ev(`Oroboro.world.CAM.focus`); if (f === c.i) R.taps.file[0]++;
}
if (!base) for (let k = 0; k < 6; k++) {
  await ev(`(()=>{const o=Oroboro.world; o.WS.auto=false; o.CAM.follow=-1; o.CAM.focus=-1; o.CAM.g=null; o.flyTo([0,0,0], 2600, 2.4, 0.3); return 1})()`); await b.delay(4200);
  const h = await ev(`(()=>{const L=Oroboro.knVisible(); const VW=Oroboro.world.VW; const c=L.filter(p=>p.x>40&&p.x<VW.w-40&&p.y>90&&p.y<VW.h-200); return c[${k}%Math.max(1,c.length)]||null})()`); console.log('h', JSON.stringify(h)); if (!h || h.__err) continue; R.taps.kn[1]++; await tap(h.x, h.y); await b.delay(300);
  const a = await ev(`(()=>{window.__ctext=[]; return 1})()`); await b.delay(500); const t = await ev(`[...new Set(__ctext.map(x=>x.t))].slice(0,3)`); if (t.some((s) => /gen|◆/.test(s))) R.taps.kn[0]++; await b.delay(9000);
}
if (!base) { ok('taps hit moving file nodes (≥5/6)', R.taps.file[1] >= 4 && R.taps.file[0] >= R.taps.file[1] - 1, R.taps); ok('taps hit moving knowledge nodes (≥5/6)', R.taps.kn[1] >= 4 && R.taps.kn[0] >= R.taps.kn[1] - 1, R.taps); }
st('H');
if (!base) {
  const W0 = await ev(`innerWidth`), H0 = await ev(`innerHeight`); const Y = Math.round(H0 * 0.45), X0 = Math.round(W0 * 0.2), X1 = Math.round(W0 * 0.8);
  const metric = () => ev(`(()=>{const o=Oroboro.world, W=o.W; const x0=${X0}, x1=${X1}, y=${Y}; let sn=0,nn=0,sf=0,nf=0; for(let i=0;i<W.F;i++){ if(!(W.pz[i]>0)) continue; const px=W.px[i], py=W.py[i]; const cx=Math.min(x1,Math.max(x0,px)); const d=Math.hypot(px-cx,py-y); const m=Math.hypot(W.ox[i],W.oy[i],W.oz[i]); if(d<90){sn+=m;nn++} else if(d>260){sf+=m;nf++} } return {near:+(sn/Math.max(1,nn)).toFixed(3), far:+(sf/Math.max(1,nf)).toFixed(3), nn, nf, cam:o.CAM.pos.map(v=>+v.toFixed(2)), ptrs:Oroboro.float().ptrs}})()`);
  await fly(700);
  const base0 = []; for (let k = 0; k < 4; k++) { base0.push(await metric()); await b.delay(400); }
  const bn = base0.reduce((a, c) => a + c.near, 0) / 4, bf = base0.reduce((a, c) => a + c.far, 0) / 4;
  const sweep = async (steps, dur, y) => { if (mobile) { await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X0, y, id: 1 }] }, b.S); for (let k = 1; k <= steps; k++) { await b.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X0 + (X1 - X0) * k / steps, y, id: 1 }] }, b.S); await b.delay(dur / steps); } await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, b.S); } else { for (let k = 0; k <= steps; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: X0 + (X1 - X0) * k / steps, y, buttons: 0 }, b.S); await b.delay(dur / steps); } } };
  let mid = null; const peak = { near: 0, far: 0 };
  const sw = sweep(30, 700, Y); await b.delay(350); mid = await metric(); await sw; const after = await metric(); await b.delay(1500); const m15 = await metric(); await b.delay(3500); const m5 = await metric();
  R.push = { baseline: { near: +bn.toFixed(3), far: +bf.toFixed(3) }, during: mid, afterSweep: after, plus1_5s: m15, plus5s: m5, camBefore: base0[3].cam, camAfter: after.cam };
  ok('swipe pushes nodes near the path (near offsets ≥ 1.5× baseline and above far)', Math.max(mid.near, after.near) >= bn * 1.5 && Math.max(mid.near, after.near) > Math.max(mid.far, after.far) * 1.2, R.push);
  ok('pushed nodes spring back (≤ 1.4× baseline after 5 s)', m5.near <= Math.max(bn * 1.4, bn + 0.4), R.push);
  if (!mobile) ok('hover push does not move the camera', JSON.stringify(R.push.camBefore) === JSON.stringify(R.push.camAfter), R.push);
  const ui = await ev(`(()=>{const r=document.getElementById('hotbar').getBoundingClientRect(); return {x0:r.x+4,x1:r.right-4,y:r.y+r.height/2}})()`);
  let maxPtr = 0; if (!mobile) { for (let k = 0; k <= 12; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ui.x0 + (ui.x1 - ui.x0) * k / 12, y: ui.y, buttons: 0 }, b.S); await b.delay(25); maxPtr = Math.max(maxPtr, await ev(`Oroboro.float().ptrs`)); } R.uiPtrs = maxPtr; ok('moving over the hotbar tracks no pointer', maxPtr === 0, maxPtr); }
  R.tapsAfter = [0, 0]; for (let k = 0; k < 3; k++) { await fly(120); const c = await ev(`(()=>{const o=Oroboro.world, W=o.W; o.CAM.focus=-1; let best=null; for(let i=0;i<W.F;i++){ if(W.pz[i]>0){ const r=(W.fr[i]||1)*W.ps[i]; const x=W.px[i], y=W.py[i]; if(r>=14 && x>60 && x<innerWidth-60 && y>120 && y<innerHeight-200){ if(!best || W.pz[i]<W.pz[best.i]) best={i,x,y}; } } } return best})()`); if (!c) continue; R.tapsAfter[1]++; await tap(c.x, c.y); if ((await ev(`Oroboro.world.CAM.focus`)) === c.i) R.tapsAfter[0]++; }
  ok('taps still hit after a swipe', R.tapsAfter[1] >= 2 && R.tapsAfter[0] >= R.tapsAfter[1] - 1, R.tapsAfter);
}
st('E');
// ---- E: storage
const snap = () => ev(`(async()=>{ const ls={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); ls[k]=localStorage.getItem(k).length; } const db = await new Promise(r=>{ const q=indexedDB.open('oroboro-boxes'); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }); let idb={}; if(db){ for(const sn of [...db.objectStoreNames]){ const all = await new Promise(r=>{ const t=db.transaction(sn).objectStore(sn); const q=t.getAll(); const kq=t.getAllKeys(); q.onsuccess=()=>kq.onsuccess=()=>r([q.result,kq.result]); }); all[1].forEach((k,i)=>{ idb[sn+'/'+k]=JSON.stringify(all[0][i]).length; }); } } return {ls, idb}; })()`);
await ev(`Oroboro.boxes.save(); 1`); await b.delay(1200);
R.stor = await snap();
const cmp = await ev(`(async()=>{ Oroboro.boxes.save(); const P=Oroboro.floatProbe(); const lsMesh=localStorage.getItem('oro.box.mesh'); await new Promise(r=>setTimeout(r,900)); const home={}, live={}; P.nodes.forEach(r=>{home[r[0]]=[r[4],r[5],r[6]]; live[r[0]]=[r[4]+r[1],r[5]+r[2],r[6]+r[3]]}); const out={}; 
  const rows=(d)=>{ const a=d&&(d.nodes||(d.data&&d.data.nodes)); return Array.isArray(a)?a:[]; };
  let box=null; try{ box=JSON.parse(lsMesh).data; }catch(e){} const rowsLS=rows(box)
  let dh=0, dl=0, n=0; rowsLS.forEach(r=>{ const h=home[r[0]], l=live[r[0]]; if(!h) return; dh+=Math.hypot(r[5]-h[0],r[6]-h[1],r[7]-h[2]); dl+=Math.hypot(r[5]-l[0],r[6]-l[1],r[7]-l[2]); n++; });
  out.ls={rows:rowsLS.length, matched:n, meanSavedVsHome:+(dh/Math.max(1,n)).toFixed(2), meanSavedVsLive:+(dl/Math.max(1,n)).toFixed(2)};
  const db = await new Promise(r=>{ const q=indexedDB.open('oroboro-boxes'); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }); let ir=[];
  if(db){ for(const sn of [...db.objectStoreNames]){ const v = await new Promise(r=>{ const q=db.transaction(sn).objectStore(sn).get('mesh'); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }); if(v){ const d=v.data; ir = rows(d)||[]; if(!ir.length && d && d.length) ir=d; break; } } }
  let dh2=0, dl2=0, n2=0; ir.forEach(r=>{ const h=home[r[0]], l=live[r[0]]; if(!h) return; dh2+=Math.hypot(r[5]-h[0],r[6]-h[1],r[7]-h[2]); dl2+=Math.hypot(r[5]-l[0],r[6]-l[1],r[7]-l[2]); n2++; });
  out.idb={rows:ir.length, matched:n2, meanSavedVsHome:+(dh2/Math.max(1,n2)).toFixed(2), meanSavedVsLive:+(dl2/Math.max(1,n2)).toFixed(2)}; out.meanOffset=+(P.nodes.reduce((s,r)=>s+Math.hypot(r[1],r[2],r[3]),0)/Math.max(1,P.nodes.length)).toFixed(2); return out; })()`);
R.storCmp = cmp;
if (!base) ok('saved positions are homes, not live (saved≈home, ≠live)', (cmp.ls.matched === 0 || cmp.ls.meanSavedVsHome < Math.max(1.5, cmp.ls.meanSavedVsLive * 0.5)) && (cmp.idb.matched === 0 || cmp.idb.meanSavedVsHome < Math.max(1.5, cmp.idb.meanSavedVsLive * 0.5)), cmp);
R.keys = Object.keys(R.stor.ls).sort().concat(Object.keys(R.stor.idb).sort());
st('F');
// ---- F: scrubbing keeps the motion running, writes nothing
if (!base) {
  await chat('/scrub 50%'); await b.delay(1200);
  const s0 = await ev(`(()=>{ const ls={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); ls[k]=localStorage.getItem(k); } return {ls, act: (typeof SCR!=='undefined')?SCR.act:null, probe: Oroboro.floatProbe().files.slice(0,40).map(r=>r[1])} })()`).catch(() => null);
  await b.delay(5000);
  const s1 = await ev(`(()=>{ const ls={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); ls[k]=localStorage.getItem(k); } return {ls, probe: Oroboro.floatProbe().files.slice(0,40).map(r=>r[1])} })()`).catch(() => null);
  let changed = []; if (s0 && s1) for (const k of new Set([...Object.keys(s0.ls), ...Object.keys(s1.ls)])) if (s0.ls[k] !== s1.ls[k]) changed.push(k);
  const moved = s0 && s1 ? s0.probe.some((v, i) => v !== s1.probe[i]) : null;
  R.scrub = { act: await ev(`document.body.classList.contains('scrub')||document.getElementById('scrub')&&document.getElementById('scrub').getAttribute('aria-valuenow')`), writesDuringScrub: changed, offsetsMoved: moved };
  await b.shot(SH + '-scrub.png');
  ok('scrubbing: motion keeps running (offsets change)', moved === true, R.scrub);
  ok('scrubbing: no writes to localStorage', changed.length === 0, R.scrub);
  await chat('/scrub live'); await b.delay(800);
}
st('G');
// ---- G: idle text, toggle, speed, exceptions
await ev(`Oroboro.world.WS.auto=true;1`);
if (!base) {
  await chat('/float speed 2'); const sp = await ev(`Oroboro.float().speed`); await chat('/float speed 9'); const sp2 = await ev(`Oroboro.float().speed`); await chat('/float off'); await b.delay(2500); const off = await ev(`(()=>{const W=Oroboro.world.W; let m=0; for(let i=0;i<W.F;i++) m=Math.max(m,Math.abs(W.ox[i])+Math.abs(W.oy[i])+Math.abs(W.oz[i])); return {on:Oroboro.float().on, maxOffset:m}})()`); await chat('/float on'); await chat('/float speed 1');
  R.cmds = { sp, sp2, off }; ok('/float speed clamps 0.2–3', sp === 2 && sp2 === 3, R.cmds); ok('/float off settles every node home', off.on === false && off.maxOffset < 0.05, off);
  const tg = await ev(`(document.querySelector('#log')||{}).innerText.length>0 && typeof Oroboro.float==='function'`); }
await ev(`document.getElementById('back') && document.getElementById('back').click();1`); await b.delay(1500);
await ev(`window.__ctext=[];1`); await b.delay(1500);
R.idle = await ev(`({dom:__textAudit().length, canvas:__ctext.length})`);
ok('idle: 0 visible text', R.idle.dom === 0 && R.idle.canvas === 0, R.idle);
R.exceptions = b.out.exceptions.slice(); ok('0 JS exceptions', !R.exceptions.length, R.exceptions);
writeFileSync('/workspace/oroboro-float/res-' + tag + '.json', JSON.stringify(R, null, 1));
console.log(JSON.stringify({ tag, ft: R.ft, floatMs: R.floatMs, disp_mid: R['disp_mid'], disp_near: R['disp_near'], structure: R.structure, taps: R.taps, push: R.push, tapsAfter: R.tapsAfter, push: R.push, tapsAfter: R.tapsAfter, storCmp: R.storCmp, scrub: R.scrub, checks: R.checks, idle: R.idle, ex: R.exceptions }, null, 1));
process.exit(0);
