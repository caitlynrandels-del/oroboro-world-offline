window.__textAudit = function () {
  const vw = innerWidth, vh = innerHeight, out = [];
  const visible = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; if (e.hidden) return false; } return true; };
  const inVp = (r) => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = tw.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue; const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter(inVp); if (!rs.length) continue; if (!visible(el)) continue; out.push({ t: t.slice(0, 60), el: (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) }); }
  document.querySelectorAll('input,textarea').forEach((i) => { const r = i.getBoundingClientRect(); if (!inVp(r) || !visible(i)) return; const t = (i.value || i.placeholder || '').trim(); if (t) out.push({ t: t.slice(0, 60), el: '#' + i.id + '[input]' }); });
  return out;
};
(function () { const P = CanvasRenderingContext2D.prototype, f = P.fillText, s = P.strokeText; window.__ctext = []; const rec = function (t, x, y) { try { if (this.globalAlpha > 0.02 && String(t).trim()) window.__ctext.push({ t: String(t).slice(0, 50), c: this.canvas && this.canvas.id, a: +this.globalAlpha.toFixed(2) }); if (window.__ctext.length > 4000) window.__ctext.splice(0, 2000); } catch (e) {} };
  P.fillText = function () { rec.apply(this, arguments); return f.apply(this, arguments); }; P.strokeText = function () { rec.apply(this, arguments); return s.apply(this, arguments); }; })();
