# Oroboro World — offline-safe · Smart Drift

Speculative modeling only. No clinical, medical, engineering or operational claims.

`index.html` is the whole app (about 210 KB). The world data lives beside it in `data/*.js` (46 small script shards, about 32 MB total).

## How it finds its data (nothing is forced, each step is optional)
1. Data embedded in the page, if any.
2. `data/NAME.js` next to `index.html`. It loads through plain `<script>` tags, so it works on GitHub Pages **and** when you open the folder from disk (`file://`).
3. Mirrors of this repo's `data/` folder (jsDelivr, GitHub Pages), so a lone `index.html` still assembles itself when online.

If none of them is reachable the page simply stays in twin-chat + mesh mode, with the Smart Drift switch working, and no error text is shown.
Web search and the GitHub repo scan are optional extras that start only after the world has assembled.

## Smart Drift
The DRIFT pill (top left) and *Mesh controls → Smart drift*. Also `/mesh drift on` and `/mesh drift off`.
On: drift scales with measured Δ, frustrated NaCl edges can escape, and the mesh gently reconciles toward the Nexus centroid.
Off: the original classic walk. The setting is remembered.

## Open it
- GitHub Pages: enable *Settings → Pages → Deploy from a branch → main / (root)*, then open https://caitlynrandels-del.github.io/oroboro-world-offline/
- From disk: download the repo (Code → Download ZIP), unzip, open `index.html`.
- `raw.githubusercontent.com` shows HTML as plain text, so it can't be used as a page link.
