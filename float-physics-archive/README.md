# Float physics — archived (hand-authored variant, NOT on main)

Built for Caitlyn's "release the nodes to move dynamically" request (Dec 4 2026, MST). Replaced on main by a minimal
release (tiny integrator + existing dynamics). This is the fuller version, saved so it can be reused without starting over.

Base: caitlynrandels-del/oroboro-world-offline main @ ad0cb5dde354190485be2851c15d4c48d00d1f45. Display only: live = home + an
in-memory offset; homes, data, links, `born`, `c`, knowledge and saves are never touched.

What it contains
- spring to home + damping (overshoot), mass by node size (bigger = heavier/slower), random initial velocity
- drift (slow flow field + noise), springs along links (sway together), soft repulsion (spatial hash), composites pull to centroid and sway as one
- pointer / finger swipe push with momentum (passive listeners; speed-ramped 60-600 px/s; dead zone under the pointer; ignores UI targets; no camera change)
- offsets for files (W.ox/oy/oz at the projection/pick/target sites), concept nodes + hubs + composite centroids (added for one render, removed exactly after)
- `float` toggle, `/float on|off`, `/float speed <0.2-3>` (box:float), `Oroboro.float()`, `Oroboro.floatProbe()`, `Oroboro.homeHash()` test hooks
- measured earlier (desktop, 30 s): frame p95 16.8 ms, float step ~0.4 ms; bounded offsets; taps 6/6 files + 6/6 knowledge nodes; scrub keeps motion, 0 writes; 0 exceptions

Files
- `index.float-physics-full.html` — complete index.html (main ad0cb5d + this work). Drop-in.
- `float-physics.patch` — unified diff vs `index.main-ad0cb5d.html` (`patch -p1 < float-physics.patch` from a dir holding index.html at ad0cb5d).
- `flblock-full.js` — the physics block; `patch_float_full.py <src> <out> <parentSha> <buildId>` re-applies all hooks onto a newer index.html (anchors are exact strings; it stops with a message if main changed one).
- `fl-test.mjs`, `hblock.mjs.txt`, `audit.js` — headless-Chrome tests (need /workspace/oroboro-offline-fix/lib.mjs; run `node fl-test.mjs <url> <tag> <1 mobile|0> <ftSeconds>`; serve the site with `python3 -m http.server`).
- `README.repo-with-float-physics.md` — the README text (with the "Float (nodes move)" section) used for that variant.

Re-apply onto a newer main
1. fetch main's index.html; 2. `python3 patch_float_full.py index.html out.html <sha> <build-id>`; 3. `node --check` the inline script; 4. run fl-test; 5. bump data/build.json, push index.html (+README); diff the pushed file for &amp;/&lt;/&gt; drift.
Git copy: branch `archive/float-physics` in the repo (same files under `float-physics-archive/`).
