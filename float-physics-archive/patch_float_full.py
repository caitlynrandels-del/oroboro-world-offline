import sys, re
src, out, parent, newid = sys.argv[1:5]
s = open(src, encoding='utf-8').read()
blk = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'flblock-full.js'), encoding='utf-8').read()
def rep(old, new, label='', cnt=1):
    global s
    n = s.count(old)
    if n != cnt: raise SystemExit('expected %d got %d for %s: %s' % (cnt, n, label, old[:90]))
    s = s.replace(old, new)
m = re.search(r"const BUILD = \{ id: '[^']*', parent: '[^']*' \};", s); s = s.replace(m.group(0), "const BUILD = { id: '%s', parent: '%s' };" % (newid, parent))
rep("BOXINFO.knowledge = ['Derived knowledge (snowball)', 1]; BOXINFO.relabel = ['Relabel history', 1];",
    "BOXINFO.knowledge = ['Derived knowledge (snowball)', 1]; BOXINFO.relabel = ['Relabel history', 1];\n/* float: nodes move as a display layer (home + offset, memory only) */\nvar FLS = { on: !(TGB && TGB.float === false), speed: 1 }; BOXINFO.float = ['Float (motion speed)', 1];", 'early')
# toggle
a = s.index("  { id: 'relabel', n: 'Relabeling'"); e = s.index("\n];", a) + 1
ent = "  { id: 'float', n: 'Float (nodes move)', d: 'Nodes are released to move: gentle drift, linked nodes sway together, soft repulsion keeps them apart, composites pull a little toward their centre, and a spring brings everything back toward its home place so clusters stay recognisable. Display only: homes, data, links and saved state never change. Off: nodes sit at home. /float speed 0.2–3.', get: () => FLS.on, set: (v) => { FLS.on = !!v; if (!FLS.on) FL.decay = true; }, read: () => (FLS.on ? 'speed ' + FLS.speed.toFixed(1) + '×' : 'at home') },\n"
s = s[:e] + ent + s[e:]
rep("lego board grouping composites links labels knowledge relabel scrub)", "lego board grouping composites links labels knowledge relabel scrub float)", 'help-toggles')
rep("'/links [on|off]  (also /afterglow) links rest faint and ignite on activity',", "'/links [on|off]  (also /afterglow) links rest faint and ignite on activity', '/float [on|off]  release the nodes to move (display only; they sway, keep apart and settle back home)   ·  /float speed <0.2-3>',", 'help-line')
rep("    case '/labels': case '/label':", "    case '/float': case '/release': sysSay(flCmd(arg)); return true;\n    case '/labels': case '/label':", 'cmd')
rep("TGALIAS = { mic: 'speech',", "TGALIAS = { floating: 'float', sway: 'float', release: 'float', motion: 'float', mic: 'speech',", 'alias')
# W offsets
rep("W.fx = new Float32Array(F); W.fy = new Float32Array(F); W.fz = new Float32Array(F); W.fr = new Float32Array(F);", "W.fx = new Float32Array(F); W.fy = new Float32Array(F); W.fz = new Float32Array(F); W.fr = new Float32Array(F); W.ox = new Float32Array(F); W.oy = new Float32Array(F); W.oz = new Float32Array(F); /* float: live = home + offset */", 'W')
# read sites
rep("proj(W.fx[i], W.fy[i], W.fz[i], o); return o[2] > 0; }", "proj(W.fx[i] + W.ox[i], W.fy[i] + W.oy[i], W.fz[i] + W.oz[i], o); return o[2] > 0; }", 'lgFile')
rep("tx = W.fx[i] + 3, ty = W.fy[i] + 2.5, tz = W.fz[i];", "tx = W.fx[i] + W.ox[i] + 3, ty = W.fy[i] + W.oy[i] + 2.5, tz = W.fz[i] + W.oz[i];", 'agent tgt')
rep("flyTo([W.fx[i] + CAM.right[0] * rr + CAM.up[0] * -3, W.fy[i] + CAM.right[1] * rr + CAM.up[1] * -3, W.fz[i] + CAM.right[2] * rr + CAM.up[2] * -3]", "flyTo([W.fx[i] + W.ox[i] + CAM.right[0] * rr + CAM.up[0] * -3, W.fy[i] + W.oy[i] + CAM.right[1] * rr + CAM.up[1] * -3, W.fz[i] + W.oz[i] + CAM.right[2] * rr + CAM.up[2] * -3]", 'fly1')
rep("flyTo([W.fx[i] + CAM.right[0] * rr - CAM.up[0] * 3, W.fy[i] + CAM.right[1] * rr - CAM.up[1] * 3, W.fz[i] + CAM.right[2] * rr - CAM.up[2] * 3]", "flyTo([W.fx[i] + W.ox[i] + CAM.right[0] * rr - CAM.up[0] * 3, W.fy[i] + W.oy[i] + CAM.right[1] * rr - CAM.up[1] * 3, W.fz[i] + W.oz[i] + CAM.right[2] * rr - CAM.up[2] * 3]", 'fly2')
rep("const dx = W.fx[i] - CAM.pos[0], dy = W.fy[i] - CAM.pos[1], dz = W.fz[i] - CAM.pos[2]; const zc", "const dx = W.fx[i] + W.ox[i] - CAM.pos[0], dy = W.fy[i] + W.oy[i] - CAM.pos[1], dz = W.fz[i] + W.oz[i] - CAM.pos[2]; const zc", 'projloop')
rep("proj(W.fx[i], W.fy[i], W.fz[i], tmp); if (tmp[2] > 0.3)", "proj(W.fx[i] + W.ox[i], W.fy[i] + W.oy[i], W.fz[i] + W.oz[i], tmp); if (tmp[2] > 0.3)", 'focus')
rep("proj(W.fx[l.a], W.fy[l.a], W.fz[l.a], tmp)", "proj(W.fx[l.a] + W.ox[l.a], W.fy[l.a] + W.oy[l.a], W.fz[l.a] + W.oz[l.a], tmp)", 'la')
rep("proj(W.fx[l.b], W.fy[l.b], W.fz[l.b], tmp)", "proj(W.fx[l.b] + W.ox[l.b], W.fy[l.b] + W.oy[l.b], W.fz[l.b] + W.oz[l.b], tmp)", 'lb')
rep("\nknWire();\nworldInit();", "\nknWire();\n" + blk + "\nworldInit();", 'insert')
open(out, 'w', encoding='utf-8').write(s)
# syntax check of scripts
import subprocess, json
print('ok', len(s))
