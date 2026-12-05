# Oroboro World — endless build · speech · boxes

Speculative modeling only. No clinical, medical, engineering or operational claims.

**Live at https://ccrandels.com/**

Oroboro World is a living space: a mesh of concept nodes and synapses, seven agents (Genesis, Nexus, Transcriber, Dictator, Levy, Oasis, Sponge) walking every file of the public repos, a chat, and a learning ledger.

`index.html` is the whole app (about 340 KB). The world data lives beside it in `data/*.js` (47 small script shards, about 32 MB total) plus `data/hopper-knowledge.json`, the readable copy of the Library · Hopper knowledge (see below).

The repository name is historical; it is kept as it is so existing links and the data mirrors below keep working.

**Sources: caitlynrandels-del only.** The page talks to nothing else: GitHub's public API for her account, `raw.githubusercontent.com/caitlynrandels-del`, the jsDelivr mirror of her own repos (`cdn.jsdelivr.net/gh/caitlynrandels-del/…`), her GitHub Pages and her own domain `ccrandels.com`. No fonts, scripts, CDNs, search engines or AI APIs from anywhere else. A *Sources lock* toggle (on by default) enforces this inside the page's single network helper.

## Open it
- Live: https://ccrandels.com/ (HTTPS, so the mic works). It is served by GitHub Pages from `main` / (root); the `CNAME` file in the root holds the domain.
- From disk: download the repo (Code → Download ZIP), unzip, open `index.html`. Everything works except the microphone (browsers don't allow speech recognition from `file://`; use `/say`).
- `raw.githubusercontent.com` shows HTML as plain text, so it can't be used as a page link.

## How it finds its data (nothing is forced, each step is optional)
1. Data embedded in the page, if any.
2. `data/NAME.js` next to `index.html`. It loads through plain `<script>` tags, so it works on GitHub Pages **and** from disk.
3. Mirrors of this repo's `data/` folder (her domain, jsDelivr, GitHub Pages).

If none is reachable the page stays in chat and mesh mode, and no error text is shown.

## Endless build
Nodes, synapses and structures keep growing while the page is open: agents turn what they read into concepts, a "dreaming" pass adds new vocabulary from the keyword index, composite `a·b` nodes and odd loops. There is no finish line (the quest opens a new cycle, the background roam starts a new pass).
It regulates itself instead of stopping: the node budget follows measured frame health, the weakest and oldest nodes are merged into their strongest neighbour (Sponge/Oasis style), drawing uses LOD, and everything pauses while the tab is hidden.
Switch: the **ENDLESS** pill (top left) with a live readout of nodes, links and growth rate. Also `/endless on|off`.

## Speech (the Dictator feeds the Transcriber)
1. Open the page over **HTTPS** (GitHub Pages) in Chrome, Edge or Safari.
2. Tap the round **mic** button (bottom right). Allow the microphone when the browser asks.
3. Speak. Interim words show next to the mic; each finished phrase becomes terms → nodes and synapses, linked to existing concepts and repo files, with a pulse, the ledger and the chat.
It restarts itself when the browser ends a session. Tap again to turn off. The on/off choice is remembered, but listening only ever starts from your tap. No microphone, no support, or permission refused? The mic shows a calm note and **`/say some words`** does the same thing by typing.

## Smart toggles
Every feature is a switch like Smart Drift (`role="switch"`, 44px target, live readout, own box): **Drift · Endless · Speech · Persistence · Background mesh · Autopilot · Live pulls & repo scan · Repo search · Pulse · Telemetry · Mesh modes · Sources lock · Ledger learning · Library reading · Grouping overlay · Composites** (and NOS, Clock, Jukebox, Listening, Smart nameplates, Lego, Whiteboard).
Open them in the architect panel (orb → *Toggles*), or `/toggles` and `/toggle <name> [on|off]`.

## It remembers (boxes)
State is kept in named, versioned boxes in this browser: `settings, toggles, agents, synapses, thoughts, camera, progress, mesh, endless, speech, mind, ledger, chat, quest, roam, prefs, board, grouping, composites`. Each box has its own key, size and saved-at time and can be pruned, migrated or reset on its own, so one damaged box never loses the rest. The large mesh also keeps a full copy in IndexedDB.
Saves happen after changes, every 15 s, and when the tab hides or closes. A full or blocked storage is handled quietly (oldest/weakest first). Open it again and it resumes: agents where they were, mesh and counters continuing from their totals.
*Architect panel → Boxes* shows each box, with *Reset* per box, *Save now*, *Reset all boxes* and *Reset world*. Code: `Oroboro.boxes.put/get/list/reset`.

## Hotbar and the Grouping tool
A small **hotbar** (bottom right, above the chat bar, 44px buttons) holds quick tools. The **lens** is the Grouping tool: it is the only thing that opens the **overlay**, a visual layer over the world (group outlines at repo, folder or composite level, a chip around every label that passes the cap, tinted by ranking tier: magenta = you focused it, cyan = the system rates it significant, violet = size) plus a control sheet:
- **Overlay** switch, **Grouping level** (Auto by zoom / Repo / Folder / File), **Label cap** (0 = auto), **Ranking priority** weights (Focus, Significance, Size), **Overlap spacing**, **Fade speed**, **Reset to defaults**.
- The controls drive the same `lod*` rules that declutter text as you zoom, so nothing is duplicated. They persist in `box:grouping`. Nothing is drawn until you open the lens.
- Chat: `/group` (status), `/group level auto|repo|folder|file`, `/group cap <n|auto>`, `/group weights <focus> <signal> <size>`, `/group space <n>`, `/group fade <n>`, `/group overlay on|off`, `/group reset`, and `/toggle grouping`.

## Composites (parts acting as a greater whole)
Concepts that are kin act as one unit. Kinship uses signals the world already computes: link weight and freshness, closeness in space, a shared file or repo, and Lego builds. A composite moves with a shared centroid, pulses when a member is hot, fresh or newly linked, and links to other composites. Far away it shows as one combined node (`⬡ name · size`). **Endless build grows outward from composites**: new nodes attach to a composite's outer edge, and composites bridge to nearby composites to make bigger structures, instead of only filling in the middle. Agents sometimes pick a composite as one target and recombine there.
Switch: **Composites** (toggle, hexagon on the hotbar with a live count). Readout: composites, largest size, structures and outward growth per second. `/composites [on|off]`, `/toggle composites`. Box: `composites`.

## Library · Hopper (speculative knowledge the agents carry)
What the Hopper read, as data the app uses: pass 1 (metastasis literature), pass 2 (open game code, a history text, her GitHub as the operating manual), pass 3 (tick + storyteller layer, 13 chunk-vs-whole equivalence tests, archaeology-methods texts) and a sweep of two open textbooks for each of 143 majors (10 cross-discipline patterns, guide principles, suggested simulation parameters, sources with URLs). **Speculative modelling and literature synthesis only; cross-links to Oroboro are analogies and design ideas, never findings; no clinical claims.**
- **Where it lives:** `data/hopperKnowledge.js` (gzip+base64 shard, loaded with the same loader as every other shard), `data/hopper-knowledge.json` (readable copy of the same data, about 200 KB), and an embedded core copy inside `index.html` (`#hopperKB`) used when the shard cannot be reached.
- **What the app does with it:** seeds it into the learning ledger (entries with `src: hopper`, protected from pruning), seeds each agent's memory and the concept mesh with role-fitting terms, and has the agents read it one note at a time (switch: **Library reading**).
- **Browse it:** the **LIBRARY** pill (top left; also in the top bar) or the architect panel → *Library · Hopper*: tabs for Guide, Insights, Parameters, Results, Archaeology, Sources and Majors, plus search. In chat: `/library [query]` (alias `/hopper`), or ask about a library topic.
- **Rules it was built under:** open-access or publicly readable sources only, no shadow-library copies, no leaked or decompiled game code, and failed fetches are listed as failed rather than filled in. Levy weights are inherited software defaults, not literature constants.

## Smart Drift
The DRIFT pill and *Mesh controls → Smart drift*. Also `/mesh drift on|off`. On: drift scales with measured Δ. Off: the original classic walk.

## Commands
`/help` lists everything: `/say`, `/mic`, `/endless`, `/toggles`, `/toggle`, `/group`, `/composites`, `/boxes`, `/save`, `/own`, `/gh`, `/quest`, `/library`, `/mesh`, `/system`.
