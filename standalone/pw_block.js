/* ==========================================================================
   STANDALONE TALK WINDOW (additive; this copy only, not the website)
   - No LLM: the Gemini call is neutralised, web lookups and repo scans are off, all data loads from ./data/.
   - A visible panel with a message list and an input box. It calls the page's own handle() so every reply
     comes from the engine already in this file (learned ledger, composeReply / oroEcho, hopper, own-work search,
     knowledge, commands). The world keeps running behind it.
   ========================================================================== */
try { ORO_SRC.length = 1; } catch (e) { /* quiet */ }
try { const f0 = window.fetch.bind(window); window.fetch = function (u, o) { try { const x = new URL(String(u && u.url || u), location.href); if (x.origin !== location.origin) return Promise.reject(new TypeError('standalone: network off')); } catch (e) { /* quiet */ } return f0(u, o); }; } catch (e) { /* quiet */ }
try { geminiReply = async function () { throw new Error('no LLM in this build'); }; composeHasGemini = function () { return false; }; } catch (e) { /* quiet */ }
try { wqGet = async function () { return null; }; } catch (e) { /* quiet */ }
const PW = { transcript: [], done: 0, busy: false, speaker: 'Pip Window', t0: Date.now() };
try { window.__pw = PW; } catch (e) { /* quiet */ }
(function pwBuild() {
  try {
    const st = document.createElement('style');
    st.textContent = '#pwPanel{position:fixed;z-index:2147483000;right:12px;bottom:12px;top:12px;width:min(430px,94vw);display:flex;flex-direction:column;background:rgba(10,5,22,.93);border:1px solid rgba(160,120,255,.45);border-radius:14px;color:#e8e6ff;font:13px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.6)}' +
      '#pwPanel header{padding:8px 12px;border-bottom:1px solid rgba(160,120,255,.25);display:flex;gap:8px;align-items:center;font:600 12px ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase}#pwPanel header span{flex:1}' +
      '#pwStat{padding:4px 12px;font:10.5px ui-monospace,Menlo,monospace;color:#9fe;border-bottom:1px solid rgba(160,120,255,.15);white-space:pre-wrap}' +
      '#pwLog{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}' +
      '#pwLog .m{max-width:92%;padding:7px 10px;border-radius:10px;white-space:pre-wrap;word-break:break-word}#pwLog .u{align-self:flex-end;background:#3b2a78}#pwLog .t{align-self:flex-start;background:#1c1838;border:1px solid rgba(0,212,255,.25)}#pwLog .s{align-self:flex-start;background:#15122b;color:#b9b4e6;font-size:12px}' +
      '#pwLog .w{font:10px ui-monospace,Menlo,monospace;color:#9a95c8;margin-bottom:2px}' +
      '#pwPanel form{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(160,120,255,.25)}#pwInp{flex:1;background:#0d0820;color:#fff;border:1px solid rgba(160,120,255,.4);border-radius:8px;padding:8px;font:14px inherit}#pwPanel button,#pwPanel select{background:#2a1d5c;color:#fff;border:1px solid rgba(160,120,255,.5);border-radius:8px;padding:6px 10px}';
    document.head.appendChild(st);
    const p = document.createElement('div'); p.id = 'pwPanel'; p.setAttribute('data-done', '0');
    p.innerHTML = '<header><span>Oroboro · talk window · no LLM</span><select id="pwWho"><option>Pip Window</option><option>Caitlyn</option></select></header><div id="pwStat"></div><div id="pwLog" role="log"></div><form id="pwForm" autocomplete="off"><input id="pwInp" type="text" placeholder="Say something to the engine… (/help)" autocomplete="off"><button type="submit" id="pwSend">Send</button></form>';
    document.body.appendChild(p);
    const log = p.querySelector('#pwLog'), inp = p.querySelector('#pwInp'), who = p.querySelector('#pwWho');
    who.addEventListener('change', () => { PW.speaker = who.value; });
    const add = (cls, label, text, meta) => { const d = document.createElement('div'); d.className = 'm ' + cls; const w = document.createElement('div'); w.className = 'w'; w.textContent = label + (meta ? ' · ' + meta : ''); const b = document.createElement('div'); b.textContent = text; d.appendChild(w); d.appendChild(b); log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    PW.add = add;
    const am = addMsg; addMsg = function (kind, text, o, persist) { const r = am.apply(this, arguments); try { if (PW.busy || kind === 't') { const meta = kind === 't' && o ? [o.src, o.tag, o.oasis ? 'oasis ' + o.oasis : ''].filter(Boolean).join(' · ') : ''; if (kind === 'u') return r; add(kind === 't' ? 't' : 's', kind === 't' ? 'Oroboro' : 'system', String(text), meta); PW.transcript.push({ who: kind === 't' ? 'Oroboro' : 'system', text: String(text), src: o && o.src || '', tag: o && o.tag || '', oasis: o && o.oasis || '', t: Date.now() });
        if (kind === 't') { try { const el = log.lastChild, tn = RW.turn; if (o && o.src === 'engine' && el) { const vb = document.createElement('div'); vb.style.cssText = 'margin-top:3px;font-size:11px;opacity:.8'; ['👍', '👎'].forEach((ic, i) => { const b = document.createElement('button'); b.textContent = ic; b.style.cssText = 'background:none;border:0;cursor:pointer;font-size:13px'; b.onclick = () => { RW.vote(tn, i ? -0.5 : 0.5); b.disabled = true; }; vb.appendChild(b); }); el.appendChild(vb); } RW.out(String(text), o); if (PW.busy) setTimeout(() => PW.finish(), 50); } catch (e) { /* quiet */ } } } } catch (e) { /* quiet */ } return r; };
    p.querySelector('#pwForm').addEventListener('submit', async (ev) => {
      ev.preventDefault(); const v = inp.value.trim(); if (!v || PW.busy) return; inp.value = ''; PW.busy = true; const who0 = PW.speaker;
      add('u', who0, v); PW.transcript.push({ who: who0, text: v, t: Date.now() });
      PW.posted = false; try { RW.pre(v, who0); } catch (e) { /* quiet */ }
      try { await handle(v); } catch (e) { add('s', 'system', 'error: ' + (e && e.message || e)); }
      setTimeout(() => PW.finish(), 4000);
    });
    PW.finish = () => { if (PW.posted || !PW.busy) return; PW.posted = true; let line = ''; try { line = RW.post(); } catch (e) { line = 'learning log error: ' + (e && e.message || e); } try { const d = add('s', 'learning', line); d.style.opacity = '.75'; d.style.fontSize = '11px'; PW.transcript.push({ who: 'learning', text: line, t: Date.now() }); } catch (e) { /* quiet */ } setTimeout(() => { PW.busy = false; PW.done++; p.setAttribute('data-done', String(PW.done)); }, 300); };
    const stat = p.querySelector('#pwStat');
    setInterval(() => { try { const ls = (typeof LY !== 'undefined' && LY.ls) ? LY.ls.length : 0, lt = (typeof LT !== 'undefined') ? LT.nodes.size + ' lattice nodes' : '', lp = (typeof LP !== 'undefined') ? LP.map.size + ' loops' : '', tr = (typeof TR !== 'undefined') ? 'train hops ' + (TR.hops || 0) : '', sn = (typeof STR !== 'undefined' && STR.map) ? STR.map.size + ' strings' : ''; stat.textContent = CG.list.length + ' concepts · ' + CG.llist.length + ' links · ' + sn + ' · ' + ls + ' layers · ' + lp + ' · ' + lt + ' · ' + tr + ' · up ' + Math.round((Date.now() - PW.t0) / 1000) + 's'; } catch (e) { /* quiet */ } }, 1500);
  } catch (e) { /* quiet */ }
})();
