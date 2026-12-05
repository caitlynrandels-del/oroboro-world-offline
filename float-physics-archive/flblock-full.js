/* ==========================================================================
   FLOAT: release the nodes to move (display only).
   Every node keeps its HOME position exactly as it was. A live position = home + a small offset that lives only in
   typed arrays in memory: gentle drift (a slow flow field plus a little noise), springs along links (linked nodes
   sway together), soft repulsion (no overlap), composites pull a little toward their centroid and sway as one,
   and a spring back toward home so clusters stay recognisable. Offsets are never saved, synced or written back;
   the home positions, ids, links, weights, born, c and all knowledge are untouched. It keeps running while scrubbing
   (pure display). Files: W.ox/oy/oz are added where they are projected, picked and targeted. Concept nodes and
   composites: the offset is added for the span of one render and removed again straight after.
   ========================================================================== */
const FL = { t: 0, tn: 0, frame: 0, ms: 0, cap: 1, F: 0, ox: null, ap: [], hp: [], cp: [], dirty: false, decay: false, idle: false, nC: 0, nF: 0, nR: 0, n: 0, maxRelF: 0, maxRelC: 0, slots: 0 };
const FLPT = [0, 0, 0, 0], FLN = 1800;                                  /* concept-node slots */
const FLC = { o: new Float32Array(FLN * 3), v: new Float32Array(FLN * 3), a: new Float32Array(FLN * 3), own: new Array(FLN).fill(null), free: [], top: 0, hx: new Float64Array(FLN * 3), lx: new Float64Array(FLN * 3), sel: new Uint8Array(FLN), p: new Float32Array(FLN * 3), list: new Int32Array(FLN), head: new Int32Array(4096), nxt: new Int32Array(FLN) };
try { const b = boxRead('float'); if (b && typeof b === 'object' && Number.isFinite(+b.speed)) FLS.speed = clamp(+b.speed, 0.2, 3); } catch (e) { /* quiet */ }
const flOn = () => !!FLS.on;
const flHash = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return (s - Math.floor(s)) * 6.2832; };
/* ---- pointer / finger: a swipe through the world pushes nodes aside, passes on a little of its own momentum, and they spring back.
   Passive listeners only: nothing is cancelled, so taps, camera drag, pinch, the scrub bar and the hotbar are untouched. ---- */
const FLP = new Map(), FLPO = [0, 0, 0];
function flPtrs() { /* active pointers as screen position, decayed speed (×0.8 per frame) and the world directions of screen x / y */
  const out = [], now = performance.now(); if (!FLP.size) return out;
  FLP.forEach((p, id) => { const age = (now - p.tn) / 16.67; if (age > 40) { FLP.delete(id); return; } const dec = Math.pow(0.8, age), vx = p.vx * dec, vy = p.vy * dec, sp = Math.hypot(vx, vy), k = clamp((sp - 60) / 540, 0, 1); if (k < 0.02) return; out.push({ x: p.x, y: p.y, vx, vy, k }); });
  return out;
}
function flPush(PT, x, y, s, m) { /* world acceleration for a node at screen (x, y), s px per world unit; result in FLPO */
  let wx = 0, wy = 0, wz = 0; const R = coarseW ? 110 : 160, sc = 1 / Math.max(s, 0.4) / m, rg = CAM.right, up = CAM.up;
  for (let q = 0; q < PT.length; q++) { const P = PT[q], dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d >= R) continue; const f = (1 - d / R) * (1 - d / R) * clamp((d - 8) / 24, 0, 1); if (f <= 0) continue;
    const ux = d ? dx / d : 0, uy = d ? dy / d : 0, aw = 520 * P.k * f * sc, am = 0.9 * f * sc, sx = ux * aw + P.vx * am, sy = uy * aw + P.vy * am;
    wx += rg[0] * sx - up[0] * sy; wy += rg[1] * sx - up[1] * sy; wz += rg[2] * sx - up[2] * sy; }
  FLPO[0] = wx; FLPO[1] = wy; FLPO[2] = wz;
}
function flPersist() { if (SCR.act) { FL.dirty = true; return; } FL.dirty = false; try { boxWrite('float', { speed: FLS.speed }); } catch (e) { /* quiet */ } }
/* ---- files ---- */
function flInitF() {
  const F = W.F; FL.F = F; FL.ox = W.ox; FL.vx = new Float32Array(F); FL.vy = new Float32Array(F); FL.vz = new Float32Array(F); FL.ax = new Float32Array(F); FL.ay = new Float32Array(F); FL.az = new Float32Array(F);
  FL.mo = new Float32Array(F); FL.mass = new Float32Array(F); FL.p = new Float32Array(F * 3); FL.sel = new Uint8Array(F); FL.list = new Int32Array(F); FL.nxt = new Int32Array(F); FL.head = new Int32Array(8192);
  FL.hn = new Float32Array(W.hubs.length * 3); FL.hc = new Float32Array(W.hubs.length);
  const g = new Map(), cell = 24, key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0, fx = W.fx, fy = W.fy, fz = W.fz;
  for (let i = 0; i < F; i++) { const k = key(Math.floor(fx[i] / cell), Math.floor(fy[i] / cell), Math.floor(fz[i] / cell)); let a = g.get(k); if (!a) g.set(k, a = []); a.push(i); }
  for (let i = 0; i < F; i++) {
    const cx = Math.floor(fx[i] / cell), cy = Math.floor(fy[i] / cell), cz = Math.floor(fz[i] / cell); let best = cell * cell;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = g.get(key(cx + a, cy + b, cz + c)); if (!l) continue; for (let q = 0; q < l.length; q++) { const j = l[q]; if (j === i) continue; const dx = fx[i] - fx[j], dy = fy[i] - fy[j], dz = fz[i] - fz[j], d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; } }
    FL.mo[i] = clamp(Math.sqrt(best) * 0.42, 1.2, 7.5); FL.p[i * 3] = flHash(i, 1); FL.p[i * 3 + 1] = flHash(i, 2); FL.p[i * 3 + 2] = flHash(i, 3);
    FL.mass[i] = clamp((W.fr[i] || 2.7) / 2.7, 0.55, 1.9); /* bigger nodes are heavier and slower */
    FL.vx[i] = FL.mo[i] * 1.3 * Math.sin(flHash(i, 7)); FL.vy[i] = FL.mo[i] * 1.3 * Math.sin(flHash(i, 8)); FL.vz[i] = FL.mo[i] * 1.3 * Math.sin(flHash(i, 9)); /* start already in motion, settle with an overshoot */
  }
}
function flStepF(dt) {
  const F = FL.F, ox = W.ox, oy = W.oy, oz = W.oz, vx = FL.vx, vy = FL.vy, vz = FL.vz, ax = FL.ax, ay = FL.ay, az = FL.az, mo = FL.mo, p = FL.p, sel = FL.sel, list = FL.list, pz = W.pz, fx = W.fx, fy = W.fy, fz = W.fz;
  let nv = 0; for (let i = 0; i < F; i++) if (pz[i] > 0) list[nv++] = i;
  const capF = Math.max(150, Math.round((coarseW ? 800 : 2200) * FL.cap)), stride = Math.max(1, Math.ceil(nv / capF)), off = FL.frame % stride;
  let ns = 0; sel.fill(0); for (let q = off; q < nv; q += stride) { const i = list[q]; list[ns++] = i; sel[i] = 1; ax[i] = 0; ay[i] = 0; az[i] = 0; }
  FL.nF = ns; if (!ns) return;
  const dte = Math.min(0.1, dt * stride * FLS.speed), t = FL.t;
  /* springs along links: linked files sway together */
  const lk = L, lsd = Math.max(1, Math.ceil(lk.length / (coarseW ? 400 : 1000)));
  for (let q = 0; q < lk.length; q += lsd) { const l = lk[q], a = l.a, b = l.b; if (!sel[a] && !sel[b]) continue; const w = 5 * Math.min(1.5, 0.5 + l.w * 0.2), dx = ox[b] - ox[a], dy = oy[b] - oy[a], dz = oz[b] - oz[a]; if (sel[a]) { ax[a] += dx * w; ay[a] += dy * w; az[a] += dz * w; } if (sel[b]) { ax[b] -= dx * w; ay[b] -= dy * w; az[b] -= dz * w; } }
  /* soft repulsion on live positions (every other frame, doubled) */
  if ((FL.frame & 1) === 0) {
    const head = FL.head, nxt = FL.nxt, M = 8191, C = 11, hk = (a, b, c) => (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0) & M; head.fill(-1);
    for (let q = 0; q < ns; q++) { const i = list[q], h = hk(Math.floor((fx[i] + ox[i]) / C), Math.floor((fy[i] + oy[i]) / C), Math.floor((fz[i] + oz[i]) / C)); nxt[i] = head[h]; head[h] = i; }
    for (let q = 0; q < ns; q++) { const i = list[q], x = fx[i] + ox[i], y = fy[i] + oy[i], z = fz[i] + oz[i], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (let j = head[hk(cx + a, cy + b, cz + c)]; j >= 0; j = nxt[j]) { if (j <= i) continue; let dx = x - (fx[j] + ox[j]), dy = y - (fy[j] + oy[j]), dz = z - (fz[j] + oz[j]); const R = Math.min(C, (W.fr[i] + W.fr[j]) * 1.2 + 1.5), d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R) continue;
        let d = Math.sqrt(d2); if (d < 0.01) { dx = Math.cos(i); dy = Math.sin(i); dz = Math.cos(j); d = 1; } const f = 40 * (1 - d / R) / d; ax[i] += dx * f; ay[i] += dy * f; az[i] += dz * f; ax[j] -= dx * f; ay[j] -= dy * f; az[j] -= dz * f; } }
  }
  const PT = flPtrs(); if (PT.length) for (let q = 0; q < ns; q++) { const i = list[q]; flPush(PT, W.px[i], W.py[i], W.ps[i], FL.mass[i]); ax[i] += FLPO[0] * FL.mass[i]; ay[i] += FLPO[1] * FL.mass[i]; az[i] += FLPO[2] * FL.mass[i]; }
  const damp = Math.exp(-1.6 * dte), mass = FL.mass;
  for (let q = 0; q < ns; q++) {
    const i = list[q], m = mo[i], im = 1 / mass[i], X = fx[i], Y = fy[i], Z = fz[i], i3 = i * 3;
    const sx = X * 0.012 + Z * 0.007, sy = Y * 0.011 + X * 0.008, sz = Z * 0.01 + Y * 0.009, a0 = t * 0.37 + p[i3] + sx, a1 = t * 0.29 + p[i3 + 1] + sy, a2 = t * 0.23 + p[i3 + 2] + sz;
    const tx = m * 0.62 * (0.75 * Math.sin(a0) + 0.25 * Math.sin(a1 * 2.3 + 1)), ty = m * 0.62 * (0.75 * Math.sin(a1) + 0.25 * Math.sin(a2 * 2.1 + 2)), tz = m * 0.62 * (0.75 * Math.sin(a2) + 0.25 * Math.sin(a0 * 1.9 + 3));
    vx[i] = (vx[i] + (4.5 * (tx - ox[i]) - 2 * ox[i] + ax[i]) * im * dte) * damp; vy[i] = (vy[i] + (4.5 * (ty - oy[i]) - 2 * oy[i] + ay[i]) * im * dte) * damp; vz[i] = (vz[i] + (4.5 * (tz - oz[i]) - 2 * oz[i] + az[i]) * im * dte) * damp;
    ox[i] += vx[i] * dte; oy[i] += vy[i] * dte; oz[i] += vz[i] * dte;
    const r = Math.hypot(ox[i], oy[i], oz[i]); if (r > m * 1.8) { const s = m * 1.8 / r; ox[i] *= s; oy[i] *= s; oz[i] *= s; vx[i] *= 0.5; vy[i] *= 0.5; vz[i] *= 0.5; }
  }
}
function flHubs() { /* each hub drifts with the mean of its files, so cores and the tree stay with their cloud */
  const H = W.hubs.length, hn = FL.hn, hc = FL.hc, F = FL.F, ox = W.ox, oy = W.oy, oz = W.oz, fri = W.fri; hn.fill(0); hc.fill(0);
  for (let i = 0; i < F; i++) { const h = fri[i]; if (h >= 0 && h < H) { hn[h * 3] += ox[i]; hn[h * 3 + 1] += oy[i]; hn[h * 3 + 2] += oz[i]; hc[h]++; } }
  for (let h = 0; h < H; h++) { const n = hc[h] || 1; hn[h * 3] /= n; hn[h * 3 + 1] /= n; hn[h * 3 + 2] /= n; }
}
function flDecayF(dt) { /* float switched off: ease the offsets back to home, then stop */
  const F = FL.F, ox = W.ox, oy = W.oy, oz = W.oz, k = Math.min(1, dt * 3); let m = 0;
  for (let i = 0; i < F; i++) { ox[i] -= ox[i] * k; oy[i] -= oy[i] * k; oz[i] -= oz[i] * k; FL.vx[i] = FL.vy[i] = FL.vz[i] = 0; const r = Math.abs(ox[i]) + Math.abs(oy[i]) + Math.abs(oz[i]); if (r < 0.01) { ox[i] = oy[i] = oz[i] = 0; } else m = 1; }
  const o = FLC.o, n = FLC.o.length; for (let i = 0; i < n; i++) { o[i] -= o[i] * k; FLC.v[i] = 0; if (Math.abs(o[i]) < 0.01) o[i] = 0; else m = 1; }
  if (!m) FL.decay = false;
}
/* ---- concept nodes (incl. derived knowledge), composites ---- */
function flSlot(n) { let s = n.fi; if (s >= 0 && FLC.own[s] === n) return s; s = FLC.free.length ? FLC.free.pop() : (FLC.top < FLN ? FLC.top++ : -1); if (s < 0) { n.fi = -1; return -1; } n.fi = s; FLC.own[s] = n; const k = s * 3; FLC.o[k] = FLC.o[k + 1] = FLC.o[k + 2] = 0; FLC.p[k] = flHash(n.id, 4); FLC.p[k + 1] = flHash(n.id, 5); FLC.p[k + 2] = flHash(n.id, 6); FLC.v[k] = 15 * Math.sin(flHash(n.id, 7)); FLC.v[k + 1] = 15 * Math.sin(flHash(n.id, 8)); FLC.v[k + 2] = 15 * Math.sin(flHash(n.id, 9)); return s; }
const flMass = (n) => clamp(n.kn ? 0.8 + 0.06 * (n.gen || 1) : 0.7 + 0.05 * (n.w || 1), 0.6, 2.2); /* heavier nodes are slower */
function flSweep() { for (let s = 0; s < FLC.top; s++) { const n = FLC.own[s]; if (n && CG.map.get(n.t) !== n) { FLC.own[s] = null; FLC.free.push(s); n.fi = -1; const k = s * 3; FLC.o[k] = FLC.o[k + 1] = FLC.o[k + 2] = 0; } } }
function flStepC(dt) {
  const nodes = CG.list, N = nodes.length; if (!N) { FL.nC = 0; return; }
  const capC = Math.max(80, Math.round((coarseW ? 260 : 700) * FL.cap)), stride = Math.max(1, Math.ceil(N / capC)), off = FL.frame % stride, o = FLC.o, v = FLC.v, a = FLC.a, sel = FLC.sel, list = FLC.list, p = FLC.p;
  let ns = 0; sel.fill(0);
  for (let q = off; q < N; q += stride) { const n = nodes[q]; if (n.hid) continue; const s = flSlot(n); if (s < 0) continue; list[ns++] = s; sel[s] = 1; a[s * 3] = a[s * 3 + 1] = a[s * 3 + 2] = 0; }
  FL.nC = ns; if (!ns) return;
  const dte = Math.min(0.1, dt * stride * FLS.speed), t = FL.t, MO = 14;
  /* composites: members sway as one and are drawn a little toward their centroid */
  const tgt = new Map(); (typeof CMP !== 'undefined' && CMP.list && CMPS.on ? CMP.list : []).forEach((c) => { let sx = 0, sy = 0, sz = 0, k = 0; const ms = []; (c.m || []).forEach((n) => { if (!cmpLive(n) || !(n.fi >= 0) || FLC.own[n.fi] !== n) return; const s = n.fi * 3; sx += o[s]; sy += o[s + 1]; sz += o[s + 2]; k++; ms.push(n); }); if (k < 2) return; const mean = [sx / k, sy / k, sz / k]; ms.forEach((n) => { tgt.set(n, { c, m: mean }); }); });
  for (let q = 0; q < ns; q++) { const s = list[q], n = FLC.own[s], k = s * 3;
    for (const l of n.ls) { const b = l.a === n ? l.b : l.a, sb = b.fi; if (!(sb >= 0) || FLC.own[sb] !== b) continue; const w = 3.2 * Math.min(1.5, 0.4 + l.w * 0.25), kb = sb * 3; a[k] += (o[kb] - o[k]) * w; a[k + 1] += (o[kb + 1] - o[k + 1]) * w; a[k + 2] += (o[kb + 2] - o[k + 2]) * w; } }
  if ((FL.frame & 1) === 0) {
    const head = FLC.head, nxt = FLC.nxt, M = 4095, C = 30, hk = (x, y, z) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) & M; head.fill(-1);
    for (let q = 0; q < ns; q++) { const s = list[q], n = FLC.own[s], k = s * 3; nxt[s] = head[hk(Math.floor((n.x + o[k]) / C), Math.floor((n.y + o[k + 1]) / C), Math.floor((n.z + o[k + 2]) / C))]; head[hk(Math.floor((n.x + o[k]) / C), Math.floor((n.y + o[k + 1]) / C), Math.floor((n.z + o[k + 2]) / C))] = s; }
    for (let q = 0; q < ns; q++) { const s = list[q], n = FLC.own[s], k = s * 3, x = n.x + o[k], y = n.y + o[k + 1], z = n.z + o[k + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) for (let u = head[hk(cx + i, cy + j, cz + l)]; u >= 0; u = nxt[u]) { if (u <= s) continue; const m = FLC.own[u], kk = u * 3; let dx = x - (m.x + o[kk]), dy = y - (m.y + o[kk + 1]), dz = z - (m.z + o[kk + 2]); const d2 = dx * dx + dy * dy + dz * dz; if (d2 >= 784) continue; let d = Math.sqrt(d2); if (d < 0.01) { dx = Math.cos(s); dy = Math.sin(s); dz = Math.cos(u); d = 1; } const f = 22 * (1 - d / 28) / d; a[k] += dx * f; a[k + 1] += dy * f; a[k + 2] += dz * f; a[kk] -= dx * f; a[kk + 1] -= dy * f; a[kk + 2] -= dz * f; } }
  }
  const PT = flPtrs(); if (PT.length) for (let q = 0; q < ns; q++) { const s = list[q], n = FLC.own[s], k = s * 3, m = flMass(n); proj(n.x + o[k], n.y + o[k + 1], n.z + o[k + 2], FLPT); if (FLPT[2] <= 0) continue; flPush(PT, FLPT[0], FLPT[1], FLPT[3], m); a[k] += FLPO[0] * m; a[k + 1] += FLPO[1] * m; a[k + 2] += FLPO[2] * m; }
  const damp = Math.exp(-1.6 * dte);
  for (let q = 0; q < ns; q++) {
    const s = list[q], n = FLC.own[s], k = s * 3, im = 1 / flMass(n), ci = tgt.get(n), X = n.x, Y = n.y, Z = n.z;
    const sx = X * 0.006 + Z * 0.004, sy = Y * 0.006 + X * 0.005, sz = Z * 0.005 + Y * 0.005, a0 = t * 0.33 + p[k] + sx, a1 = t * 0.27 + p[k + 1] + sy, a2 = t * 0.21 + p[k + 2] + sz;
    let tx = MO * 0.62 * (0.75 * Math.sin(a0) + 0.25 * Math.sin(a1 * 2.3 + 1)), ty = MO * 0.62 * (0.75 * Math.sin(a1) + 0.25 * Math.sin(a2 * 2.1 + 2)), tz = MO * 0.62 * (0.75 * Math.sin(a2) + 0.25 * Math.sin(a0 * 1.9 + 3));
    if (ci) { const cn = ci.c.cen; tx += clamp(0.08 * (cn[0] - X), -MO * 0.6, MO * 0.6); ty += clamp(0.08 * (cn[1] - Y), -MO * 0.6, MO * 0.6); tz += clamp(0.08 * (cn[2] - Z), -MO * 0.6, MO * 0.6); a[k] += (ci.m[0] - o[k]) * 2.4; a[k + 1] += (ci.m[1] - o[k + 1]) * 2.4; a[k + 2] += (ci.m[2] - o[k + 2]) * 2.4; }
    v[k] = (v[k] + (4.5 * (tx - o[k]) - 2 * o[k] + a[k]) * im * dte) * damp; v[k + 1] = (v[k + 1] + (4.5 * (ty - o[k + 1]) - 2 * o[k + 1] + a[k + 1]) * im * dte) * damp; v[k + 2] = (v[k + 2] + (4.5 * (tz - o[k + 2]) - 2 * o[k + 2] + a[k + 2]) * im * dte) * damp;
    o[k] += v[k] * dte; o[k + 1] += v[k + 1] * dte; o[k + 2] += v[k + 2] * dte;
    const r = Math.hypot(o[k], o[k + 1], o[k + 2]); if (r > MO * 1.8) { const f = MO * 1.8 / r; o[k] *= f; o[k + 1] *= f; o[k + 2] *= f; v[k] *= 0.5; v[k + 1] *= 0.5; v[k + 2] *= 0.5; }
  }
}
function flApply() { /* add the offsets for the span of one render */
  const o = FLC.o, hx = FLC.hx, lx = FLC.lx, ap = FL.ap; ap.length = 0;
  const nodes = CG.list; for (let q = 0; q < nodes.length; q++) { const n = nodes[q], s = n.fi; if (!(s >= 0) || FLC.own[s] !== n) continue; const k = s * 3; if (o[k] === 0 && o[k + 1] === 0 && o[k + 2] === 0) continue;
    hx[k] = n.x; hx[k + 1] = n.y; hx[k + 2] = n.z; n.x += o[k]; n.y += o[k + 1]; n.z += o[k + 2]; lx[k] = n.x; lx[k + 1] = n.y; lx[k + 2] = n.z; ap.push(n); }
  FL.hp.length = 0; const hn = FL.hn; if (hn) W.hubs.forEach((hb, h) => { const x = hn[h * 3], y = hn[h * 3 + 1], z = hn[h * 3 + 2]; if (!x && !y && !z) return; hb._fl = [hb.x, hb.y, hb.z, x, y, z]; hb.x += x; hb.y += y; hb.z += z; (hb.dirs || []).forEach((dh) => { dh.x += x; dh.y += y; dh.z += z; }); FL.hp.push(hb); });
  FL.cp.length = 0; if (CMPS.on && CMP.list) CMP.list.forEach((c) => { if (!c.cen) return; let sx = 0, sy = 0, sz = 0, k = 0; (c.m || []).forEach((n) => { const s = n.fi; if (!(s >= 0) || FLC.own[s] !== n || !cmpLive(n)) return; sx += o[s * 3]; sy += o[s * 3 + 1]; sz += o[s * 3 + 2]; k++; }); if (!k) return; const arr = c.cen, mx = sx / k, my = sy / k, mz = sz / k; c._fl = [arr, arr[0], arr[1], arr[2], mx, my, mz]; arr[0] += mx; arr[1] += my; arr[2] += mz; c._fl.push(arr[0], arr[1], arr[2]); FL.cp.push(c); });
}
function flRevert() { /* remove them again, exactly: the homes are what everything outside the render (and every save) sees */
  const o = FLC.o, hx = FLC.hx, lx = FLC.lx, ap = FL.ap;
  for (let q = 0; q < ap.length; q++) { const n = ap[q], s = n.fi; if (!(s >= 0)) continue; const k = s * 3; if (n.x === lx[k]) n.x = hx[k]; else n.x -= o[k]; if (n.y === lx[k + 1]) n.y = hx[k + 1]; else n.y -= o[k + 1]; if (n.z === lx[k + 2]) n.z = hx[k + 2]; else n.z -= o[k + 2]; }
  ap.length = 0;
  FL.hp.forEach((hb) => { const f = hb._fl; if (!f) return; hb.x = f[0]; hb.y = f[1]; hb.z = f[2]; (hb.dirs || []).forEach((dh) => { dh.x -= f[3]; dh.y -= f[4]; dh.z -= f[5]; }); hb._fl = null; }); FL.hp.length = 0;
  FL.cp.forEach((c) => { const f = c._fl; if (!f) return; const cur = c.cen; if (cur === f[0] && cur[0] === f[7] && cur[1] === f[8] && cur[2] === f[9]) { cur[0] = f[1]; cur[1] = f[2]; cur[2] = f[3]; } else if (cur) { cur[0] -= f[4]; cur[1] -= f[5]; cur[2] -= f[6]; } c._fl = null; }); FL.cp.length = 0;
}
function flStep(tn) {
  const t0 = performance.now(), dt = Math.min(0.05, Math.max(0.001, (tn - (FL.tn || tn)) / 1000)); FL.tn = tn;
  if (FL.dirty && !SCR.act) flPersist();
  if (!W.ready || !W.ox) return;
  if (FL.F !== W.F || FL.ox !== W.ox) flInitF();
  if (!flOn()) { if (FL.decay) { flDecayF(dt); flHubs(); } return; }
  FL.decay = true; FL.frame++; FL.t += dt * FLS.speed;
  flStepF(dt); flHubs(); if ((FL.frame & 127) === 0) flSweep(); flStepC(dt);
  const ms = performance.now() - t0; FL.ms = FL.ms * 0.9 + ms * 0.1;
  if (FL.ms > (coarseW ? 3 : 4) || (VW.fps && VW.fps < 28)) FL.cap = Math.max(0.2, FL.cap * 0.92); else if (FL.ms < 1.6 && VW.fps > 45) FL.cap = Math.min(1, FL.cap * 1.01);
}
function flWire() {
  try { const del = (e) => { FLP.delete(e.pointerId); };
    window.addEventListener('pointermove', (e) => { try { if (!FLS.on) return; const id = e.pointerId; if (e.target !== wc || (e.pointerType === 'mouse' && e.buttons !== 0)) { FLP.delete(id); return; } const t = e.timeStamp || performance.now(), p = FLP.get(id);
      if (!p) { if (FLP.size < 4) FLP.set(id, { x: e.clientX, y: e.clientY, vx: 0, vy: 0, t, tn: performance.now() }); return; }
      const dtm = Math.max(4, t - p.t), nvx = (e.clientX - p.x) / dtm * 1000, nvy = (e.clientY - p.y) / dtm * 1000, dec = Math.pow(0.8, (performance.now() - p.tn) / 16.67);
      p.vx = p.vx * dec * 0.4 + nvx * 0.6; p.vy = p.vy * dec * 0.4 + nvy * 0.6; p.x = e.clientX; p.y = e.clientY; p.t = t; p.tn = performance.now(); } catch (er) { /* quiet */ } }, { passive: true, capture: true });
    ['pointerup', 'pointercancel', 'pointerleave', 'pointerdown'].forEach((n) => window.addEventListener(n, (e) => { if (n !== 'pointerdown' || e.pointerType === 'mouse') del(e); }, { passive: true, capture: true }));
    window.addEventListener('blur', () => FLP.clear()); } catch (e) { /* quiet */ }
  try { const r0 = render; render = function (tn) { let live = false; try { flStep(tn); if (FL.F && (flOn() || FL.decay)) { flApply(); live = true; } } catch (e) { try { flRevert(); } catch (e2) { /* quiet */ } } try { return r0.apply(this, arguments); } finally { try { flRevert(); } catch (e) { /* quiet */ } } }; } catch (e) { /* quiet */ }
  try { const p0 = cgPhys3; cgPhys3 = function () { const had = FL.ap.length || FL.hp.length || FL.cp.length; if (had) { try { flRevert(); } catch (e) { /* quiet */ } } try { return p0.apply(this, arguments); } finally { if (had) { try { flApply(); } catch (e) { /* quiet */ } } } }; } catch (e) { /* quiet */ }
}
function flCmd(arg) {
  const a = String(arg || '').trim().toLowerCase().split(/\s+/);
  if (a[0] === 'on' || a[0] === 'off') tgSet('float', a[0] === 'on');
  else if (a[0] === 'speed') { const v = parseFloat(a[1]); if (Number.isFinite(v)) { FLS.speed = clamp(v, 0.2, 3); flPersist(); try { tgSync(); tgRender(); } catch (e) { /* quiet */ } } else return 'Float speed is ' + FLS.speed.toFixed(1) + '× (0.2–3). /float speed <0.2-3> changes it.'; }
  return 'Float: ' + (FLS.on ? 'on — nodes drift, sway along links, keep apart and settle back toward home (speed ' + FLS.speed.toFixed(1) + '×; ' + (FL.nF + FL.nC) + ' moving now)' : 'off — nodes sit at home') + '. Display only: nothing is moved, saved or synced. /float on|off, /float speed <0.2-3>.';
}
try { Object.assign(window.Oroboro || (window.Oroboro = {}), { float: () => ({ on: flOn(), speed: FLS.speed, ms: +FL.ms.toFixed(2), cap: +FL.cap.toFixed(2), files: FL.nF, nodes: FL.nC, applied: FL.ap.length + FL.hp.length + FL.cp.length, ptrs: FLP.size, slots: FLC.top - FLC.free.length }),
  floatProbe: () => { /* test hook: offsets in memory (files, nodes) and home arrays */
    const F = FL.F, out = { files: [], nodes: [] }; if (!F) return out; for (let i = 0; i < F; i++) if (W.pz[i] > 0) out.files.push([i, W.ox[i], W.oy[i], W.oz[i], FL.mo[i]]);
    for (let s = 0; s < FLC.top; s++) { const n = FLC.own[s]; if (n) out.nodes.push([n.t, FLC.o[s * 3], FLC.o[s * 3 + 1], FLC.o[s * 3 + 2], n.x, n.y, n.z]); }
    out.cl = []; CG.llist.slice(0, 900).forEach((l) => { const a = l.a, b = l.b; if (!(a.fi >= 0 && b.fi >= 0)) return; const A = a.fi * 3, B = b.fi * 3, hl = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), ll = Math.hypot(a.x + FLC.o[A] - b.x - FLC.o[B], a.y + FLC.o[A + 1] - b.y - FLC.o[B + 1], a.z + FLC.o[A + 2] - b.z - FLC.o[B + 2]); out.cl.push([hl, ll]); }); return out; },
  homeHash: () => { let h = 0; for (let i = 0; i < W.F; i++) h = (h * 31 + Math.round(W.fx[i] * 100) + Math.round(W.fy[i] * 7) + Math.round(W.fz[i] * 13)) | 0; return h; } }); } catch (e) { /* quiet */ }
flWire();
