# Oroboro World — endless build · speech · boxes

Speculative modeling only. No clinical, medical, engineering or operational claims.

**Live at https://ccrandels.com/**

Oroboro World is a living space: a mesh of concept nodes and synapses, seven agents (Genesis, Nexus, Transcriber, Dictator, Levy, Oasis, Sponge) walking every file of the public repos, a chat, and a learning ledger.

`index.html` is the whole app (about 340 KB). The world data lives beside it in `data/*.js` (47 small script shards, about 32 MB total) plus `data/hopper-knowledge.json`, the readable copy of the Library · Hopper knowledge (see below).

The repository name is historical; it is kept as it is so existing links and the data mirrors below keep working.

**Sources: caitlynrandels-del, plus an explicit public-ingest allowlist.** GitHub access stays locked to her account, `raw.githubusercontent.com/caitlynrandels-del`, the jsDelivr mirror of her own repos (`cdn.jsdelivr.net/gh/caitlynrandels-del/…`), her GitHub Pages and her own domain `ccrandels.com`. The ingest hook may also call the official public APIs listed under Public ingest (OpenAlex, Crossref, Europe PMC, NCBI, Wikipedia family, GDELT, USGS, GBIF and the other sources below). Those hosts are added to an allowlist in the existing network guard; the *Sources lock* toggle still applies to GitHub. No fonts, scripts, CDNs or AI APIs from anywhere else.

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

## MIDI transcriber
When the microphone is on (the mic button or `/mic`), the same input also runs through a pitch and loudness tracker (YIN + RMS). Finished notes — name, MIDI number, duration and dynamics from *pp* to *ff* — go to the ledger, the Transcriber, and the listening chroma / key path the Jukebox already uses. They also appear as text (note names and dynamics) alongside the transcript. The speech-to-text path is unchanged. The **MIDI transcriber** toggle is on by default (`/toggle midi`, also `mid`, `pitch`, `notes`, `pitchtrack`). `/midi on|off|log|export` turns it, shows the recent notes, or downloads a `.mid` file. It shares a single microphone stream with Listening or the Jukebox when one is already open, and it stays quiet if the browser cannot do this.

## Art window
A floating window on the world view, in the same glass chrome as Talk and Architect. Drag it from the top bar, resize from the corner, or pinch on a phone. Position and size are saved in the `windows` box. Inside it, a wireframe geodesic (the Epcot / Spaceship Earth ball) shows a consensus of the live world. One hook, `Oroboro.consensus()` (also `Oroboro.worldSnapshot()`), gathers every visible node, link, afterglow, agent, knowledge snowball, relabel, composite, grouping ring, layer and scrub — using the same filters as the main view — plus MIDI and listening, at that moment. The window stamps that snapshot onto the geodesic’s vertices and edges as brightness, hue and pulse. You can play a video you supply behind the wireframe with `/art video <url>` (a direct video link, or an embeddable link you paste) or `/art video file` (a video on this device, this session only). `/art video off` returns the faint rink outline. Paid streams are not fetched or embedded for you. Autoplay is muted. If a source cannot play, the window stays quiet.
The **Art window** toggle is on by default (`/toggle art`, also `artwindow`, `gallery`, `geodesic`). A one-time migration turns it on for anyone whose saved toggles still had it off; after that, the choice is kept. Talk and Architect can be dragged and resized the same way. `/art reset` restores the art window’s layout; `/windows reset` restores all three.


## Mind window
A second floating window, in the same glass chrome as the art window: the same drag pill, corner resize and pinch, with its layout saved in the `windows` box. It stamps the same live-world consensus onto a geodesic, and also asks `composeReply` (already in the page) to write a reply from a compact summary of that consensus, plus recent talk and MIDI. Generated tokens pulse on the wireframe; a short stream may appear only inside this window. No outside model is called. When Pip’s engine is present (`window.__rw.on`), it is used automatically through `composeReply`. `/mind audit` reports the reply source (`compose`, `learned`, or `engine`) and any blocked outbound calls.
The **Mind window** toggle is on by default (`/toggle mind`). A one-time migration turns it on for anyone whose saved toggles still had it off. `/mind on|off|reset|audit`. `/windows reset` restores this layout too.

The Gemini integration has been removed: there is no API-key panel, no `geminiReply`, and no on-device key store. A one-time cleanup deletes any leftover `oro.gkey.v2` from this browser. Replies come only from the local composer and the ledger. The mind window still blocks outbound calls to outside model hosts during generation; `/mind audit` lists any that were stopped.

## Public ingest
While the page is open, a smart toggle **Public ingest** (on by default; `/toggle ingest`, `/ingest on|off`) politely scans official public sources whose terms allow it, and an always-on GitHub Actions harvester (`scripts/ingest.py`, every two hours) keeps scanning when no tab is open.
Every stream is folded in as **unfiltered pattern data** — token and n-gram frequencies, co-occurrence / adjacency counts, and byte / character statistics — into one rolling pattern store. There is no curated list of “things to learn” and no passage picker; counts are pruned only to keep the store within a size cap. `Oroboro.consensus()` / `worldSnapshot()` reads that store so structure can emerge in the world itself. Attribution is kept at the source level (which journal item, feed, volcano bulletin or book was scanned, with license or terms).
About 70% of fetches are exploration (Wikipedia random, OpenAlex samples, GBIF random taxa, latest GDELT headlines, new books and papers across fields); the rest deepen terms the world already holds. `/ingest explore 0-100` sets the ratio. When novelty (tokens not already in the world or the store) drops, explore rises on its own. Volcano, biology and zoology names are only starting points, not a limit.
In the browser, each live source is asked at most once every 20–30 seconds, with backoff on 429/5xx, and scanning pauses while the tab is hidden. New hosts are on an explicit allowlist in the existing network guard; the Sources lock for GitHub is unchanged. No AI APIs are used.
The harvester writes size-capped, compressed pattern shards under `data/ingest/` plus a source-level log under `data/feed/YYYY-MM.jsonl`. Project Gutenberg is read from official mirrors / the machine catalog (mirroring is permitted; www.gutenberg.org HTML is not crawled) and Standard Ebooks from their OPDS catalog, as many books per run as the runner can stream; Internet Archive public-domain / CC texts stay at a polite rate. Raw book text is discarded after the scan. The page loads those shards on boot. `/ingest status|log|sources|books`.

Sources and terms (see also `/ingest sources`):
- **OpenAlex** — scholarly works, polite pool with mailto; CC0 metadata.
- **Crossref REST** — work metadata, polite pool with mailto.
- **Europe PMC REST** — open literature; EMBL-EBI terms.
- **NCBI E-utilities** (PubMed/PMC) — unkeyed use at most 3 requests/s; this hook is slower.
- **arXiv API** — metadata and abstracts; harvested when the browser cannot reach it.
- **Wikipedia / Wiktionary / Wikinews / Wikibooks / Wikisource** — CC BY-SA (Wikinews CC BY 2.5); credit the project.
- **GDELT DOC 2.0** — open; headline/summary/link/outlet/date only.
- **Official news RSS** (NPR, BBC, PBS NewsHour, Science Daily, Phys.org, Nature news, Eos/AGU; AP only if an official feed exists) — headline, summary, link, outlet and date only; no Google News or paywall scraping. Harvested in Actions.
- **USGS Volcano Hazards (HANS)** and **USGS earthquake GeoJSON** — US government public domain.
- **Smithsonian Global Volcanism Program** weekly reports RSS — public feed, harvested in Actions.
- **OpenStax Biology** (CC-BY), **LibreTexts Biology** (CC; attribution), chapter streams via the harvester.
- **GBIF**, **Catalogue of Life**, **iNaturalist** taxa (public, rate-limited), **Encyclopedia of Life** — credit the project; licenses vary, often CC0/CC-BY.
- **Project Gutenberg** via Gutendex and official mirrors — mirroring permitted; do not crawl gutenberg.org HTML.
- **Standard Ebooks** — CC0, OPDS / bulk.
- **Internet Archive** public-domain and CC texts (`*_djvu.txt` only when the license is PD or CC), polite rate.
- **Open Library** — metadata and subject discovery only; no lending or borrowed books.

## Smart toggles
Every feature is a switch like Smart Drift (`role="switch"`, 44px target, live readout, own box): **Drift · Endless · Speech · Persistence · Background mesh · Autopilot · Live pulls & repo scan · Repo search · Pulse · Telemetry · Mesh modes · Sources lock · Ledger learning · Library reading · Grouping overlay · Composites · Labels · Snowball knowledge · Relabeling · Float** (and NOS, Clock, Jukebox, Listening, MIDI transcriber, Art window, Mind window, Public ingest, Smart nameplates, Lego, Whiteboard).
Open them in the architect panel (orb → *Toggles*), or `/toggles` and `/toggle <name> [on|off]`.

## It remembers (boxes)
State is kept in named, versioned boxes in this browser: `settings, toggles, agents, synapses, thoughts, camera, progress, mesh, endless, speech, mind, ledger, chat, quest, roam, prefs, board, grouping, composites, knowledge, relabel`. Each box has its own key, size and saved-at time and can be pruned, migrated or reset on its own, so one damaged box never loses the rest. The large mesh also keeps a full copy in IndexedDB.
Saves happen after changes, every 15 s, and when the tab hides or closes. A full or blocked storage is handled quietly (oldest/weakest first). Open it again and it resumes: agents where they were, mesh and counters continuing from their totals.
*Architect panel → Boxes* shows each box, with *Reset* per box, *Save now*, *Reset all boxes* and *Reset world*. Code: `Oroboro.boxes.put/get/list/reset`.

## Quiet world (no text unless you ask)
By default the world view shows **no text**: no names, counts, thoughts, readouts or toasts. Only icon buttons stay: the hotbar, the mic and the chat bubble.
- **Tap** a node, repo, composite or agent for a brief label that fades. Tap a derived-knowledge glow to read its synthesized statement.
- The **Grouping lens** on the hotbar shows every label under the current rules. **Search** (chat) pins the matching names for a moment.
- The **tag** icon on the hotbar is the `labels` toggle: on brings back all names and readouts. Also `/labels on|off` or `/toggle labels`. Kept in `box:toggles`.
- Panels you open (chat, board, system) keep their text.

## Snowball knowledge (agents combine what they know)
On a steady cadence (one agent about every 1.1 s, slower when frames drop) an agent picks two or three knowledge items and combines them into a **derived item**. The inputs are repos, files, Library notes, ledger facts, composites, an agent's memory and **earlier derived items**. The synthesis is deterministic and uses her own data only, with no outside AI:
- **Isolate** each parent's terms, **Reduce** to its top terms, **Process** the shared ones, **Reconcile** (no shared term means no synthesis), and **Recombine** the shared terms with one distinct term from each parent.
- Each derived item gets its parents, a **generation** (the parents' maximum + 1), a **confidence** and a short statement. You see the statement only when you tap the item or use `/knowledge`.
- Derived items are inputs to later syntheses, so the generation keeps climbing.
- Duplicates reinforce the existing item instead of making a new one. A size cap compacts the weakest, oldest and least-used items, but never the deepest generations.
- Everything is kept in `box:knowledge` and continues after a reload.

Roles:
- **Genesis** grounds: it pairs a repo or Library note with the deepest insight.
- **Nexus** links across domains: the two parents come from different kinds or repos.
- **Transcriber** folds in ledger facts, Library notes and phrases.
- **Dictator** ranks: it promotes the strongest by combining them, and demotes or prunes the weakest.
- **Levy** weighs: it pairs a strong and a weak item and sets a weighted confidence.
- **Oasis** gates: it commits only novel, coherent syntheses.
- **Sponge** absorbs: it combines three parents at once and merges near-duplicates.

On screen, with no text, each derived item is a glow that grows bigger and brighter by generation (cyan, then violet, magenta and gold, with rings from generation 3). It attaches outward on a composite's edge. At the moment of synthesis, lines run from the parents into the new item in the agent's colour.
Commands: `/knowledge` reports the count, maximum generation, share built on derived parents, counts per agent and the latest insights. `/knowledge <word>` searches, and `/knowledge on|off` turns it on or off. The toggle is **Snowball knowledge**.

## Relabeling
Names follow meaning. The system recomputes the names of composites (from their current members), derived items (when they gain parents, their confidence shifts or later syntheses keep building on a different term) and merged nodes (from what they absorbed) out of their dominant terms.
- A rename happens only when the new name clearly fits better (a threshold) and wins twice in a row (hysteresis).
- It happens at most once per 30 s per item, with a global rate limit.
- History is kept (old → new, time, reason) in `box:relabel` and on each derived item.
- A rename only pulses the node. The new name shows on tap, in the lens or in search.
- Toggle **Relabeling** (on by default), `/relabel on|off`, and `/relabel log` for the recent renames.

## Float (nodes move)
The file nodes are released from their fixed places, as a **display layer only**: each shows at *home + a small offset* kept in memory (typed arrays), never saved, synced or written back. Homes, ids, links, weights, `born`, `c`, knowledge and meaning are untouched, and it keeps running while you scrub.
- **No physics of its own** beyond a tiny integrator (position += velocity, light damping) and a soft bound so nothing escapes. The motion comes from what the world already does: the **concept nodes** that point at a file carry it (they move under the existing link, drift and composite forces, which is how synthesis and composites reach the files), **synapse links** pull their ends together by weight and recency, and **agent visits** draw the file an agent reads or heads to toward the agent, by its heat.
- Concept nodes, composites, hubs and agents keep their existing dynamics. Only visible files are updated, a capped number per frame (fewer on a phone).
- **Control:** the **Float** toggle (on by default; off settles every node home) and `/float on|off`. A one-time migration turns it on for anyone whose saved toggles still had it off; after that, the choice is kept.

## Hotbar and the Grouping tool
A small **hotbar** (bottom right, 44px icon buttons) holds quick tools: the Grouping lens, Labels (tag), the Whiteboard and Composites (hexagon). The **lens** is the Grouping tool: it is the only thing that opens the **overlay**, a visual layer over the world (group outlines at repo, folder or composite level, a chip around every label that passes the cap, tinted by ranking tier: magenta = you focused it, cyan = the system rates it significant, violet = size) plus a control sheet:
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
`/help` lists everything: `/say`, `/mic`, `/endless`, `/toggles`, `/toggle`, `/group`, `/composites`, `/labels`, `/knowledge`, `/relabel`, `/float`, `/midi`, `/art`, `/mind`, `/ingest`, `/boxes`, `/save`, `/own`, `/gh`, `/quest`, `/library`, `/mesh`, `/system`.

## Copyright / License
Copyright (c) 2026 Caitlyn Connor Randels. All rights reserved.

Viewing and interacting with the site at https://ccrandels.com/ is permitted. Copying, modifying, redistributing, or reusing the code, design, data, or concepts (including Oroboro, Orb logic, Unified System, and RMF) without written permission is prohibited.
