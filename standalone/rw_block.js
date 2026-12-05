/* ==========================================================================
   ENGINE REPLY WRITER + LIVE LEARNING (standalone copy only; additive; no LLM, no network)
   composeReply is taken over: every reply is written at runtime from what the engine holds that relates to the input
   (concepts and their links, strings, loops, lattice nodes and clasps, derived knowledge, ledger, composites, layers,
   Hopper notes). oroEcho stays in the file, behind  /echo on.
   Every turn (the speaker's and the engine's own) feeds the engine at once: words -> concept nodes and links, co-occurring
   words -> strings and lattice synapses (a membrane per conversation and per turn), "X is Y" -> ledger, "X is another word
   for Y" -> lattice alias; then a burst of ticks lets the train, loops and knowledge pick it up.
   ========================================================================== */
const RW = { on: true, turn: 0, mem: [], usedText: [], usedItems: new Map(), fw: {}, last: null, lastList: null, conv: Date.now().toString(36), convTerms: [], tl: null, snap0: null, err: '', fk: 'oro.rw.v1', learnLog: [] };
try { const sv = store.get(RW.fk, null); if (sv && sv.fw) RW.fw = sv.fw; } catch (e) { /* quiet */ }
const rwSave = () => { try { store.set(RW.fk, { fw: RW.fw }); } catch (e) { /* quiet */ } };
const RWSTOP = new Set(['makes', 'causes', 'cause', 'happen', 'happens', 'work', 'works', 'what', 'which', 'who', 'whom', 'whose', 'why', 'how', 'when', 'where', 'tell', 'does', 'did', 'you', 'your', 'yours', 'mean', 'means', 'meaning', 'see', 'seen', 'think', 'know', 'known', 'learned', 'learn', 'about', 'right', 'now', 'have', 'has', 'something', 'anything', 'everything', 'thing', 'things', 'ones', 'more', 'much', 'many', 'really', 'like', 'just', 'say', 'said', 'told', 'linked', 'core', 'can', 'could', 'would', 'should', 'there', 'here', 'also', 'still', 'yet', 'yourself', 'myself', 'understand', 'echoing', 'echo', 'anything', 'are', 'were', 'being', 'this', 'that', 'those', 'these', 'then', 'than', 'give', 'show', 'please', 'need', 'want', 'make', 'made', 'get', 'got', 'its', "it's", "that's", "what's", "i'm", "you're", 'pip', 'window']);
const RWDIALOG = new Set(['what', 'which', 'who', 'why', 'how', 'tell', 'see', 'seen', 'prove', 'disagree', 'agree', "isn't", "aren't", "don't", "doesn't", 'still', 'believe', 'wrong', 'right', 'think', 'know', 'strings', 'loops', 'string', 'loop', 'connected', 'related', 'linked', 'fair', 'point', 'hello', 'learned', 'learn', 'makes', 'cause', 'causes', 'sure', 'evidence', 'proof']);
const rwTerms = (text, keepAll) => { const out = []; text = String(text).toLowerCase().replace(/[\w.\-]+·[\w.\-]+/g, (m) => { if (CG.map.has(m) && out.indexOf(m) < 0) { out.push(m); return ' '; } return m.replace(/·/g, ' '); }); content(tokenize(String(text))).forEach((w) => { w = w.replace(/^['-]+|['-]+$/g, ''); if (w.length < 3 || /^\d+$/.test(w) || (!keepAll && (RWSTOP.has(w) || RWDIALOG.has(w))) || out.indexOf(w) >= 0) return; out.push(w); }); return out.slice(0, 10); };
const rwQ = (s) => '“' + String(s) + '”';
const rwList = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const rwLab = (n) => String(n.lab || n.t);
function rwNode(t) { let n = CG.map.get(t); if (n) return n; if (t.length > 3 && /s$/.test(t) && (n = CG.map.get(t.slice(0, -1)))) return n; try { const g = LT.nodes.get(ltGetConceptId(t)); if (g) for (const l of g.labels) { const m = CG.map.get(l) || CG.map.get(String(l).toLowerCase()); if (m) return m; } } catch (e) { /* quiet */ } return null; }
function rwNb(n) { const o = [], seen = new Set(); try { n.ls.forEach((l) => { const m = l.a === n ? l.b : l.a, nm = rwLab(m); if (nm.length <= 40 && nm !== rwLab(n) && !seen.has(nm)) { seen.add(nm); o.push([nm, l.w]); } }); } catch (e) { /* quiet */ } return o.sort((a, b) => b[1] - a[1]); }
function rwFold(lat) { const tk = Date.now(), seen = new Map(); let nw = 0;
  lat.nodes.forEach((nd, id) => { let g = LT.nodes.get(id); if (!g) LT.nodes.set(id, g = { id, labels: new Set(), n: 0, t: tk }); nd.labels.forEach((l) => { g.labels.add(String(l).slice(0, 40)); }); g.n++; g.t = tk; if (g.labels.size > 1) LT.multi.add(id); });
  lat.membranes.forEach((set, tag) => { let m = LT.mem.get(tag); if (!m) LT.mem.set(tag, m = { n: 0, ids: new Set(), t: tk }); m.n++; m.t = tk; set.forEach((id) => { if (!m.ids.has(id)) { m.ids.add(id); } }); });
  lat.synapses.forEach((s) => { let g = seen.get(s.key); if (!g) seen.set(s.key, g = { c: 0, ctx: new Set(), a: s.source, b: s.target }); g.c++; g.ctx.add(s.context); });
  seen.forEach((g, key) => { let e = LT.syn.get(key); if (!e) { LT.syn.set(key, e = { key, a: g.a, b: g.b, s: 0, n: 0, ctx: new Set(), t: tk }); nw++; } e.s = Math.min(60, e.s + g.c); e.n++; e.t = tk; g.ctx.forEach((c) => { if (e.ctx.size < 6) e.ctx.add(c); }); });
  LT.dirty = true; return nw;
}
try { const m0 = ltMemName; ltMemName = function (tag) { if (tag && tag[0] === 'V') return tag.indexOf('V:conv:') === 0 ? 'this conversation' : 'conversation turn ' + tag.split(':').pop(); return m0.apply(this, arguments); }; } catch (e) { /* quiet */ }
const rwSnap = () => ({ concepts: CG.list.length, links: CG.llist.length, strings: STR.map.size, ledger: Ledger.size, synapses: LT.syn.size, latticeNodes: LT.nodes.size, aliases: LT.al.size, knowledge: KN.list.length, loops: LP.map.size, hops: TR.hops || 0 });
/* ---------- learning: what a message (the speaker's or the engine's own) does to the engine ---------- */
function rwParseFacts(text) {
  const out = { facts: [], aliases: [] }; const s = String(text).trim().replace(/[.!]+$/, ''); if (s && rwStanceCue(s)) return out; if (!s || /\?$/.test(s) || /^(what|who|why|how|when|where|which|do|does|did|can|could|is|are|will|would|should)\b/i.test(s)) return out;
  const det = (x) => x.replace(/^(a|an|the|my|our)\s+/i, '').trim();
  let m = /^(?:remember(?: that)?[:,]?\s+)?(.{1,40}?)\s+(?:is|are)\s+(?:just\s+)?(?:another word|another name|an alias|a synonym|another term)\s+(?:for|of)\s+(.{1,40})$/i.exec(s);
  if (m) { out.aliases.push([det(m[1]), det(m[2])]); return out; }
  m = /^(.{1,40}?)\s+(?:is|are)\s+(?:also\s+)?(?:called|known as|named)\s+(.{1,40})$/i.exec(s); if (m) { out.aliases.push([det(m[2]), det(m[1])]); return out; }
  m = /^(?:remember(?: that)?[:,]?\s+)?(.{2,60}?)\s+(is|are|means|mean|=|was|stands for)\s+(.{2,200})$/i.exec(s);
  if (m) { const subj = det(m[1]); if (!/^(you|it|that|this|there|what|who|which|he|she|they|we|i|here)$/i.test(subj) && tokenize(subj).length <= 6) out.facts.push({ subj, rel: m[2].toLowerCase(), obj: m[3].trim(), text: s }); }
  return out;
}
function rwFeed(text, role) { /* returns what was learned from this one message */
  const tl = RW.tl || (RW.tl = { newWords: [], newLinks: 0, newStrings: 0, newSyn: 0, ledger: 0, aliases: 0, facts: [] });
  let terms = rwTerms(text, true).filter((w) => !STOP.has(w) && (role === 'out' || !RWDIALOG.has(w))).slice(0, 8); const W0 = role === 'in' ? 1.2 : 0.6, nodes = [];
  terms.forEach((t) => { if (!CG.map.has(t)) tl.newWords.push(t); nodes.push(cgNode(t, W0, 'chat')); });
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const k = nodes[i].id < nodes[j].id ? nodes[i].id + ':' + nodes[j].id : nodes[j].id + ':' + nodes[i].id; const had = CG.lk.has(k); const l = cgLink(nodes[i], nodes[j], role === 'in' ? 0.9 : 0.5, false); if (l) { if (!had) tl.newLinks++; try { const had2 = STR.map.has(strKC(l)); strSee(l, 'C', Date.now()); if (!had2) tl.newStrings++; } catch (e) { /* quiet */ } } }
  try { const lat = new LTRelationalLattice(), tag1 = 'V:conv:' + RW.conv, tag2 = 'V:turn:' + RW.conv + ':' + RW.turn; const mix = terms.concat(RW.convTerms.filter((x) => terms.indexOf(x) < 0)).slice(0, 14); mix.forEach((t) => lat.addEntity(t, terms.indexOf(t) >= 0 ? [tag1, tag2] : [tag1])); lat.buildLattice(); tl.newSyn += rwFold(lat); } catch (e) { /* quiet */ }
  terms.forEach((t) => { const i = RW.convTerms.indexOf(t); if (i >= 0) RW.convTerms.splice(i, 1); RW.convTerms.push(t); }); if (RW.convTerms.length > 12) RW.convTerms.splice(0, RW.convTerms.length - 12);
  try { terms.slice(0, 6).forEach((t) => trPush(TR.cargo.terms, t, 8)); if (AG.length) { remember(AG[RW.turn % AG.length], terms.slice(0, 5), 0.8); remember(AG[(RW.turn + 3) % AG.length], terms.slice(0, 5), 0.5); } } catch (e) { /* quiet */ }
  if (role === 'in') {
    try { terms.forEach((t) => { const e = Ledger.add('topic', t, '', 0.5, 'conversation'); }); } catch (e) { /* quiet */ }
    const f = rwParseFacts(text);
    f.aliases.forEach((a) => { try { const msg = ltAliasCmd(a[0] + '=' + a[1]); const ok = /^Clasped/.test(msg); tl.facts.push({ kind: 'alias', a: a[0], b: a[1], ok, msg }); if (ok) { tl.aliases++; const e1 = Ledger.add('phrase', a[0] + ' = ' + a[1] + ' (alias)', a[0] + ' is another word for ' + a[1], 2, 'conversation'); if (e1) { e1.speaker = PW.speaker; tl.ledger++; } } } catch (e) { /* quiet */ } });
    f.facts.forEach((x) => { try { const had = Ledger.idx.has('fact|' + x.subj.slice(0, 240)); const e = Ledger.add('fact', x.subj, x.text, 2, 'conversation'); if (e) { e.speaker = PW.speaker; if (!had) tl.ledger++; } const e2 = Ledger.add('phrase', x.text.slice(0, 200), x.text, 1, 'conversation'); if (e2) e2.speaker = PW.speaker; Ledger.save();
        const sN = rwTerms(x.subj, true).filter((w) => !STOP.has(w))[0], oN = rwTerms(x.obj, true).filter((w) => !STOP.has(w)).slice(0, 3); if (sN) { const a = cgNode(sN, 1.5, 'chat'); oN.forEach((o) => { const b = cgNode(o, 1, 'chat'); const had3 = CG.lk.has(a.id < b.id ? a.id + ':' + b.id : b.id + ':' + a.id); const l = cgLink(a, b, 2.5, false); if (l && !had3) tl.newLinks++; try { if (l) strSee(l, 'C', Date.now()); } catch (e3) { /* quiet */ } }); }
        tl.facts.push({ kind: 'fact', subj: x.subj, rel: x.rel, obj: x.obj, text: x.text }); } catch (e) { /* quiet */ } });
  }
  return { terms, nodes };
}
function rwBurst() { /* a small burst of engine ticks so the train, strings, loops, lattice and knowledge pick the turn up */
  const t0 = performance.now(); let n = 0;
  for (let i = 0; i < 10; i++) { try { TR.at = Date.now() - 1e5; trTick(); n++; } catch (e) { /* quiet */ } }
  try { for (let i = 0; i < 3; i++) strTick(); } catch (e) { /* quiet */ } try { for (let i = 0; i < 5; i++) lpTick(); } catch (e) { /* quiet */ }
  try { for (let i = 0; i < 4; i++) knTick(); } catch (e) { /* quiet */ } try { LT.at = 0; ltTick(); } catch (e) { /* quiet */ } try { CMP.lastDetect = 0; cmpDetect(); } catch (e) { /* quiet */ } try { ixStep(performance.now()); } catch (e) { /* quiet */ }
  return Math.round(performance.now() - t0);
}
/* ---------- feedback: frame weights learn keep-if-better ---------- */
function rwReward(frames, d, why) { if (!frames || !frames.length) return; frames.forEach((f) => { const o = RW.fw[f] == null ? 1 : RW.fw[f]; RW.fw[f] = clamp(o + d, 0.3, 3); }); (RW.tl && (RW.tl.fw = RW.tl.fw || [])).push(why + ' ' + (d > 0 ? '+' : '') + d + ' on ' + frames.join(', ')); rwSave(); }
function rwFeedback(text, terms) { /* what the speaker does next says whether the last reply landed */
  const L = RW.last; if (!L) return; const l = text.toLowerCase().trim();
  if (/^(no\b|nope|wrong|that'?s (not|wrong)|not what i|incorrect|that isn'?t|you'?re (wrong|just))/.test(l) || /\b(echoing|repeating) (me|myself)\b/.test(l) && /\b(you|are)\b/.test(l) && false) return rwReward(L.frames, -0.4, 'corrected');
  const prev = RW.mem.length ? RW.mem[RW.mem.length - 1] : null; if (prev && prev.text && jaccard(content(tokenize(text)), content(tokenize(prev.text))) >= 0.8) return rwReward(L.frames, -0.3, 'repeated question');
  const fol = /^(which|tell me more|more|why|how so|go on|and\b|what else|such as|for example|who|where|really)/.test(l) || terms.some((t) => L.entityTerms && L.entityTerms.has(t));
  if (fol) rwReward(L.frames, 0.25, 'followed up');
}
RW.vote = function (turn, d) { const m = RW.mem.find((x) => x.turn === turn); if (m && m.frames) { RW.tl = RW.tl || { newWords: [], newLinks: 0, newStrings: 0, newSyn: 0, ledger: 0, aliases: 0, facts: [] }; rwReward(m.frames, d, d > 0 ? 'thumbs up' : 'thumbs down'); } };

/* ---------- mimicry: babble built from learned sequences (repeated n-grams gain weight on repetition) ---------- */
RW.bab = { uni: new Map(), bi: new Map(), tri: new Map(), seqs: [], last: 0, who: '' };
const rwRaw = (text) => tokenize(String(text)).map((w) => w.replace(/^['-]+|['-]+$/g, '')).filter((w) => w.length >= 2 && /^[a-z]/.test(w));
function rwIsBabble(text) {
  const t = String(text).trim(); if (/\?\s*$/.test(t) || /^\//.test(t)) return false; const toks = rwRaw(t); if (toks.length < 2 || toks.length > 14) return false; if (rwParseFacts(t).facts.length || rwParseFacts(t).aliases.length) return false;
  const cnt = toks.filter((w) => !STOP.has(w) && !RWSTOP.has(w) && (RW.bab.uni.has(w) || !CG.map.has(w))).length; const rep = toks.length > new Set(toks).size || toks.some((w) => RW.bab.uni.has(w));
  return cnt / toks.length >= 0.6 && (rep || cnt === toks.length);
}
function rwBabLearn(text, speaker) { const B = RW.bab, toks = rwRaw(text); if (!B.who) B.who = speaker;
  toks.forEach((w, i) => { B.uni.set(w, (B.uni.get(w) || 0) + 1); if (i > 0) { const k = toks[i - 1] + ' ' + w; B.bi.set(k, (B.bi.get(k) || 0) + 1); } if (i > 1) { const k = toks[i - 2] + ' ' + toks[i - 1] + ' ' + w; B.tri.set(k, (B.tri.get(k) || 0) + 1); } });
  B.seqs.push(toks); if (B.seqs.length > 12) B.seqs.shift(); B.last = RW.turn; }
function rwBabWalk(start, len) { const B = RW.bab, out = [start]; for (let i = 1; i < len; i++) { const last = out[out.length - 1], nx = []; B.bi.forEach((n, k) => { const [a, b] = k.split(' '); if (a === last) nx.push([b, Math.pow(n, 1.5)]); }); if (!nx.length) break; const tot = nx.reduce((x, y) => x + y[1], 0); let r = Math.random() * tot, pick = nx[0][0]; for (const q of nx) { r -= q[1]; if (r <= 0) { pick = q[0]; break; } } out.push(pick); } return out; }
function rwBabStart(toks) { const B = RW.bab, known = toks.filter((w) => B.uni.has(w)); const pool = (known.length ? known : [...B.uni.keys()]).map((w) => [w, B.uni.get(w) || 1]); const tot = pool.reduce((x, y) => x + y[1], 0); let r = Math.random() * tot; for (const q of pool) { r -= q[1]; if (r <= 0) return q[0]; } return pool[0] ? pool[0][0] : 'kraa'; }
function rwBabble(text) { const B = RW.bab, toks = rwRaw(text), heard = toks.slice();
  const fr = [
    ['bb1', () => { const top = [...B.tri].sort((a, b) => b[1] - a[1])[0]; const s = top && top[1] >= 2 && Math.random() < 0.6 ? top[0].split(' ') : heard; return s.join(' ') + '.'; }],
    ['bb2', () => { const w = rwBabWalk(rwBabStart(heard), 3 + Math.floor(Math.random() * 3)); return w.length >= 2 ? w.join(' ') + '.' : ''; }],
    ['bb3', () => { const w = heard.slice(0, 2); const x = rwBabWalk(w[w.length - 1] || rwBabStart(heard), 4); return w.slice(0, -1).concat(x).join(' ') + '!'; }],
  ];
  let s = rwPick(fr, {}); if (!s) { const w = rwBabWalk(rwBabStart(heard), 3 + Math.floor(Math.random() * 4)); s = { id: 'bb2', text: w.join(' ') + '.' }; } return s; }
function rwBabTop() { const B = RW.bab; const top = [...B.bi].sort((a, b) => b[1] - a[1])[0]; return top; }

/* ---------- debate: agree / disagree / challenge, answered from the engine's own evidence (keep-if-better on link and frame weights) ---------- */
RW.st = { rounds: new Map(), used: new Map(), log: [] };
function rwStanceCue(text) { const l = String(text).trim().toLowerCase();
  if (/^(prove (it|that)|why should i believe|how do you know|what'?s your (evidence|proof|source)|show me (the )?(evidence|proof)|where does that come from|are you sure|what evidence|can you back (that|it) up|cite)/.test(l)) return 'challenge';
  if (/\b(i (still |really |just )?disagree|still disagree|i don'?t (think|believe|buy)|that'?s (not true|wrong|false|not right)|(isn'?t|aren'?t|not|never) (really )?(connected|related|linked|tied|the same)|you'?re wrong|no,? (they|it|that)\b|that doesn'?t follow|i doubt)/.test(l)) return 'disagree';
  if (/^(i agree|you'?re right|that makes sense|exactly|good point|fair (point|enough)|true\b|i think you'?re right)/.test(l)) return 'agree';
  if (/\b(is|are)\s+(really\s+)?(connected|related|linked|tied)\b|\b(causes?|drives?|depends? on|belongs? with)\b|\bconnects?\b|\bi (think|believe|claim|say)\b.*\b(and|to|with)\b/.test(l) && !/\?\s*$/.test(l)) return 'claim';
  return null; }
function rwPairOf(m) { if (!m) return null; const a = m.args || {}; if (m.type === 'str' && a.ta) return [a.ta, a.tb]; if (m.type === 'nb' && a.xt && a.nb && a.nb[0]) return [a.xt, a.nb[0][0]]; if (m.type === 'loop' && a.keys && a.keys.length > 1) return [String(a.keys[0]), String(a.keys[1])]; if (m.type === 'syn' && a.ida) { const x = LT.nodes.get(a.ida), y = LT.nodes.get(a.idb); if (x && y) return [[...x.labels][0], [...y.labels][0]]; } if (m.type === 'kn' && a.it && a.it.tm.length > 1) return [a.it.tm[0], a.it.tm[1]]; return null; }
function rwEv(ta, tb) { /* everything the engine holds that bears on "A and B are connected" */
  const A = rwNode(ta), B = rwNode(tb), parts = [], ev = { parts, score: 0, link: null, A, B, ta, tb }; if (!A || !B) return ev;
  const k = A.id < B.id ? A.id + ':' + B.id : B.id + ':' + A.id, l = CG.lk.get(k); const nA = rwLab(A), nB = rwLab(B); ev.link = l || null;
  if (l) { parts.push({ id: 'link', s: l.w >= 2 ? 1 : 0.4, text: 'my concept graph links ' + nA + ' and ' + nB + ' at weight ' + l.w.toFixed(1) }); const st = STR.map.get('C:' + l.k); if (st) parts.push({ id: 'str', s: st.n >= 3 ? 1.5 : 0.5, text: 'the string between them has fired ' + st.n + ' time' + (st.n === 1 ? '' : 's') + ' (energy ' + st.e.toFixed(1) + ')' }); }
  const ia = ltGetConceptId(ta), ib = ltGetConceptId(tb); let sy = null; LT.syn.forEach((e) => { if ((e.a === ia && e.b === ib) || (e.a === ib && e.b === ia)) sy = e; }); if (sy) parts.push({ id: 'syn', s: sy.s >= 4 ? 1 : 0.4, text: 'my lattice binds them with a synapse of strength ' + Math.round(sy.s) + ' across ' + sy.ctx.size + ' context' + (sy.ctx.size === 1 ? '' : 's') + ' (' + rwList([...sy.ctx].slice(0, 3).map(ltMemName)) + ')' });
  let lc = 0, lex = null; const la = new Set([ta, tb, nA.toLowerCase(), nB.toLowerCase()]); for (const lp of LP.map.values()) { if (lp.sp !== 'c') continue; const ks = lp.keys.map((x) => String(x).toLowerCase()); if ((ks.includes(ta) || ks.includes(nA.toLowerCase())) && (ks.includes(tb) || ks.includes(nB.toLowerCase()))) { lc += lp.seen; if (!lex) lex = lp; } } if (lex) parts.push({ id: 'loop', s: 1.5, text: 'both sit in a loop (' + lpNames(lex).join(' → ') + ') found ' + lc + ' time' + (lc === 1 ? '' : 's') });
  const ka = KN.ti.get(ta) || new Set(), kb = KN.ti.get(tb) || new Set(), both = [...ka].filter((i) => kb.has(i)).map((i) => KN.byId.get(i)).filter(Boolean); if (both.length) parts.push({ id: 'kn', s: 1, text: 'my ' + both[0].by + ' agent derived ' + rwQ(both[0].n) + ' from material touching both' + (both.length > 1 ? ' (and ' + (both.length - 1) + ' more)' : '') });
  try { const hs = HOP.docs.filter((d) => d.low.includes(ta) && d.low.includes(tb)).slice(0, 1); if (hs.length) parts.push({ id: 'hop', s: 1, text: 'the reading notes (' + hs[0].title + ') say: ' + rwQ(clip(hs[0].text, 220)) }); } catch (e) { /* quiet */ }
  const nbA = new Map(rwNb(A)), via = rwNb(B).filter((x) => nbA.has(x[0])).sort((x, y) => Math.min(y[1], nbA.get(y[0])) - Math.min(x[1], nbA.get(x[0])))[0]; if (via && !l) parts.push({ id: 'via', s: 0.5, text: 'they are not linked directly, but both touch ' + via[0] });
  ev.score = parts.reduce((x, p) => x + p.s, 0); return ev; }
function rwStancePair(terms, F) { if (terms.length >= 2) return [terms[0], terms[1]]; let pair = null; if (F) { pair = rwPairOf(F.main); if (!pair && F.focus && F.focus.filter((t) => rwNode(t)).length >= 2) pair = F.focus.filter((t) => rwNode(t)).slice(0, 2); } return pair; }
function rwStanceWrite(kind, l, terms, F) {
  const speaker = PW.speaker || 'you'; const pair = rwStancePair(terms, F);
  const out = [], frames = []; const say = (id, t) => { out.push(t); frames.push(id); };
  if (!pair) { if (F && F.main && F.main.type === 'hop' && (kind === 'challenge' || kind === 'disagree')) { const d = F.main.args.d; say('sc1', 'It rests on one stored note (' + d.title + '), quoted as stored: ' + rwQ(clip(d.text, 300)) + '. I hold nothing else on it.'); return { out, frames, focus: [], kind: kind + ':note' }; } return null; }
  const key = [pair[0], pair[1]].sort().join('|'); const ev = (RW.evPre && RW.evPre.key === key) ? RW.evPre.ev : rwEv(pair[0], pair[1]); const nm = (ev.A ? rwLab(ev.A) : pair[0]) + ' and ' + (ev.B ? rwLab(ev.B) : pair[1]);
  const rounds = (RW.st.rounds.get(key) || 0); const used = RW.st.used.get(key) || new Set(); RW.st.used.set(key, used); const strong = ev.score >= 2;
  const lbl = ' [' + nm + ': evidence score ' + ev.score.toFixed(1) + ', ' + ev.parts.length + ' piece' + (ev.parts.length === 1 ? '' : 's') + ']'; let verdict = '';
  const bump = (d) => { if (ev.link) { const o = ev.link.w; ev.link.w = clamp(o + d, 0.1, 12); return o.toFixed(1) + '→' + ev.link.w.toFixed(1); } return 'no link'; };
  if (kind === 'claim') {
    if (strong) { say('sa1', 'I can back that: ' + ev.parts.slice(0, 3).map((p) => p.text).join('; ') + '.'); verdict = 'supported'; ev.parts.slice(0, 3).forEach((p) => used.add(p.id)); }
    else if (ev.parts.length) { say('sa2', 'I only have thin support for that: ' + ev.parts.map((p) => p.text).join('; ') + '.'); verdict = 'thin'; }
    else say('sa3', rwFreeWalk(nm)), verdict = 'none';
  } else if (kind === 'challenge') {
    if (ev.parts.length) { say('sc2', 'Here is what I hold on ' + nm + ': ' + ev.parts.slice(0, 4).map((p) => p.text).join('; ') + '. That is co-occurrence in my data, not proof of cause.'); ev.parts.forEach((p) => used.add(p.id)); verdict = strong ? 'cited(strong)' : 'cited(thin)'; }
    else say('sc3', rwFreeWalk(nm)), verdict = 'none';
  } else if (kind === 'disagree') {
    RW.st.rounds.set(key, rounds + 1);
    if (!ev.parts.length) { say('sd0', 'I have nothing connecting ' + nm + ' either, so on this point I agree with you.'); verdict = 'agreed(no evidence)'; }
    else if (!strong) { const w = ev.link ? bump(-ev.link.w * 0.5) : 'no direct link'; say('sd1', 'You may be right: what I hold on ' + nm + ' is thin (' + ev.parts.map((p) => p.text).join('; ') + '). That is too little to defend, so I\u2019m weakening the link (' + w + ').'); verdict = 'conceded; link ' + w; frames.length && F && rwReward(F.frames, -0.3, 'conceded'); }
    else { const fresh = ev.parts.filter((p) => !used.has(p.id)); if (fresh.length) { const p = fresh[0]; used.add(p.id); say(rounds ? 'sd3' : 'sd2', (rounds ? 'Another piece: ' : 'I\u2019m keeping it, because ') + p.text + '.'); verdict = 'held (cited ' + p.id + ')'; } else { say('sd4', 'That is all the evidence I hold (' + ev.parts.length + ' pieces, already given).'); verdict = 'held (no new evidence to cite)'; } }
  } else if (kind === 'agree') {
    const w = bump(0.3); say('sg1', 'Noted' + (ev.parts.length ? ' — I\u2019ll weight ' + nm + ' a little higher (' + w + ').' : '; I have no stored link for ' + nm + ' to strengthen.')); verdict = 'agreed; link ' + w; F && rwReward(F.frames, 0.25, 'agreed with');
  }
  try { if (ev.link && kind !== 'agree' && /held|cited|supported/.test(verdict)) strSee(ev.link, 'C', Date.now()); } catch (e) { /* quiet */ }
  const note = 'stance ' + kind + ' → ' + verdict + lbl; (RW.tl && (RW.tl.fw = RW.tl.fw || [])).push(note); RW.st.log.push({ turn: RW.turn, note });
  return { out, frames, focus: [pair[0], pair[1]], kind: kind + ':' + verdict };
}

/* ---------- guess by analogy: when the question's words are unknown, reason from what is held (labelled as a guess, never as fact) ---------- */
const RWPROBE = ['pressure', 'heat', 'energy', 'threshold', 'buffer', 'build', 'release', 'trigger', 'tension', 'stress', 'gate', 'flow', 'rupture', 'overflow', 'fracture', 'charge'];
const rwTri = (w) => { const s = '  ' + w + ' ', o = new Set(); for (let i = 0; i + 3 <= s.length; i++) o.add(s.slice(i, i + 3)); return o; };
function rwUnknown(terms) { return terms.filter((t) => !rwNode(t) && !LT.nodes.has(ltGetConceptId(t)) && !KN.ti.has(t) && !RW.bab.uni.has(t) && !(() => { try { return hopSearch(t, 1).length > 0; } catch (e) { return false; } })()); }
function rwGuess(U, text) {
  const items = [], parts = []; const causal = /\b(what makes|what causes|why do|why does|how do|how does|what happens)\b/i.test(text);
  /* 1. letter kinship with held concepts */
  U.slice(0, 3).forEach((t) => { const A = rwTri(t); let best = null, bs = 0; CG.list.forEach((n) => { const nm = rwLab(n).toLowerCase(); if (nm.length < 4 || nm === t || /^(kn|emt)·/.test(nm)) return; const B = rwTri(nm); let i = 0; A.forEach((x) => { if (B.has(x)) i++; }); const j = i / (A.size + B.size - i); if (j > bs) { bs = j; best = nm; } }); if (best && bs >= 0.3) { items.push({ name: best, how: 'looks like ' + rwQ(t) + ' by letters (' + bs.toFixed(2) + ' overlap)' }); parts.push(rwQ(t) + ' looks like ' + rwQ(best) + ' by letters, which I hold'); } });
  /* 2. held mechanism words and their live neighbours */
  const held = RWPROBE.map((p) => [p, rwNode(p)]).filter((x) => x[1]).sort((a, b) => b[1].ls.size - a[1].ls.size).slice(0, 3);
  if (held.length) { held.forEach(([p, n]) => { const nb = rwNb(n).slice(0, 3).map((x) => x[0]); items.push({ name: p, how: 'a concept I hold with ' + n.ls.size + ' links' + (nb.length ? ' (beside ' + rwList(nb) + ')' : '') }); }); parts.push('I hold ' + rwList(held.map((x) => rwQ(x[0]))) + ' as concepts'); }
  /* 3. my own mechanism, from live values */
  if (causal) { try { const e = S.energy, th = T.thr; if (Number.isFinite(e) && Number.isFinite(th)) { items.push({ name: 'my pipe and gate', how: 'energy ' + e.toFixed(2) + ' against a gate threshold of ' + th.toFixed(2) }); parts.push('in my own pipe, energy builds (' + e.toFixed(2) + ' right now) until it clears a gate threshold (' + th.toFixed(2) + ') and then fires — so if ' + rwList(U.slice(0, 2).map(rwQ)) + ' follow that pattern, something would build up until a limit and then release'); } } catch (e) { /* quiet */ } try { items.push({ name: 'strings', how: 'a string fires once its energy crosses ' + (+STR.th).toFixed(2) }); } catch (e) { /* quiet */ } }
  /* 4. a stored principle that generalises */
  let doc = null; try { const hs = hopSearch(RWPROBE.concat(['limit', 'accumulate', 'saturation']).join(' '), 6).filter((d) => /threshold|buffer|overflow|saturat|accumulat|release|pressure/i.test(d.text)); doc = hs[0] || null; } catch (e) { /* quiet */ }
  if (doc) { items.push({ name: doc.title, how: 'reading note, quoted as stored' }); parts.push('the closest principle in my reading notes (' + doc.title + ') says: ' + rwQ(clip(doc.text, 240))); }
  return { U, items, parts, doc };
}
/* ---------- the writer ---------- */
function rwGather(terms, text, qt) {
  const C = [], hitTerms = new Set(), tn = terms.length || 1; const tNodes = terms.map((t) => [t, rwNode(t)]);
  const add = (type, key, score, frames, args, items, entity) => C.push({ type, key, score, frames, args, items: items || [], entity: entity || [] });
  tNodes.forEach(([t, n]) => {
    if (RW.unk && RW.unk.indexOf(t) >= 0) return; /* a word that only arrived with this message is not something I held */
    const id = ltGetConceptId(t); const lg = LT.nodes.get(id); const labels = lg ? [...lg.labels] : [t]; let any = false;
    if (n) { any = true; const nb = rwNb(n); if (nb.length) add('nb', 'nb:' + rwLab(n), 3 + Math.min(3, nb.length / 6), RWF.nb, { x: rwLab(n), xt: n.t, nb, deg: n.ls.size, src: n.src }, nb.map((a) => a[0]), [t]); }
    if (lg && lg.labels.size > 1) { any = true; add('clasp', 'clasp:' + id, 4.5, RWF.clasp, { id, labels: [...lg.labels].slice(0, 5), t }, [...lg.labels], [t]); }
    let ss = 0; LT.syn.forEach((e) => { if ((e.a === id || e.b === id) && e.s >= 3) { ss++; if (ss > 40) return; } });
    const syns = []; LT.syn.forEach((e) => { if (e.a === id || e.b === id) syns.push(e); }); syns.sort((a, b) => b.s - a.s).slice(0, 2).forEach((e) => { any = true; const o = e.a === id ? e.b : e.a; add('syn', 'syn:' + e.key, 2.5 + Math.min(3, e.s / 10), RWF.syn, { a: ltName(id), b: ltName(o), ida: id, idb: o, n: e.ctx.size, ctx: [...e.ctx].slice(0, 3).map(ltMemName), s: e.s }, [ltName(o)], [t]); });
    if (n && CMP.list) { const cs = CMP.list.filter((c) => c && (c.m || []).indexOf(n) >= 0); cs.slice(0, 1).forEach((c) => { any = true; add('cmp', 'cmp:' + c.id, 2, RWF.cmp, { x: rwLab(n), label: c.label || c.name || 'group', size: c.size || (c.m || []).length }, [], [t]); }); }
    if (n) { try { const u = lyA(lyNode(n)), ly = lyGet(u); if (ly) add('layer', 'layer:' + t, 1, RWF.layer, { x: rwLab(n), no: LY.ls.indexOf(ly) + 1, name: ly.name || '' }, [], [t]); } catch (e) { /* quiet */ } }
    const labs = new Set(labels.map((x) => String(x).toLowerCase()).concat([t]));
    let ls = 0; for (const lp of LP.map.values()) { let hit = false; if (lp.sp === 'c') hit = lp.keys.some((k) => labs.has(String(k).toLowerCase())); else if (lp.sp === 'f' && t.length >= 4) hit = lp.keys.some((k) => String(k).toLowerCase().indexOf(t) >= 0); if (hit) { const nm = lpNames(lp); add('loop', 'loop:' + lp.k, 3 + Math.min(5, lp.seen / 3), RWF.loop, { names: nm, keys: lp.keys, seen: lp.seen, t }, nm, [t]); any = true; if (++ls >= 2) break; } }
    let sc = 0; const ss2 = []; for (const s of STR.arr) { if (s.kind === 'C' && s.l && s.l.a && s.terms && s.terms.some((x) => labs.has(x))) ss2.push(s); } ss2.sort((a, b) => b.e - a.e).slice(0, 2).forEach((s) => { any = true; add('str', 'str:' + s.k, 2 + Math.min(3, s.e), RWF.str, { a: rwLab(s.l.a), b: rwLab(s.l.b), ta: s.l.a.t, tb: s.l.b.t, n: s.n, e: s.e }, [rwLab(s.l.a), rwLab(s.l.b)], [t]); });
    const kid = KN.ti.get(t); if (kid) [...kid].map((i) => KN.byId.get(i)).filter(Boolean).sort((a, b) => b.c * b.g - a.c * a.g).slice(0, 2).forEach((it) => { any = true; add('kn', 'kn:' + it.id, 2 + it.c * 2 + Math.min(2, Math.log(1 + it.g)), RWF.kn, { it }, [it.n], [t]); });
    Ledger.d.entries.forEach((e) => { if (!e.val && e.type !== 'phrase') return; const k = String(e.key).toLowerCase(), v = String(e.val || '').toLowerCase(); if (!(k === t || k.split(/[^a-z0-9']+/).indexOf(t) >= 0 || (e.type !== 'topic' && v.split(/[^a-z0-9']+/).indexOf(t) >= 0))) return;
      if (e.type === 'fact' && e.src === 'conversation') { any = true; add('fact', 'fact:' + e.key, 12, RWF.fact, { e }, [e.key], [t]); }
      else if ((e.type === 'taught' || e.type === 'correction') && e.val) { any = true; add('fact', 'taught:' + e.key, 9, RWF.fact, { e }, [e.key], [t]); }
      else if (e.type === 'phrase' && e.src === 'conversation' && /\(alias\)$/.test(e.key)) { any = true; add('fact', 'fact:' + e.key, 11, RWF.fact, { e }, [e.key], [t]); }
      else if (e.type === 'phrase' && (e.src === 'voice' || e.src === 'caitlyn') && String(e.key).length >= 12 && String(e.key).length <= 220) { any = true; add('phrase', 'phrase:' + e.key, 2.2, RWF.phrase, { e }, [], [t]); } });
    if (RW.bab.uni.has(t)) { any = true; const nbs = n ? rwNb(n) : []; const real = nbs.filter((x) => !RW.bab.uni.has(x[0]) && !RWSTOP.has(x[0])).slice(0, 4).map((x) => x[0]); add('babtok', 'babtok:' + t, 6, RWF.babtok, { t, n: RW.bab.uni.get(t), who: RW.bab.who || 'someone', real, sib: nbs.filter((x) => RW.bab.uni.has(x[0])).slice(0, 3).map((x) => x[0]) }, [], [t]); }
    if (any) hitTerms.add(t);
  });
  try { hopSearch(terms.join(' '), 4).forEach((d) => { add('hop', 'hop:' + d.title, Math.min(6, 1 + (d.s || 1) * 0.6), RWF.hop, { d }, [d.title], terms.filter((t) => d.low.includes(t))); }); } catch (e) { /* quiet */ }
  return { C, hitTerms };
}
const RWF = {
  nb: [['nb1', (a) => a.x + ' is tied to ' + rwList(a.nb.slice(0, 5).map((x) => x[0])) + ' — strongest first.'], ['nb2', (a) => 'Around ' + a.x + ' I hold ' + a.deg + ' links; the strongest run to ' + rwList(a.nb.slice(0, 4).map((x) => x[0])) + '.'], ['nb3', (a) => a.x + ' came in from ' + (a.src || 'the data') + ' and now sits next to ' + rwList(a.nb.slice(0, 3).map((x) => x[0])) + '.']],
  clasp: [['cl1', (a) => rwList(a.labels.slice(0, 4).map(rwQ)) + ' are clasped into one node in my lattice (' + a.id + ').'], ['cl2', (a) => 'My lattice treats ' + rwList(a.labels.slice(0, 3).map(rwQ)) + ' as one concept.']],
  syn: [['sy1', (a) => a.a + ' and ' + a.b + ' are bound together in ' + a.n + ' context' + (a.n > 1 ? 's' : '') + ': ' + rwList(a.ctx) + '.'], ['sy2', (a) => 'I keep ' + a.a + ' and ' + a.b + ' on one synapse (strength ' + Math.round(a.s) + ').']],
  cmp: [['cp1', (a) => a.x + ' sits inside the composite ' + rwQ(a.label) + ' with ' + a.size + ' members.']],
  layer: [['ly1', (a) => a.x + ' lives on layer ' + a.no + ' of ' + LY.ls.length + (a.name ? ' (' + a.name + ')' : '') + '.']],
  loop: [['lo1', (a) => { const n = a.names, f = n[0]; return 'I keep seeing ' + f + ' loop back to itself through ' + rwList(n.slice(1)) + (a.seen > 1 ? ' (found ' + a.seen + ' times).' : '.'); }], ['lo2', (a) => rwList(a.names) + ' close into a loop; I have traced it ' + a.seen + ' time' + (a.seen > 1 ? 's' : '') + '.']],
  str: [['st1', (a) => a.a + ' and ' + a.b + ' keep firing together (' + a.n + ' times).'], ['st2', (a) => 'The string between ' + a.a + ' and ' + a.b + ' has fired ' + a.n + ' times and holds energy ' + a.e.toFixed(1) + '.']],
  kn: [['kn1', (a) => 'My ' + a.it.by + ' agent derived ' + rwQ(a.it.n) + (a.it.pt && a.it.pt.length ? ' from ' + rwList(a.it.pt.slice(0, 2).map((q) => rwQ(clip(q, 60)))) : '') + ' (generation ' + a.it.g + ', confidence ' + a.it.c.toFixed(2) + ').'], ['kn2', (a) => 'From my derived knowledge: ' + clip(a.it.s || a.it.n, 330)]],
  fact: [['fa1', (a) => (a.e.speaker || 'You') + ' told me: ' + rwQ(a.e.val) + '.'], ['fa2', (a) => 'I have this stored' + (a.e.speaker ? ' from ' + a.e.speaker : '') + ': ' + rwQ(a.e.val) + '.']],
  phrase: [['ph1', (a) => 'A phrase of Caitlyn\u2019s in my ledger: ' + rwQ(clip(a.e.val || a.e.key, 220)) + '.'], ['ph2', (a) => 'My ledger holds her words: ' + rwQ(clip(a.e.val || a.e.key, 220)) + '.']],
  hop: [['ho1', (a) => 'From the reading notes (' + a.d.title + '): ' + clip(a.d.text, 300)], ['ho2', (a) => 'The Hopper library says this (speculative): ' + rwQ(clip(a.d.text, 280)) + ' — ' + a.d.title + '.']],
  babtok: [['bt1', (a) => rwQ(a.t) + ' is a sound I picked up from ' + a.who + ' — heard ' + a.n + ' time' + (a.n > 1 ? 's' : '') + (a.sib.length ? ', usually beside ' + rwList(a.sib) : '') + (a.real.length ? '; it has been linked to ' + rwList(a.real) + '.' : '; nothing grounded is attached to it yet.')], ['bt2', (a) => 'I only know ' + rwQ(a.t) + ' as something that was said to me (' + a.n + 'x)' + (a.real.length ? ', and it now sits next to ' + rwList(a.real) + '.' : ', with no meaning attached.')]],
  none: [['no1', (a) => a.x + ' sits beside ' + a.y + ' for me.'], ['no2', (a) => 'I\u2019ve taken ' + a.x + ' in as new, next to ' + a.y + '.']],
};
function rwNearest(terms) { let best = null, bs = 0; const labels = CG.list.filter((n) => n && n.w > 2).sort((a, b) => b.w - a.w).slice(0, 300); terms.forEach((t) => labels.forEach((n) => { const nm = rwLab(n).toLowerCase(); let s = 0; if (nm.indexOf(t.slice(0, 4)) === 0 || t.indexOf(nm.slice(0, 4)) === 0) s = 2; else { const h = Y0(t, nm); if (h && h.related) s = h.family ? 1.5 : 1; } if (s > bs) { bs = s; best = rwLab(n); } })); if (best) return best; const s = STR.arr.filter((x) => x.kind === 'C' && x.l && x.l.a).sort((a, b) => b.e - a.e)[0]; return s ? rwLab(s.l.a) + ' — ' + rwLab(s.l.b) : (CG.list[0] ? rwLab(CG.list[0]) : 'nothing yet'); }
function rwPick(frames, args) { const pool = frames.map(([id, fn]) => ({ id, fn, w: Math.max(0.05, RW.fw[id] == null ? 1 : RW.fw[id]) })); for (let tries = 0; tries < frames.length; tries++) { const tot = pool.reduce((s, p) => s + p.w, 0); let r = Math.random() * tot, p = pool[0]; for (const q of pool) { r -= q.w; if (r <= 0) { p = q; break; } } let txt = ''; try { txt = p.fn(args); } catch (e) { txt = ''; } if (txt) return { id: p.id, text: txt }; pool.splice(pool.indexOf(p), 1); if (!pool.length) break; } return null; }
function rwFreeWalk(text) { /* never empty: a raw walk through the graph, then n-grams, then the strongest held concepts, then the words themselves */
  const raw = String(text || '').trim(); let terms = [];
  try { terms = rwTerms(raw) || []; } catch (e) { terms = []; }
  if (!terms.length) { try { terms = rwRaw(raw) || []; } catch (e) { terms = []; } }
  if (!terms.length) terms = raw.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
  const parts = [];
  terms.slice(0, 6).forEach((t) => { try { const n = rwNode(t); if (n) { const nb = rwNb(n).slice(0, 4).map((x) => x[0]); if (nb.length) parts.push(rwLab(n) + ' \u2192 ' + rwList(nb) + '.'); } } catch (e) { /* quiet */ } });
  if (!parts.length) { try { const w = rwBabWalk(terms[0] || '', 4); if (w && w.length >= 2) parts.push(w.join(' ') + '.'); } catch (e) { /* quiet */ } }
  if (!parts.length) { try { const nm = CG.list.slice().sort((a, b) => (b.w || 0) - (a.w || 0)).slice(0, 4).map(rwLab); if (nm.length) parts.push((terms.slice(0, 3).join(' ') || 'that') + ' \u2026 ' + nm.join(', ') + '.'); } catch (e) { /* quiet */ } }
  if (!parts.length) parts.push(terms.slice(0, 6).join(' ') || raw || '\u2026');
  return parts.join(' ');
}
const rwSelf = [
  ['se1', () => 'I\u2019m the engine behind Oroboro World, running with no language model: I hold ' + CG.list.length + ' concepts joined by ' + CG.llist.length + ' links, ' + STR.map.size + ' strings, ' + LY.ls.length + ' layers and ' + LT.nodes.size + ' lattice nodes.'],
  ['se2', () => 'A train of ' + TRC.length + ' cars carries my work around (' + TRC.map((c) => c.n).join(', ') + '); it is on hop ' + (TR.hops || 0) + ', in the ' + TRC[TR.i].n + ' car.'],
  ['se3', () => 'Seven agents (' + AG.map((a) => a.name).join(', ') + ') read ' + (W.F || 0) + ' of Caitlyn\u2019s files and the Hopper library; they have derived ' + KN.list.length + ' knowledge items so far.'],
  ['se4', () => 'I answer by finding what I hold that relates to your words and writing it back. I don\u2019t generate anything beyond what is stored.'],
];
function rwSection(qt, terms) { /* what / learned / loops / strings / patterns / clasps, built from live engine state */
  const out = [];
  const L = () => { LP.pat.slice(0, 3).forEach((g, i) => { const nm = lpNames(g.rep); out.push({ type: 'loop', key: 'loopsec:' + g.sig, score: 9 - i, frames: RWF.loop, args: { names: nm, keys: g.rep.keys, seen: g.seen }, items: nm, entity: [] }); }); };
  const S = () => { STR.arr.filter((x) => x.kind === 'C' && x.l && x.l.a).sort((a, b) => b.e - a.e).slice(0, 3).forEach((s, i) => out.push({ type: 'str', key: 'strsec:' + s.k, score: 9 - i, frames: RWF.str, args: { a: rwLab(s.l.a), b: rwLab(s.l.b), ta: s.l.a.t, tb: s.l.b.t, n: s.n, e: s.e }, items: [rwLab(s.l.a), rwLab(s.l.b)], entity: [] })); };
  const K = (n) => { KN.list.slice().sort((a, b) => b.t - a.t).slice(0, n).forEach((it, i) => out.push({ type: 'kn', key: 'knsec:' + it.id, score: 8 - i, frames: RWF.kn, args: { it }, items: [it.n], entity: [] })); };
  const Cl = () => { [...LT.multi].map((id) => LT.nodes.get(id)).filter(Boolean).sort((a, b) => b.labels.size - a.labels.size).slice(0, 2).forEach((g, i) => out.push({ type: 'clasp', key: 'clsec:' + g.id, score: 8 - i, frames: RWF.clasp, args: { id: g.id, labels: [...g.labels].slice(0, 5) }, items: [...g.labels], entity: [] })); };
  const F = () => { Ledger.d.entries.filter((e) => e.type === 'fact' && e.src === 'conversation').slice(-3).forEach((e) => out.push({ type: 'fact', key: 'fact:' + e.key, score: 11, frames: RWF.fact, args: { e }, items: [e.key], entity: [] })); };
  if (qt === 'learned') { F(); K(2); S(); L(); } else if (qt === 'loops') L(); else if (qt === 'strings') S(); else if (qt === 'patterns') { L(); K(1); Cl(); } else if (qt === 'clasps') { Cl(); out.push({ type: 'syn', key: 'sec:lat', score: 6, frames: [['la1', () => 'My lattice holds ' + LT.nodes.size + ' nodes, ' + LT.multi.size + ' of them clasped, bound by ' + LT.syn.size + ' synapses across ' + LT.mem.size + ' membranes.']], args: {}, items: [], entity: [] }); }
  return out;
}
function rwQType(text) {
  const l = text.toLowerCase().trim(), w = l.split(/\s+/).length;
  if (/(do|can|are|will) you\b.*\b(understand|echo|echoing|repeat|repeating|parrot)\b|\b(echoing|repeating) me\b|understand anything/.test(l)) return 'understand';
  if (/(what|who) (are|is) (you|oroboro)\b|who are you|about yourself|describe yourself|what do you do\b/.test(l)) return 'self';
  if (/what (have|did|has) you (learned|learnt|learn)|what do you know\b(?! about)|what('?s| have) you (picked up|been learning)|what you('ve| have) learned/.test(l)) return 'learned';
  if (/\bloops?\b/.test(l) && /\?|what|which|see|show/.test(l)) return 'loops';
  if (/\bstrings?\b/.test(l) && /\?|what|which|see|show/.test(l)) return 'strings';
  if (/\bpatterns?\b/.test(l) && /\?|what|which|see|show/.test(l)) return 'patterns';
  if (/\b(clasps?|clasped|lattice|aliases|synonyms?)\b/.test(l) && /\?|what|which|see|show/.test(l)) return 'clasps';
  if (/^(why|how come|how so|what makes you say|why did you)\b/.test(l)) return 'why';
  if (/^(which|what are they|name them|list them)\b|\b(which|name|list)\b.*\b(ones|neighbors?|those|them|they)\b/.test(l)) return 'which';
  if (/^(tell me more|more\b|go on|continue|what else|and\b|anything else|such as|for example|like what)/.test(l)) return 'more';
  if (/what do you think|how do you feel|your (view|opinion|thoughts)|do you (like|love|believe|feel)/.test(l)) return 'opinion';
  if (/^(what|who) (is|are|was|were|does)\b|\bmean(s|ing)?\b|tell me about|explain|define/.test(l)) return 'def';
  if (/\?\s*$/.test(l) || /^(what|who|why|how|when|where|which|do|does|did|can|could|is|are|will|would|should)\b/.test(l)) return 'q';
  return 'statement';
}
function rwWrite(text) {
  const speaker = PW.speaker || 'you', turn = RW.turn; let l = text.trim(); const lower = l.toLowerCase();
  const greet = /^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/.test(lower);
  const rest = greet ? l.replace(/^(hi|hello|hey|yo|good (morning|afternoon|evening))[\s,!.]*(this is [^.?!]+[.?!]?)?\s*/i, '').trim() : l;
  let qt = rwQType(rest || l); if (RW.isBab && qt === 'statement') qt = 'babble'; const terms = rwTerms(rest || l); const F = RW.last; const tl = RW.tl || {};
  let focusTerms = terms.slice(); let follow = false;
  const pron = /\b(it|that|those|these|them|they|you said|you mentioned|the first|the last)\b/i.test(l);
  if (F && (qt === 'which' || qt === 'more' || qt === 'why' || (pron && terms.filter((t) => rwNode(t) || LT.nodes.get(ltGetConceptId(t))).length === 0) || (!terms.length && qt !== 'statement'))) { follow = true; focusTerms = (F.focus && F.focus.length ? F.focus : F.terms || []).slice(); }
  const sentences = [], frames = [], items = [], entity = new Set(); const push = (s) => { if (!s) return false; sentences.push(s.text); frames.push(s.id); RW.usedText.push(s.text); if (RW.usedText.length > 80) RW.usedText.shift(); return true; };
  if (greet) push(rwPick([['gr1', () => 'Hello, ' + speaker + '.'], ['gr2', () => 'Hi ' + speaker + '.'], ['gr3', () => speaker + ' — hello.']], {}));
  /* teaching acknowledgements first */
  (tl.facts || []).forEach((f) => { if (f.kind === 'alias') push({ id: 'ta1', text: f.ok ? 'Clasped: ' + rwQ(f.a) + ' now counts as ' + rwQ(f.b) + ' in my lattice.' : f.msg }); else { const sN = rwTerms(f.subj, true)[0], nn = sN && rwNode(sN); push(rwPick([['tf1', (a) => 'Stored from ' + speaker + ': ' + rwQ(a.t) + '.' + (a.n ? ' ' + a.s + ' now has ' + a.n + ' links in my graph.' : '')], ['tf2', (a) => 'Taken in: ' + rwQ(a.t) + ' is in my ledger as something ' + speaker + ' told me.']], { t: f.text, s: sN || f.subj, n: nn ? nn.ls.size : 0 })); (focusTerms.indexOf(sN) < 0 && sN) && focusTerms.push(sN); } });
  if (tl.newWords && tl.newWords.length && (qt === 'statement' || (tl.facts || []).length)) push(rwPick([['nw1', (a) => 'New to me: ' + rwList(a.w.slice(0, 5)) + '.'], ['nw2', (a) => rwList(a.w.slice(0, 4)) + (a.w.length > 1 ? ' are' : ' is') + ' new concepts for my graph now.']], { w: tl.newWords }));
  /* the body */
  let stc = null; { const cue = RW.isBab ? null : rwStanceCue(rest || l); if (cue && qt !== 'self' && qt !== 'understand') { try { stc = rwStanceWrite(cue, l, terms, F); } catch (e) { RW.err = String(e && e.stack || e); } } }
  if (stc) { stc.out.forEach((t, i) => push({ id: stc.frames[i], text: t })); focusTerms = stc.focus.length ? stc.focus : focusTerms; RW.stanceNow = stc; }
  else if (qt === 'babble') { const b = rwBabble(l); push(b); rwRaw(l).forEach((x) => entity.add(x)); }
  else if (qt === 'understand') {
    push(rwPick([['un1', () => 'I match your words to what I hold and write it back; your last message touched ' + terms.filter((t) => rwNode(t)).length + ' concepts I already had' + (tl.newWords && tl.newWords.length ? ' and added ' + tl.newWords.length + ' new (' + rwList(tl.newWords.slice(0, 4)) + ')' : '') + '.'], ['un2', () => 'Every sentence I write comes from my graph (' + CG.list.length + ' concepts, ' + KN.list.length + ' derived items) matched to your words, not from a model of what you mean.']], {}));
    const g = rwGather(rwTerms(RW.mem.length ? RW.mem.slice(-3).map((m) => m.text).join(' ') : ''), text, 'q'); const c = g.C.sort((a, b) => b.score - a.score)[0]; if (c) { const s = rwPick(c.frames, c.args); if (s) { push(s); c.items.forEach((x) => items.push(x)); } }
  } else if (qt === 'self') {
    const pool = rwSelf.slice(); const n = 2 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < n && pool.length; i++) { const s = rwPick(pool.map(([id, fn]) => [id, fn]), {}); if (!s) break; push(s); const k = pool.findIndex((p) => p[0] === s.id); if (k >= 0) pool.splice(k, 1); }
  } else if (follow && qt === 'which' && RW.lastList && RW.lastList.items.length > RW.lastList.shown) {
    const rest = RW.lastList.items.slice(RW.lastList.shown, RW.lastList.shown + 10); push(rwPick([['wh1', () => 'The rest of ' + RW.lastList.label + '\u2019s links: ' + rwList(rest) + '.'], ['wh2', () => 'Beyond those, ' + RW.lastList.label + ' also touches ' + rwList(rest) + '.']], {})); RW.lastList.shown += rest.length; rest.forEach((x) => items.push(x)); RW.lastList.items.forEach((x) => entity.add(x));
  } else if (follow && qt === 'which' && RW.lastList) {
    push(rwPick([['wh3', () => 'That was all of them: ' + rwList(RW.lastList.items.slice(0, 12)) + '.']], {}));
  } else if (follow && qt === 'which' && F && F.items && F.items.length && !(RW.lastList && RW.lastList.items.length > 0 && F.main && F.main.type === 'nb')) {
    push(rwPick([['wh4', () => 'The ones I mean: ' + rwList(F.items.slice(0, 6)) + '.'], ['wh5', () => 'I was pointing at ' + rwList(F.items.slice(0, 6)) + '.']], {})); F.items.forEach((x) => items.push(x));
  } else if (follow && qt === 'why' && F && F.guess) {
    const g = F.guess; push({ id: 'gw1', text: 'Because ' + rwList(g.U.slice(0, 3).map(rwQ)) + ' is not in my data, so I reasoned only from these held items: ' + g.items.map((i) => i.name + ' (' + i.how + ')').join('; ') + '. None of them is about ' + rwList(g.U.slice(0, 2)) + '; the guess is the analogy and nothing more.' }); g.items.forEach((i) => items.push(i.name));
  } else if (follow && qt === 'why' && F && F.main) {
    const m = F.main; let s = null;
    if (m.type === 'kn') s = { id: 'wy1', text: 'Because my ' + m.args.it.by + ' agent found ' + rwList((m.args.it.pt || []).slice(0, 2).map((q) => rwQ(clip(q, 60)))) + ' sharing ' + rwList(m.args.it.tm.slice(0, 3)) + '.' };
    else if (m.type === 'str') s = { id: 'wy2', text: 'Because ' + m.args.a + ' and ' + m.args.b + ' have been linked and refreshed ' + m.args.n + ' times; each refresh is a firing.' };
    else if (m.type === 'nb') { const nd = rwNode(rwTerms(m.args.x, true)[0] || ''); s = { id: 'wy3', text: 'Because ' + m.args.x + ' entered my graph from ' + (m.args.src || 'the data') + ' and its links to ' + rwList(m.args.nb.slice(0, 3).map((x) => x[0])) + ' were reinforced (strongest weight ' + m.args.nb[0][1].toFixed(1) + ').' }; }
    else if (m.type === 'loop') s = { id: 'wy4', text: 'Because those nodes form a closed cycle in my links, and I have found the same cycle ' + (m.args.seen || 1) + ' time(s).' };
    else if (m.type === 'hop' || m.type === 'phrase' || m.type === 'fact') s = { id: 'wy5', text: 'Because it is stored text in my ' + (m.type === 'hop' ? 'Hopper library' : 'ledger') + ' that matched your words; I quote it as stored.' };
    else s = { id: 'wy6', text: 'Because ' + rwList(focusTerms.slice(0, 3)) + ' matched what I hold.' };
    push(s);
  } else {
    let cands = []; let hitTerms = new Set();
    if (['learned', 'loops', 'strings', 'patterns', 'clasps'].includes(qt)) cands = rwSection(qt, terms);
    const g = rwGather(focusTerms, text, qt); g.C.forEach((c) => cands.push(c)); hitTerms = g.hitTerms;
    cands.forEach((c) => { const rel = c.entity && c.entity.length ? 0.6 + 0.8 * (c.entity.filter((t) => focusTerms.indexOf(t) >= 0).length / (focusTerms.length || 1)) : 1; const used = RW.usedItems.get(c.key); c.eff = c.score * rel * ((qt === 'def' && (c.type === 'clasp' || c.type === 'fact' || c.type === 'babtok')) ? 2 : 1) * 1 * (follow ? 1.1 : 1); });
    cands.sort((a, b) => b.eff - a.eff);
    const want = (tl.facts && tl.facts.length) ? 0 : qt === 'more' ? 2 : 1 + (Math.random() < 0.65 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0) + (qt === 'opinion' || qt === 'learned' ? 1 : 0), usedTypes = new Set(); let made = 0;
    for (const c of cands) { const s = rwPick(c.frames, c.args); if (!s) continue; push(s); usedTypes.add(c.type); made++; RW.usedItems.set(c.key, turn); c.items.forEach((x) => items.push(x)); c.entity.forEach((x) => entity.add(x)); if (!F || !RW.main || made === 1) RW.main = c; if (c.type === 'nb') RW.lastList = { label: c.args.x, items: c.args.nb.map((a) => a[0]), shown: Math.min(5, c.args.nb.length) }; }
    let guessNow = null; if (!made && !follow && qt !== 'statement' && qt !== 'babble') { const U = (RW.unk || []).filter((t) => terms.indexOf(t) >= 0); if (U.length) { const g = rwGuess(U, text); if (g.parts.length) guessNow = g; } }
    if (guessNow) { push(rwPick([['gu1', (a) => rwList(a.U.slice(0, 3).map(rwQ)) + ' — by analogy to what I hold: ' + a.parts.join('; ') + '.'], ['gu2', (a) => 'Reading ' + rwList(a.U.slice(0, 3).map(rwQ)) + ' through what I hold: ' + a.parts.join('; ') + '.']], guessNow)); RW.guessNow = guessNow; guessNow.items.forEach((i) => items.push(i.name)); }
    else if (!made && !(tl.facts && tl.facts.length) && !(greet && !rest)) { const x = terms.slice(0, 2).join(' ') || rest.slice(0, 40) || 'that'; if (follow && F) push({ id: 'ev1', text: rwFreeWalk((F.focus || []).slice(0, 3).join(' ')) }); else push(rwPick(RWF.none, { x: rwQ(x), y: rwNearest(terms) })); }
    hitTerms.forEach((t) => entity.add(t));
  }
  if (!sentences.length) push({ id: 'ev2', text: rwFreeWalk(l) });
  RW.unprompted = null;
  try { const top = rwBabTop(); if (qt !== 'babble' && !stc && top) { const w = rwBabWalk(top[0].split(' ')[0], 3 + Math.floor(Math.random() * 2)); if (w.length >= 2) { const t = w.join(' ') + '.'; sentences.push(t); frames.push('bbu'); RW.unprompted = t; } } } catch (e) { /* quiet */ }
  const ent = new Set([...entity, ...focusTerms]); if (qt === 'babble') rwRaw(l).forEach((x) => ent.add(x)); if (RW.unprompted) rwRaw(RW.unprompted).forEach((x) => ent.add(x)); (RW.main && RW.main.entity || []).forEach((x) => ent.add(x));
  let out = sentences.join(' '); if (!out.trim()) out = rwFreeWalk(l);
  const med = COMPOSE.guard.test(l); if (med) out = 'Speculative modeling only. No clinical claims, no dosing advice, nothing here is medical guidance — for anything real, ask a clinician. ' + out;
  const rec = { guess: RW.guessNow || null, turn, speaker, text: l, qt, terms, focus: focusTerms, frames, items, entityTerms: ent, main: RW.main || null, reply: out };
  RW.guessNow = null; RW.last = rec; RW.mem.push(rec); if (RW.mem.length > 10) RW.mem.shift(); RW.main = null;
  return out;
}
composeReply = function (text) {
  const raw = String(text || ''); let out = '';
  try { out = rwWrite(raw); } catch (e) { RW.err = String(e && e.stack || e); }
  if (!out || !String(out).trim()) { try { out = rwFreeWalk(raw); } catch (e) { RW.err = String(e && e.stack || e); } if (out && COMPOSE.guard.test(raw)) out = 'Speculative modeling only. No clinical claims, no dosing advice, nothing here is medical guidance \u2014 for anything real, ask a clinician. ' + out; }
  if (!out || !String(out).trim()) out = raw.trim() || '\u2026';
  COMPOSE.lastSrc = 'engine'; try { boardFromEcho(out); } catch (e) { /* quiet */ }
  return { text: out, src: 'engine', id: 'compose' };
};
/* ---------- per-turn hooks used by the talk window ---------- */
RW.pre = function (text, speaker) { RW.turn++; RW.evPre = null; try { if (rwStanceCue(text)) { const pr = rwStancePair(rwTerms(text), RW.last); if (pr) RW.evPre = { key: [pr[0], pr[1]].sort().join('|'), ev: rwEv(pr[0], pr[1]) }; } } catch (e) { /* quiet */ } try { RW.unk = rwUnknown(rwTerms(text)); } catch (e) { RW.unk = []; } try { RW.isBab = rwIsBabble(text); if (RW.isBab) rwBabLearn(text, speaker || PW.speaker); } catch (e) { RW.isBab = false; } RW.tl = { newWords: [], newLinks: 0, newStrings: 0, newSyn: 0, ledger: 0, aliases: 0, facts: [], fw: [] }; RW.snap0 = rwSnap(); try { rwFeedback(text, rwTerms(text)); } catch (e) { /* quiet */ } try { rwFeed(text, 'in'); } catch (e) { RW.err = String(e && e.stack || e); } };
RW.out = function (text, o) { try { rwFeed(String(text || ''), 'out'); } catch (e) { RW.err = String(e && e.stack || e); } };
RW.post = function () { const ms = rwBurst(), s0 = RW.snap0 || rwSnap(), s1 = rwSnap(), tl = RW.tl || {}; const d = (k) => s1[k] - s0[k]; const sg = (n) => (n > 0 ? '+' + n : String(n));
  const line = 'learned this turn · direct: ' + (tl.newWords && tl.newWords.length ? '+' + tl.newWords.length + ' new words (' + tl.newWords.slice(0, 6).join(', ') + ')' : 'no new words') + ', +' + (tl.newLinks || 0) + ' links, +' + (tl.newStrings || 0) + ' strings, +' + (tl.newSyn || 0) + ' synapses, +' + (tl.ledger || 0) + ' ledger entries' + (tl.aliases ? ', ' + tl.aliases + ' alias' : '') + ((tl.fw && tl.fw.length) ? ' · frame weights: ' + tl.fw.join('; ') : '') + ' · net after ' + ms + ' ms of ticks: concepts ' + sg(d('concepts')) + ', links ' + sg(d('links')) + ', strings ' + sg(d('strings')) + ', ledger ' + sg(d('ledger')) + ', lattice nodes ' + sg(d('latticeNodes')) + ', synapses ' + sg(d('synapses')) + ', knowledge ' + sg(d('knowledge')) + ', loops ' + sg(d('loops')) + ', train hops ' + sg(d('hops'));
  RW.learnLog.push({ turn: RW.turn, direct: { newWords: tl.newWords, newLinks: tl.newLinks, newStrings: tl.newStrings, newSyn: tl.newSyn, ledger: tl.ledger, aliases: tl.aliases, facts: tl.facts, fw: tl.fw }, net: { concepts: d('concepts'), links: d('links'), strings: d('strings'), ledger: d('ledger'), latticeNodes: d('latticeNodes'), synapses: d('synapses'), knowledge: d('knowledge'), loops: d('loops'), hops: d('hops') }, ms });
  try { Ledger.save(true); } catch (e) { /* quiet */ } return line; };
/* natResolve override removed: every input takes the normal path and always gets a reply */
try { const c0 = command; command = async function (text) { try { const m = /^\/(echo|replywriter|rw)\b\s*(\w*)/i.exec(String(text || '').trim()); if (m) { const a = m[2].toLowerCase(); if (m[1].toLowerCase() === 'echo') { sys('The old echo template is removed; the engine reply writer always answers.'); } else { if (a === 'on') RW.on = true; else if (a === 'off') RW.on = false; sys('Reply writer: ' + (RW.on ? 'on' : 'off') + ' · turn ' + RW.turn + ' · frame weights: ' + (Object.keys(RW.fw).map((k) => k + ' ' + RW.fw[k].toFixed(2)).join(', ') || 'all 1.00 so far')); } return true; } } catch (e) { /* quiet */ } return c0.apply(this, arguments); }; } catch (e) { /* quiet */ }
RW.probe = (ws) => ws.map((w) => { const hop = HOP.docs.filter((d) => d.low.includes(w)).length, kn = KN.list.filter((i) => (i.n + ' ' + (i.s || '') + ' ' + i.tm.join(' ')).toLowerCase().includes(w)).length, led = Ledger.d.entries.filter((e) => (String(e.key) + ' ' + String(e.val || '')).toLowerCase().includes(w)).length, cg = CG.list.filter((n) => rwLab(n).toLowerCase().includes(w)).map(rwLab).slice(0, 5); return { w, cgExact: !!CG.map.get(w), cgContains: cg, lattice: LT.nodes.has(ltGetConceptId(w)), hopperDocsMentioning: hop, knowledgeItems: kn, ledgerEntries: led, aliasLabels: [...LT.nodes.values()].filter((g) => [...g.labels].some((l) => String(l).toLowerCase().includes(w))).length }; });
try { window.__rw = RW; } catch (e) { /* quiet */ }
/* GROWTH (additive): replies may add new words; coin a blend when nothing held fits; after a guess, look up the term on the existing Wikipedia/Wiktionary path. */
try {
  const rwHeld = (t) => { try { return !!(rwNode(t) || (typeof LT !== 'undefined' && LT.nodes && LT.nodes.has(ltGetConceptId(t)))); } catch (e) { return false; } };
  const rwBlend = (a, b) => {
    const n = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
    a = n(a); b = n(b); if (a.length < 3 || b.length < 3 || a === b) return '';
    const parts = [
      a.slice(0, Math.ceil(a.length / 2)) + b.slice(Math.floor(b.length / 2)),
      b.slice(0, Math.ceil(b.length / 2)) + a.slice(Math.floor(a.length / 2))
    ];
    for (let i = 0; i < parts.length; i++) {
      const w = parts[i];
      if (w.length >= 4 && w.length <= 16 && /[aeiouy]/.test(w) && w !== a && w !== b && !STOP.has(w) && !rwHeld(w) && !(typeof CG !== 'undefined' && CG.map && CG.map.has(w))) return w;
    }
    return '';
  };
  const rwRelatedHeld = (term) => {
    const out = [];
    try {
      const A = (typeof rwTri === 'function') ? rwTri(String(term || '').toLowerCase()) : new Set();
      CG.list.forEach((n) => {
        const nm = rwLab(n).toLowerCase();
        if (nm.length < 4 || nm === term || /^(kn|emt)·/.test(nm) || STOP.has(nm)) return;
        let j = 0;
        try {
          if (A && A.size && typeof rwTri === 'function') {
            const B = rwTri(nm); let i = 0; A.forEach((x) => { if (B.has(x)) i++; });
            j = i / ((A.size + B.size - i) || 1);
          }
        } catch (e) { /* quiet */ }
        const deg = (n.ls && n.ls.size) || 0;
        out.push([nm, j * 12 + Math.log(1 + deg), n]);
      });
    } catch (e) { /* quiet */ }
    out.sort((a, b) => b[1] - a[1]);
    const picked = [];
    for (let i = 0; i < out.length && picked.length < 2; i++) {
      if (picked.length === 0 || out[i][1] > 0 || picked.length < 2) picked.push(out[i]);
    }
    if (picked.length < 2) return [];
    return picked.slice(0, 2);
  };
  const rwCoinOnce = (text, out) => {
    try {
      const rec = RW.last;
      const focus = (rec && rec.focus && rec.focus.length) ? rec.focus : rwTerms(text);
      const unknown = (focus || []).filter((t) => t && !rwHeld(t));
      if (!unknown.length) return out;
      if (focus.some((t) => rwHeld(t))) return out;
      const term = unknown[0];
      RW.coins = RW.coins || new Set();
      if (RW.coins.has(term)) return out;
      const rel = rwRelatedHeld(term);
      if (rel.length < 2) return out;
      const word = rwBlend(rel[0][0], rel[1][0]);
      if (!word) return out;
      RW.coins.add(term); (RW.coined = RW.coined || []).push(word); (RW.coins2 = RW.coins2 || []).push(word);
      try {
        const n = cgNode(word, 1.6, 'chat');
        const a = cgNode(rel[0][0], 1, 'chat');
        const b = cgNode(rel[1][0], 1, 'chat');
        if (n && a) cgLink(n, a, 2, false);
        if (n && b) cgLink(n, b, 2, false);
        if (n && term) { const u = cgNode(term, 1.2, 'chat'); if (u) cgLink(n, u, 2, false); }
      } catch (e) { /* quiet */ }
      try { if (typeof ltAliasCmd === 'function') ltAliasCmd(term + '=' + word); } catch (e) { /* quiet */ }
      try { if (RW.tl && RW.tl.newWords && RW.tl.newWords.indexOf(word) < 0) RW.tl.newWords.push(word); } catch (e) { /* quiet */ }
      const line = 'I\'d call that “' + word + '”.';
      if (out && out.indexOf(word) >= 0) return out;
      out = (out ? out.replace(/\s*$/, '') + ' ' : '') + line;
      try { if (RW.last) RW.last.reply = out; } catch (e) { /* quiet */ }
      return out;
    } catch (e) { return out; }
  };
  const rwLookFollow = (msg) => {
    try {
      if (typeof addMsg === 'function') addMsg('t', msg, { src: 'engine' });
    } catch (e) { /* quiet */ }
    try { if (window.__co && typeof window.__co.line === 'function') window.__co.line('Oroboro', msg); } catch (e) { /* quiet */ }
    try { if (window.__mwChat && typeof window.__mwChat.line === 'function') window.__mwChat.line('Oroboro', msg); } catch (e) { /* quiet */ }
  };
  const rwLookAfter = (text, out) => {
    try {
      const g = RW.last && RW.last.guess;
      if (!g || !g.U || !g.U.length) return;
      if (typeof wqGet !== 'function' || (typeof wqOn === 'function' && !wqOn())) return;
      const terms = g.U.slice(0, 3);
      const turn = RW.turn;
      setTimeout(function () {
        (async function () {
          try {
            for (let i = 0; i < terms.length; i++) {
              const q = terms[i];
              let hits = [];
              try {
                const w = await wqGet('wikipedia', q);
                if (w && w.length) hits = hits.concat(w.map((r) => Object.assign({ via: 'Wikipedia' }, r)));
              } catch (e) { /* quiet */ }
              if (!hits.length) {
                try {
                  const d = await wqGet('wiktionary', q);
                  if (d && d.length) hits = hits.concat(d.map((r) => Object.assign({ via: 'Wiktionary' }, r)));
                } catch (e) { /* quiet */ }
              }
              if (!hits.length) continue;
              const top = hits[0];
              const extract = String((top && (top.x || top.extract || top.text)) || '');
              const url = String((top && (top.u || top.url)) || '');
              const title = String((top && (top.ti || top.title)) || q);
              const via = (top && top.via) || (String((top && top.s) || '').toLowerCase().indexOf('wiktionary') >= 0 ? 'Wiktionary' : 'Wikipedia');
              const nouns = [];
              try {
                content(tokenize(extract + ' ' + title)).forEach((w) => {
                  w = String(w || '').toLowerCase();
                  if (w.length < 3 || /^\d/.test(w) || STOP.has(w) || w === q || nouns.indexOf(w) >= 0) return;
                  nouns.push(w);
                });
              } catch (e) { /* quiet */ }
              const linked = nouns.filter((w) => rwHeld(w)).slice(0, 6);
              const use = linked.length ? linked : nouns.slice(0, 4);
              try {
                const qn = cgNode(q, 1.4, 'web');
                use.forEach((w) => { const n = cgNode(w, 1.2, 'web'); if (qn && n) cgLink(qn, n, 1.6, false); });
              } catch (e) { /* quiet */ }
              try {
                const note = extract.slice(0, 280) + (url ? ' Source: ' + via + ' ' + url : ' Source: ' + via);
                Ledger.add('fact', (q + ' — ' + title).slice(0, 200), note, 0.7, 'web:' + via.toLowerCase());
                Ledger.save();
              } catch (e) { /* quiet */ }
              const shown = use[0] || title;
              if (shown) rwLookFollow('Looked it up: the term is “' + shown + '” … (' + via + ')');
              break;
            }
          } catch (e) { /* quiet */ }
        })();
      }, 50);
    } catch (e) { /* quiet */ }
  };
  if (typeof rwWrite === 'function') {
    const _rwWrite = rwWrite;
    rwWrite = function (text) {
      let out = _rwWrite.apply(this, arguments);
      try { out = rwCoinOnce(text, out) || out; } catch (e) { /* quiet */ }
      /* guess-term lookups now run through the curiosity queue (below) */
      return out;
    };
  }
} catch (e) { /* quiet */ }
/* CURIOSITY (additive, build 44): the engine decides when to look something up. Triggers: (1) a term in what you say that it doesn't hold or holds weakly (<= 2 links);
   (2) a term it just coined; (3) a background loop that picks weakly-held or recently-coined concepts on its own. Same existing non-AI sources (Wikipedia, Wiktionary, Crossref,
   Open Library via wqGet), >= 1 s apart, no daily cap, silent on failure, outbound AI-host guard untouched. Results go through wqFeed (concepts, links, strings, ledger) and get a
   source-URL note in the ledger. */
try {
  try { if (typeof TGB !== 'undefined' && TGB && TGB.websearch === false) { try { tgSet('websearch', true); } catch (e) { /* quiet */ } } if (typeof WQ !== 'undefined') WQ.on = true; } catch (e) { /* quiet */ }
  const CUR = { q: [], at: new Map(), busy: false, timer: 0, lastBg: 0, n: 0 };
  RW.found = RW.found || [];
  const VIA = { wikipedia: 'Wikipedia', wiktionary: 'Wiktionary', crossref: 'Crossref', openlibrary: 'Open Library' };
  const curOk = () => { try { return typeof wqOn === 'function' && wqOn() && !document.hidden; } catch (e) { return false; } };
  const curWord = (t) => { try { return typeof wqWord === 'function' ? wqWord(t) : /^[a-z][a-z'-]{3,23}$/.test(t); } catch (e) { return false; } };
  /* attribution: every web fact in the ledger carries its source and URL */
  try {
    if (typeof wqFeed === 'function') {
      const _wqFeed = wqFeed;
      wqFeed = function (r, q) {
        const out = _wqFeed.apply(this, arguments);
        try { if (r && r.u) { const e = Ledger.idx.get('fact|' + (q + ' — ' + (r.ti || r.s)).slice(0, 200)); if (e && String(e.val).indexOf('Source:') < 0) { e.val = (String(e.val) + ' Source: ' + (VIA[r.s] || r.s) + ' ' + r.u).slice(0, 1200); Ledger.dirty = true; } } } catch (e) { /* quiet */ }
        return out;
      };
    }
  } catch (e) { /* quiet */ }
  const curHeld = (w) => { try { return !!(rwNode(w) || (LT.nodes && LT.nodes.has(ltGetConceptId(w)))); } catch (e) { return false; } };
  const curPump = (ms) => { try { if (CUR.timer || CUR.busy) return; CUR.timer = setTimeout(() => { CUR.timer = 0; curStep(); }, ms != null ? ms : Math.max(0, 1000 - (Date.now() - ((typeof WQ !== 'undefined' && WQ.lastReq) || 0))) + 50); } catch (e) { /* quiet */ } };
  const curAsk = (term, why, cb) => {
    try {
      const k = typeof wqKey === 'function' ? wqKey(term) : String(term || '').toLowerCase().trim();
      if (!k || !curWord(k)) return false;
      const last = CUR.at.get(k); if (last && Date.now() - last < 36e5) return false;
      CUR.at.set(k, Date.now()); CUR.q.push({ q: k, why, cb }); curPump(); return true;
    } catch (e) { return false; }
  };
  async function curStep() {
    if (!CUR.q.length || CUR.busy) return;
    if (!curOk() || WQ.busy) { curPump(3000); return; }
    const job = CUR.q.shift(); CUR.busy = true; WQ.busy = true;
    try {
      const k = job.q; let hit = wqCached(k), res = [];
      if (hit) res = hit.r || [];
      else {
        let rested = false, cut = false;
        for (const id of ['wikipedia', 'wiktionary', 'crossref', 'openlibrary']) {
          const wait = 1000 - (Date.now() - WQ.lastReq); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
          if (!curOk()) { cut = true; break; }
          const r = await wqGet(id, k); if (r === null) { rested = true; continue; }
          if (r.length) { res = r; break; }
        }
        if (cut && !res.length) { CUR.at.delete(k); CUR.q.unshift(job); return; }
        if (!rested || res.length) wqStore(k, res);
      }
      if (!res.length) return;
      res.forEach((r) => { try { wqFeed(r, k); } catch (e) { /* quiet */ } });
      const top = res[0]; const via = VIA[top.s] || top.s || 'the web'; const extract = String(top.x || ''); const url = String(top.u || '');
      let linked = [];
      try {
        const nouns = []; content(tokenize(extract + ' ' + (top.ti || ''))).forEach((w) => { w = String(w || '').toLowerCase(); if (w.length < 3 || /^\d/.test(w) || STOP.has(w) || w === k || nouns.indexOf(w) >= 0) return; nouns.push(w); });
        linked = nouns.filter((w) => curHeld(w)).slice(0, 6); const use = linked.length ? linked : nouns.slice(0, 4);
        const qn = cgNode(k, 1.4, 'web'); use.forEach((w) => { const n = cgNode(w, 1.2, 'web'); if (qn && n) cgLink(qn, n, 1.6, false); });
        linked = use;
      } catch (e) { /* quiet */ }
      const sent = (typeof wqSent === 'function' ? wqSent(extract, 1) : extract.slice(0, 200));
      const note = { term: k, via, url, text: sent, linked };
      try { Ledger.add('phrase', ('looked up ' + k).slice(0, 200), (sent + ' Source: ' + via + (url ? ' ' + url : '')).slice(0, 1200), 0.6, 'web:' + String(top.s || via).toLowerCase()); Ledger.save(); } catch (e) { /* quiet */ }
      CUR.n++;
      if (job.cb) { try { job.cb(note); } catch (e) { /* quiet */ } } else { RW.found.push(note); }
    } catch (e) { /* quiet */ } finally { CUR.busy = false; WQ.busy = false; try { if (WQ.q.length || WQ.low.length) wqPump(); } catch (e) { /* quiet */ } if (CUR.q.length) curPump(); }
  }
  const rwLookFollow = (msg) => {
    try { if (typeof addMsg === 'function') addMsg('t', msg, { src: 'engine' }); } catch (e) { /* quiet */ } /* the chat-only view mirrors addMsg itself */
    try { if (window.__mwChat && typeof window.__mwChat.line === 'function') window.__mwChat.line('Oroboro', msg); } catch (e) { /* quiet */ }
  };
  const lineOf = (n) => 'Looked it up: “' + n.term + '” — ' + clip(n.text || '', 200) + ' (' + n.via + ')' + (n.linked && n.linked.length ? '. It touches ' + n.linked.slice(0, 4).join(', ') + '.' : '.');
  /* trigger 1+2: in conversation, after each reply is written */
  if (typeof rwWrite === 'function') {
    const _rw2 = rwWrite;
    rwWrite = function (text) {
      let out = _rw2.apply(this, arguments);
      try {
        const terms = rwTerms(String(text || '')) || []; const unk = RW.unk || [];
        terms.forEach((t) => { try { const n = rwNode(t); const weak = !n || !n.ls || n.ls.size <= 2 || unk.indexOf(t) >= 0; if (weak) curAsk(t, 'talk', (note) => rwLookFollow(lineOf(note))); } catch (e) { /* quiet */ } });
      } catch (e) { /* quiet */ }
      try { const w = (RW.coined || []).slice(-1)[0]; if (w) { RW.coined = []; curAsk(w, 'coined', (note) => rwLookFollow(lineOf(note))); } } catch (e) { /* quiet */ }
      try { const f = RW.found.shift(); if (f) { out = (out ? String(out).replace(/\s*$/, '') + ' ' : '') + 'On my own I looked up “' + f.term + '”: ' + clip(f.text || '', 200) + ' (' + f.via + ')'; try { if (RW.last) RW.last.reply = out; } catch (e) { /* quiet */ } } } catch (e) { /* quiet */ }
      return out;
    };
  }
  /* trigger 3: the curiosity loop — light cadence (one pick per 20 s), weakly-held or recently coined concepts only */
  const curious = () => {
    try {
      if (!curOk() || WQ.busy || CUR.q.length || Date.now() - WQ.t0 < 25000 || Date.now() - CUR.lastBg < 20000) return;
      CUR.lastBg = Date.now();
      let pick = null;
      try { const co = RW.coins2 || []; while (co.length && !pick) { const w = co.shift(); if (curWord(w) && !CUR.at.has(w)) pick = w; } } catch (e) { /* quiet */ }
      if (!pick) {
        const L = CG.list, nL = L.length; if (!nL) return; const start = Math.floor(Math.random() * nL), cand = [];
        for (let i = 0; i < nL && cand.length < 24 && i < 1500; i++) {
          const n = L[(start + i) % nL]; if (!n || n.src === 'caitlyn') continue;
          const t = String(n.t || '').toLowerCase(); if (!curWord(t) || CUR.at.has(t) || (typeof WQ !== 'undefined' && WQ.asked.has(t))) continue;
          if ((n.ls ? n.ls.size : 0) > 2) continue;
          let fl = null; try { fl = W.ready && W.kwi.get(t); } catch (e) { fl = null; } if (fl && fl.length >= 2) continue; /* her own private vocabulary stays home */
          cand.push(t);
        }
        if (cand.length) pick = cand[Math.floor(Math.random() * cand.length)];
      }
      if (pick) curAsk(pick, 'curious', null);
    } catch (e) { /* quiet */ }
  };
  setInterval(curious, 20000);
  try { window.__rw.cur = CUR; } catch (e) { /* quiet */ }
} catch (e) { /* quiet */ }
