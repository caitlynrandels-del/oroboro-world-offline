#!/usr/bin/env python3
"""Always-on public ingest harvester for Oroboro World.

Scans official, terms-compliant public sources and folds every stream into
unfiltered pattern batches (token / n-gram frequencies, co-occurrence,
byte and character statistics). No curated concept or passage selection.
Attribution is kept at the source level only.

Gutenberg and Standard Ebooks are processed on a bulk path (official
mirrors / catalogs + text files; Gutenberg explicitly permits mirroring).
Internet Archive stays at a polite rate. Raw text is discarded after the
scan. Repo output is size-capped compressed shards.

Stdlib only. User-Agent identifies https://ccrandels.com/.
"""
from __future__ import annotations

import csv
import gzip
import io
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if not (ROOT / "data").exists():
    ROOT = Path.cwd()

UA = "OroboroWorld-ingest/1.0 (https://ccrandels.com/; https://github.com/caitlynrandels-del/oroboro-world-offline; mailto:oroboro@ccrandels.com)"
MAILTO = "oroboro@ccrandels.com"
TIMEOUT = 40
BOOK_BUDGET_S = int(os.environ.get("INGEST_BOOK_SECONDS", "2100"))  # 35 min default
FEED_BUDGET_S = int(os.environ.get("INGEST_FEED_SECONDS", "240"))
IA_GAP_S = 1.0
SHARD_CAP = 900_000  # uncompressed jsonl bytes per shard before roll
TOTAL_PATTERNS_CAP = 8_000_000  # total bytes of pattern shards kept
LATEST_CAP = 600_000
MAX_SRC_LOG = 4000

# Official Gutenberg machine catalog + a permitted mirror for plain text
# (do not crawl www.gutenberg.org HTML pages).
GB_CATALOG = "https://gutenberg.pglaf.org/cache/epub/feeds/pg_catalog.csv.gz"
GB_TEXT = "https://gutenberg.pglaf.org/cache/epub/{id}/pg{id}.txt"
# Full OPDS / Atom catalog is Patrons Circle only (401). The new-releases
# Atom/RSS feeds are public; per-book EPUBs stay free on the site.
SE_OPDS = "https://standardebooks.org/feeds/atom/new-releases"
SE_OPDS_ALT = "https://standardebooks.org/rss/new-releases"

NEWS_FEEDS = [
    ("NPR", "https://feeds.npr.org/1001/rss.xml", "NPR RSS terms; headline/summary/link/date only"),
    ("BBC News", "https://feeds.bbci.co.uk/news/rss.xml", "BBC RSS syndication; headline/summary/link/date only"),
    ("PBS NewsHour", "https://www.pbs.org/newshour/feeds/rss/headlines", "PBS NewsHour official RSS"),
    ("Science Daily", "https://www.sciencedaily.com/rss/all.xml", "ScienceDaily RSS syndication"),
    ("Phys.org", "https://phys.org/rss-feed/", "Phys.org official RSS"),
    ("Nature news", "https://www.nature.com/nature.rss", "Nature RSS; headline/summary/link/date only"),
    ("Eos/AGU", "https://eos.org/feed", "Eos official feed (AGU)"),
    ("Smithsonian GVP", "https://volcano.si.edu/news/WeeklyVolcanoRSS.xml", "Smithsonian GVP weekly reports RSS"),
]

TOK_RE = re.compile(r"[a-z0-9'’-]+", re.I)


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def month_key():
    return datetime.now(timezone.utc).strftime("%Y-%m")


class PoliteOpener:
    def __init__(self):
        self.last = {}
        self.hold = {}

    def get(self, url, min_gap=0.0, retries=3):
        host = urllib.parse.urlparse(url).hostname or ""
        wait = self.hold.get(host, 0) - time.time()
        if wait > 0:
            time.sleep(min(wait, 120))
        gap = min_gap - (time.time() - self.last.get(host, 0))
        if gap > 0:
            time.sleep(gap)
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
        last_err = None
        for attempt in range(retries):
            try:
                with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                    data = r.read()
                    self.last[host] = time.time()
                    return data, r.headers, r.geturl()
            except urllib.error.HTTPError as e:
                last_err = e
                if e.code in (429, 500, 502, 503, 504):
                    ra = e.headers.get("Retry-After") if e.headers else None
                    try:
                        pause = float(ra) if ra else (8 * (attempt + 1))
                    except (TypeError, ValueError):
                        pause = 8 * (attempt + 1)
                    pause = min(max(pause, 1), 20)
                    self.hold[host] = time.time() + pause
                    time.sleep(pause)
                    continue
                if e.code in (404, 403, 410, 401):
                    self.last[host] = time.time()
                    return None, e.headers, url
                self.last[host] = time.time()
                return None, getattr(e, "headers", None), url
            except Exception as e:
                last_err = e
                time.sleep(2 * (attempt + 1))
        self.last[host] = time.time()
        return None, None, url


HTTP = PoliteOpener()


def scan_text(text: str) -> dict:
    """Unfiltered pattern scan of an entire stream. No term/passage picking."""
    raw = text if isinstance(text, str) else (text.decode("utf-8", "replace") if text else "")
    tok = {}
    ng = {}
    adj = {}
    bhist = [0] * 256
    ch = {"az": 0, "AZ": 0, "d": 0, "sp": 0, "pu": 0, "o": 0}
    b = raw.encode("utf-8", "replace")
    for byte in b:
        bhist[byte] += 1
    for c in raw:
        o = ord(c)
        if 97 <= o <= 122:
            ch["az"] += 1
        elif 65 <= o <= 90:
            ch["AZ"] += 1
        elif 48 <= o <= 57:
            ch["d"] += 1
        elif c in " \t\n\r":
            ch["sp"] += 1
        elif o < 128:
            ch["pu"] += 1
        else:
            ch["o"] += 1
    words = [w.lower() for w in TOK_RE.findall(raw)]
    for i, w in enumerate(words):
        tok[w] = tok.get(w, 0) + 1
        if i + 1 < len(words):
            a, b2 = words[i], words[i + 1]
            key = a + " " + b2
            ng[key] = ng.get(key, 0) + 1
            ek = a + "|" + b2 if a < b2 else b2 + "|" + a
            adj[ek] = adj.get(ek, 0) + 1
        if i + 2 < len(words):
            t = words[i] + " " + words[i + 1] + " " + words[i + 2]
            ng[t] = ng.get(t, 0) + 1
    return {
        "tok": tok,
        "ng": ng,
        "adj": adj,
        "bhist": bhist,
        "ch": ch,
        "bytes": len(b),
        "docs": 1,
        "tokens": len(words),
    }


def compact_scan(scan: dict, tok_cap=4000, ng_cap=4000, adj_cap=6000) -> dict:
    def top(d, cap):
        if len(d) <= cap:
            return d
        return dict(sorted(d.items(), key=lambda kv: kv[1], reverse=True)[:cap])

    return {
        "tok": top(scan["tok"], tok_cap),
        "ng": top(scan["ng"], ng_cap),
        "adj": top(scan["adj"], adj_cap),
        "bhist": scan["bhist"],
        "ch": scan["ch"],
        "bytes": scan["bytes"],
        "docs": scan["docs"],
        "tokens": scan.get("tokens", 0),
    }


def merge_scan(dst: dict, src: dict) -> None:
    for k, v in (src.get("tok") or {}).items():
        dst.setdefault("tok", {})[k] = dst["tok"].get(k, 0) + v
    for k, v in (src.get("ng") or {}).items():
        dst.setdefault("ng", {})[k] = dst["ng"].get(k, 0) + v
    for k, v in (src.get("adj") or {}).items():
        dst.setdefault("adj", {})[k] = dst["adj"].get(k, 0) + v
    if src.get("bhist"):
        bh = dst.setdefault("bhist", [0] * 256)
        for i, n in enumerate(src["bhist"]):
            bh[i] += n
    if src.get("ch"):
        ch = dst.setdefault("ch", {"az": 0, "AZ": 0, "d": 0, "sp": 0, "pu": 0, "o": 0})
        for k, v in src["ch"].items():
            ch[k] = ch.get(k, 0) + v
    dst["bytes"] = dst.get("bytes", 0) + src.get("bytes", 0)
    dst["docs"] = dst.get("docs", 0) + src.get("docs", 0)


class Writer:
    def __init__(self):
        self.feed_dir = ROOT / "data" / "feed"
        self.books_dir = ROOT / "data" / "books"
        self.ing_dir = ROOT / "data" / "ingest"
        for d in (self.feed_dir, self.books_dir, self.ing_dir):
            d.mkdir(parents=True, exist_ok=True)
        self.idx = self._read_json(self.ing_dir / "index.json", {
            "v": 1, "updated": None, "count": 0, "books": 0, "streams": 0,
            "scanned": 0, "shards": [], "latest": "data/ingest/latest.jsonl.gz",
            "cursor": {"gutenberg": 0, "standardebooks": 0, "archive": 0, "current": None, "offset": 0},
            "seen": [], "sources": 0,
        })
        self.seen = set(self.idx.get("seen") or [])
        self.cursor = dict(self.idx.get("cursor") or {})
        self.new_feed = 0
        self.new_books = 0
        self.new_streams = 0
        self.latest_lines: list[str] = []
        self.attr_lines: list[str] = []

    def _read_json(self, path: Path, default):
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except Exception:
                return default
        return default

    def remember(self, sid: str) -> bool:
        if sid in self.seen:
            return False
        self.seen.add(sid)
        return True

    def add_batch(self, scan: dict, src: dict):
        batch = compact_scan(scan)
        rec = {
            "src": {
                "id": src.get("id", ""),
                "n": (src.get("n") or src.get("title") or "")[:160],
                "by": (src.get("by") or src.get("authors") or "")[:120],
                "year": src.get("year") or "",
                "url": (src.get("url") or "")[:200],
                "license": (src.get("license") or "")[:80],
                "kind": src.get("kind") or src.get("source") or "",
                "bytes": batch["bytes"],
            },
            "tok": batch["tok"],
            "ng": batch["ng"],
            "adj": batch["adj"],
            "bhist": batch["bhist"],
            "ch": batch["ch"],
            "bytes": batch["bytes"],
            "docs": batch["docs"],
            "t": now_iso(),
        }
        line = json.dumps(rec, separators=(",", ":"), ensure_ascii=False)
        self.latest_lines.append(line)
        attr = {"id": rec["src"]["id"], "n": rec["src"]["n"], "by": rec["src"]["by"],
                "year": rec["src"]["year"], "url": rec["src"]["url"], "license": rec["src"]["license"],
                "kind": rec["src"]["kind"], "bytes": rec["src"]["bytes"], "t": rec["t"]}
        self.attr_lines.append(json.dumps(attr, separators=(",", ":"), ensure_ascii=False))
        self.new_streams += 1
        self.idx["scanned"] = self.idx.get("scanned", 0) + batch["bytes"]
        self.idx["streams"] = self.idx.get("streams", 0) + 1
        if sum(len(x) + 1 for x in self.latest_lines) >= SHARD_CAP:
            self.flush()

    def flush(self):
        # attribution log for the month
        if self.attr_lines:
            month = self.feed_dir / f"{month_key()}.jsonl"
            with month.open("a", encoding="utf-8") as f:
                for line in self.attr_lines:
                    f.write(line + "\n")
            self.attr_lines = []
        # pattern shards rolled at SHARD_CAP, plus a rolling latest
        if self.latest_lines:
            buf, size = [], 0
            written = []
            for line in self.latest_lines:
                n = len(line) + 1
                if buf and size + n > SHARD_CAP:
                    written.append(self._write_shard(buf))
                    buf, size = [], 0
                buf.append(line)
                size += n
            if buf:
                written.append(self._write_shard(buf))
            keep = list(self.latest_lines)
            packed = ("\n".join(keep) + "\n").encode("utf-8")
            while len(gzip.compress(packed, compresslevel=6)) > LATEST_CAP and len(keep) > 1:
                keep = keep[len(keep) // 5 + 1:]
                packed = ("\n".join(keep) + "\n").encode("utf-8")
            (self.ing_dir / "latest.jsonl.gz").write_bytes(gzip.compress(packed, compresslevel=6))
            shards = list(self.idx.get("shards") or [])
            for name in written:
                if name:
                    shards.append("data/ingest/" + name)
            self.idx["shards"] = shards
            self.idx["latest"] = "data/ingest/latest.jsonl.gz"
            self.latest_lines = []
            self._cap_shards()
        # trim seen list (ids only; size cap, not meaning)
        seen = list(self.seen)
        if len(seen) > 50000:
            seen = seen[-40000:]
        self.idx["seen"] = seen
        self.idx["cursor"] = self.cursor
        self.idx["updated"] = now_iso()
        self.idx["count"] = self.idx.get("streams", 0)
        self.idx["books"] = self.idx.get("books", 0)
        self.idx["sources"] = len(self.seen)
        (self.ing_dir / "index.json").write_text(json.dumps(self.idx, indent=2) + "\n", encoding="utf-8")
        # books index pointer
        bidx = {
            "v": 1,
            "updated": self.idx["updated"],
            "books": self.idx.get("books", 0),
            "extracts": self.idx.get("streams", 0),
            "shards": self.idx.get("shards") or [],
            "latest": self.idx.get("latest"),
            "cursor": self.cursor,
        }
        (self.books_dir / "index.json").write_text(json.dumps(bidx, indent=2) + "\n", encoding="utf-8")
        # light feed index
        fidx = {
            "v": 1,
            "updated": self.idx["updated"],
            "count": self.idx.get("streams", 0),
            "months": sorted({p.name[:-6] for p in self.feed_dir.glob("*.jsonl")}),
            "shards": self.idx.get("shards") or [],
            "latest": self.idx.get("latest"),
        }
        (self.feed_dir / "index.json").write_text(json.dumps(fidx, indent=2) + "\n", encoding="utf-8")

    def _write_shard(self, lines):
        if not lines:
            return None
        n = 0
        while True:
            suffix = "" if n == 0 else f"-{n}"
            shard_name = f"shard-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}{suffix}.jsonl.gz"
            shard_path = self.ing_dir / shard_name
            if not shard_path.exists():
                break
            n += 1
        blob = ("\n".join(lines) + "\n").encode("utf-8")
        shard_path.write_bytes(gzip.compress(blob, compresslevel=6))
        return shard_name

    def _cap_shards(self):
        shards = [ROOT / p if not str(p).startswith("/") else Path(p) for p in (self.idx.get("shards") or [])]
        # also accept relative
        paths = []
        for s in (self.idx.get("shards") or []):
            p = ROOT / s if not Path(s).is_absolute() else Path(s)
            if p.exists():
                paths.append((p, p.stat().st_size, s))
        total = sum(sz for _, sz, _ in paths)
        while total > TOTAL_PATTERNS_CAP and len(paths) > 1:
            p, sz, s = paths.pop(0)
            try:
                p.unlink()
            except OSError:
                pass
            total -= sz
        self.idx["shards"] = [s for _, _, s in paths]


def decode(data: bytes | None) -> str:
    if not data:
        return ""
    if data[:2] == b"\x1f\x8b":
        try:
            data = gzip.decompress(data)
        except Exception:
            pass
    for enc in ("utf-8", "utf-8-sig", "latin-1"):
        try:
            return data.decode(enc)
        except Exception:
            continue
    return data.decode("utf-8", "replace")


def json_get(url, min_gap=0.4):
    data, headers, final = HTTP.get(url, min_gap=min_gap)
    if not data:
        return None
    try:
        return json.loads(decode(data))
    except Exception:
        return None


# ----- feed sources (polite) -----
def harvest_feeds(w: Writer, deadline: float):
    def maybe_stop():
        return time.time() >= deadline

    # OpenAlex random sample
    if not maybe_stop():
        j = json_get(f"https://api.openalex.org/works?sample=25&per-page=25&mailto={urllib.parse.quote(MAILTO)}", 0.3)
        for it in ((j or {}).get("results") or []):
            sid = "openalex:" + str(it.get("id") or it.get("doi") or "")
            if not sid.endswith(":") and w.remember(sid):
                blob = json.dumps(it, ensure_ascii=False)
                w.add_batch(scan_text(blob), {
                    "id": sid, "title": (it.get("display_name") or it.get("title") or "")[:160],
                    "authors": ", ".join(a.get("author", {}).get("display_name", "") for a in (it.get("authorships") or [])[:6]),
                    "year": it.get("publication_year") or "",
                    "url": it.get("doi") or it.get("id") or "",
                    "license": ((it.get("open_access") or {}).get("oa_status") or ""),
                    "kind": "openalex",
                })
                w.new_feed += 1

    if not maybe_stop():
        j = json_get(f"https://api.crossref.org/works?rows=20&query=the&offset={random.randint(0,5000)}&mailto={urllib.parse.quote(MAILTO)}", 0.3)
        items = ((j or {}).get("message") or {}).get("items") or []
        for it in items:
            doi = it.get("DOI") or ""
            sid = "crossref:" + doi
            if doi and w.remember(sid):
                w.add_batch(scan_text(json.dumps(it, ensure_ascii=False)), {
                    "id": sid, "title": " ".join(it.get("title") or [])[:160],
                    "authors": ", ".join((a.get("family") or "") for a in (it.get("author") or [])[:6]),
                    "year": ((it.get("issued") or {}).get("date-parts") or [[None]])[0][0],
                    "url": "https://doi.org/" + doi, "license": "", "kind": "crossref",
                })
                w.new_feed += 1

    if not maybe_stop():
        j = json_get("https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=*&format=json&pageSize=20&sort=DATE_DESC", 0.3)
        for it in ((j or {}).get("resultList") or {}).get("result") or []:
            sid = "europepmc:" + str(it.get("id") or it.get("doi") or "")
            if not sid.endswith(":") and w.remember(sid):
                w.add_batch(scan_text(json.dumps(it, ensure_ascii=False)), {
                    "id": sid, "title": it.get("title") or "",
                    "authors": it.get("authorString") or "",
                    "year": it.get("pubYear") or "",
                    "url": it.get("doi") and ("https://doi.org/" + it["doi"]) or "",
                    "license": it.get("license") or "", "kind": "europepmc",
                })
                w.new_feed += 1

    if not maybe_stop():
        # Wikipedia random pages (several)
        for _ in range(6):
            if maybe_stop():
                break
            j = json_get("https://en.wikipedia.org/api/rest_v1/page/random/summary", 0.2)
            if not j:
                continue
            sid = "wikipedia:" + str(j.get("title") or "")
            if j.get("title") and w.remember(sid):
                w.add_batch(scan_text(json.dumps(j, ensure_ascii=False)), {
                    "id": sid, "title": j.get("title"), "url": j.get("content_urls", {}).get("desktop", {}).get("page") or j.get("canonicalurl") or "",
                    "license": "CC BY-SA 4.0", "kind": "wikipedia",
                })
                w.new_feed += 1

    if not maybe_stop():
        data, _, _ = HTTP.get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson", 0.2)
        if data:
            sid = "usgs-quake:" + month_key() + ":" + str(int(time.time()) // 7200)
            if w.remember(sid):
                w.add_batch(scan_text(decode(data)), {
                    "id": sid, "title": "USGS earthquakes 2.5+ (day)",
                    "url": "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
                    "license": "US government public domain", "kind": "usgs-quake",
                })
                w.new_feed += 1
        data, _, _ = HTTP.get("https://volcanoes.usgs.gov/hans-public/api/volcano/getVolcanoes", 0.2)
        if data:
            sid = "usgs-volcano:catalog"
            # rescan catalog occasionally; always fold the stream
            w.add_batch(scan_text(decode(data)), {
                "id": sid, "title": "USGS volcano catalog",
                "url": "https://volcanoes.usgs.gov/hans-public/api/volcano/getVolcanoes",
                "license": "US government public domain", "kind": "usgs-volcano",
            })
            w.remember(sid)
            w.new_feed += 1

    if not maybe_stop():
        off = random.randint(0, 300000)
        j = json_get(f"https://api.gbif.org/v1/species?offset={off}&limit=40", 0.3)
        if j:
            sid = "gbif:offset:" + str(off)
            if w.remember(sid):
                w.add_batch(scan_text(json.dumps(j, ensure_ascii=False)), {
                    "id": sid, "title": "GBIF species offset " + str(off),
                    "url": f"https://api.gbif.org/v1/species?offset={off}&limit=40",
                    "license": "GBIF data (often CC0/CC-BY)", "kind": "gbif",
                })
                w.new_feed += 1

    if not maybe_stop():
        j = json_get(f"https://api.gdeltproject.org/api/v2/doc/doc?query=sourceCountry:US&mode=ArtList&maxrecords=30&format=json&sort=DateDesc", 0.3)
        if j:
            # scan the list payload (headlines/summaries/links only — that's what the API returns)
            sid = "gdelt:" + datetime.now(timezone.utc).strftime("%Y%m%d%H")
            if w.remember(sid):
                w.add_batch(scan_text(json.dumps(j, ensure_ascii=False)), {
                    "id": sid, "title": "GDELT DOC 2.0 recent headlines",
                    "url": "https://api.gdeltproject.org/api/v2/doc/doc",
                    "license": "GDELT open", "kind": "gdelt",
                })
                w.new_feed += 1

    if not maybe_stop():
        data, _, _ = HTTP.get("https://export.arxiv.org/api/query?search_query=all&start=0&max_results=20&sortBy=submittedDate&sortOrder=descending", 0.5)
        if data:
            sid = "arxiv:newest:" + datetime.now(timezone.utc).strftime("%Y%m%d%H")
            if w.remember(sid):
                w.add_batch(scan_text(decode(data)), {
                    "id": sid, "title": "arXiv newest (all categories)",
                    "url": "https://export.arxiv.org/api/query",
                    "license": "arXiv API terms; abstracts", "kind": "arxiv",
                })
                w.new_feed += 1

    # Official RSS — scan headline/summary/link/date only (the feed stream itself)
    for name, url, terms in NEWS_FEEDS:
        if maybe_stop():
            break
        data, _, _ = HTTP.get(url, 0.4)
        if not data:
            continue
        sid = "rss:" + name + ":" + datetime.now(timezone.utc).strftime("%Y%m%d%H")
        if w.remember(sid):
            w.add_batch(scan_text(decode(data)), {
                "id": sid, "title": name + " official RSS",
                "url": url, "license": terms, "kind": "news-rss",
            })
            w.new_feed += 1

    if not maybe_stop():
        j = json_get("https://openlibrary.org/search.json?q=subject:science&limit=20", 0.3)
        if j and w.remember("openlibrary:subject:science:" + month_key()):
            w.add_batch(scan_text(json.dumps(j, ensure_ascii=False)), {
                "id": "openlibrary:subject:science:" + month_key(),
                "title": "Open Library subject discovery",
                "url": "https://openlibrary.org/search.json",
                "license": "Open Library metadata; no lending",
                "kind": "openlibrary",
            })
            w.new_feed += 1


# ----- books: Gutenberg bulk (mirroring permitted) + Standard Ebooks bulk; IA polite -----
def load_gutenberg_catalog():
    data, _, _ = HTTP.get(GB_CATALOG, 0.0)
    if not data:
        return []
    raw = gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data
    text = raw.decode("utf-8", "replace")
    rows = list(csv.DictReader(io.StringIO(text)))
    # Text items only
    out = []
    for r in rows:
        typ = (r.get("Type") or r.get("type") or "").strip().lower()
        if typ and typ not in ("text", "dataset"):
            # Gutenberg catalog uses Text
            if typ != "text":
                continue
        try:
            gid = int(r.get("Text#") or r.get("TEXT") or r.get("id") or 0)
        except Exception:
            continue
        if gid <= 0:
            continue
        lang = (r.get("Language") or r.get("language") or "").lower()
        out.append({
            "id": gid,
            "title": (r.get("Title") or r.get("title") or "").strip(),
            "authors": (r.get("Authors") or r.get("Author") or r.get("authors") or "").strip(),
            "language": lang,
            "issued": r.get("Issued") or r.get("issued") or "",
        })
    return out


def harvest_gutenberg(w: Writer, deadline: float):
    if time.time() >= deadline:
        return 0
    cats = load_gutenberg_catalog()
    if not cats:
        print("gutenberg: catalog unavailable", file=sys.stderr)
        return 0
    random.shuffle(cats)  # exploration-weighted, not alphabetical
    done = 0
    start = int(w.cursor.get("gutenberg") or 0)
    # skip recently seen by id
    for book in cats:
        if time.time() >= deadline:
            break
        sid = "gutenberg:" + str(book["id"])
        if not w.remember(sid):
            continue
        url = GB_TEXT.format(id=book["id"])
        data, _, _ = HTTP.get(url, min_gap=0.0, retries=2)  # no artificial throttle; mirroring is permitted
        if not data:
            continue
        text = decode(data)
        # discard raw after scan
        scan = scan_text(text)
        del text
        del data
        w.add_batch(scan, {
            "id": sid,
            "title": book["title"],
            "authors": book["authors"],
            "year": (book.get("issued") or "")[:10],
            "url": url,
            "license": "Project Gutenberg (public domain in the US; see book header)",
            "kind": "gutenberg",
        })
        w.new_books += 1
        w.idx["books"] = w.idx.get("books", 0) + 1
        w.cursor["gutenberg"] = book["id"]
        w.cursor["current"] = book["title"][:80]
        w.cursor["offset"] = done + 1
        done += 1
    return done


def parse_opds_links(xml_bytes: bytes):
    books = []
    try:
        root = ET.fromstring(xml_bytes)
    except Exception:
        return books
    ns = {"a": "http://www.w3.org/2005/Atom", "opds": "http://opds-spec.org/2010/catalog"}
    # handle default xmlns
    def tag(el):
        return el.tag.split("}")[-1] if "}" in el.tag else el.tag
    entries = [e for e in root.iter() if tag(e) == "entry"]
    for e in entries:
        title = ""
        author = ""
        href = ""
        eid = ""
        for c in list(e):
            tn = tag(c)
            if tn == "title" and c.text:
                title = c.text.strip()
            elif tn == "author":
                for n in list(c):
                    if tag(n) == "name" and n.text:
                        author = n.text.strip()
            elif tn == "id" and c.text:
                eid = c.text.strip()
            elif tn == "link":
                typ = (c.attrib.get("type") or "")
                rel = (c.attrib.get("rel") or "")
                h = c.attrib.get("href") or ""
                # prefer epub or xhtml/text
                if "epub" in typ or h.endswith(".epub"):
                    href = h
                elif not href and ("text" in typ or "xhtml" in typ or "html" in typ):
                    href = h
        if href and href.startswith("/"):
            href = "https://standardebooks.org" + href
        if title or href:
            books.append({"id": eid or href or title, "title": title, "authors": author, "url": href})
    return books


def text_from_epub(data: bytes) -> str:
    try:
        zf = zipfile.ZipFile(io.BytesIO(data))
    except Exception:
        return decode(data)
    parts = []
    for name in zf.namelist():
        low = name.lower()
        if low.endswith((".xhtml", ".html", ".htm", ".txt", ".xml")):
            if "nav" in low or "ncx" in low or "container" in low:
                continue
            try:
                parts.append(decode(zf.read(name)))
            except Exception:
                continue
    raw = "\n".join(parts)
    # strip tags cheaply
    return re.sub(r"<[^>]+>", " ", raw)


def harvest_standardebooks(w: Writer, deadline: float):
    if time.time() >= deadline:
        return 0
    data, _, _ = HTTP.get(SE_OPDS, 0.0)
    if not data:
        data, _, _ = HTTP.get(SE_OPDS_ALT, 0.0)
    if not data:
        print("standardebooks: catalog unavailable", file=sys.stderr)
        return 0
    books = parse_opds_links(data)
    random.shuffle(books)
    done = 0
    for book in books:
        if time.time() >= deadline:
            break
        sid = "se:" + (book.get("id") or book.get("url") or book["title"])[:160]
        if not w.remember(sid):
            continue
        url = book.get("url") or ""
        if not url:
            continue
        blob, _, _ = HTTP.get(url, min_gap=0.0, retries=2)
        if not blob:
            continue
        text = text_from_epub(blob) if (blob[:2] == b"PK" or url.endswith(".epub")) else decode(blob)
        scan = scan_text(text)
        del text
        del blob
        w.add_batch(scan, {
            "id": sid, "title": book.get("title") or "", "authors": book.get("authors") or "",
            "url": url, "license": "CC0 (Standard Ebooks)", "kind": "standardebooks",
        })
        w.new_books += 1
        w.idx["books"] = w.idx.get("books", 0) + 1
        w.cursor["standardebooks"] = sid
        w.cursor["current"] = (book.get("title") or "")[:80]
        done += 1
    return done


def harvest_archive(w: Writer, deadline: float, limit=12):
    """Polite rate. PD/CC texts only. Scan *_djvu.txt and discard."""
    if time.time() >= deadline:
        return 0
    q = 'mediatype:texts AND (licenseurl:"http://creativecommons.org" OR licenseurl:"https://creativecommons.org" OR licenseurl:"http://creativecommons.org/licenses/publicdomain" OR licenseurl:"https://creativecommons.org/publicdomain" OR licenseurl:*publicdomain*)'
    url = "https://archive.org/advancedsearch.php?" + urllib.parse.urlencode({
        "q": q, "fl[]": "identifier", "fl[]": "title", "output": "json", "rows": str(limit),
        "page": str(random.randint(1, 40)),
    })
    # advancedsearch needs multiple fl[] — build manually
    url = (
        "https://archive.org/advancedsearch.php?q=" + urllib.parse.quote(q)
        + "&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=licenseurl&output=json&rows="
        + str(limit) + "&page=" + str(random.randint(1, 50))
    )
    j = json_get(url, min_gap=IA_GAP_S)
    docs = ((j or {}).get("response") or {}).get("docs") or []
    done = 0
    for d in docs:
        if time.time() >= deadline:
            break
        ident = d.get("identifier") or ""
        lic = (d.get("licenseurl") or "") + ""
        low = lic.lower()
        if ident and "creativecommons" not in low and "publicdomain" not in low and "public-domain" not in low:
            continue
        sid = "archive:" + ident
        if not ident or not w.remember(sid):
            continue
        txt_url = f"https://archive.org/download/{ident}/{ident}_djvu.txt"
        data, _, _ = HTTP.get(txt_url, min_gap=IA_GAP_S, retries=2)
        if not data:
            continue
        text = decode(data)
        scan = scan_text(text)
        del text
        del data
        w.add_batch(scan, {
            "id": sid, "title": d.get("title") or ident,
            "authors": d.get("creator") if isinstance(d.get("creator"), str) else " ".join(d.get("creator") or []),
            "year": d.get("year") or "", "url": txt_url,
            "license": lic or "IA PD/CC (filtered)", "kind": "archive",
        })
        w.new_books += 1
        w.idx["books"] = w.idx.get("books", 0) + 1
        w.cursor["archive"] = ident
        done += 1
    return done


def main():
    t0 = time.time()
    w = Writer()
    feed_deadline = t0 + FEED_BUDGET_S
    book_deadline = t0 + FEED_BUDGET_S + BOOK_BUDGET_S
    try:
        harvest_feeds(w, feed_deadline)
    except Exception as e:
        print("feed error:", e, file=sys.stderr)
    gb = se = ia = 0
    # Leave a window so Gutenberg cannot consume the whole book budget
    # before Standard Ebooks (public new-releases) and polite IA PD/CC texts.
    reserve = min(300, max(60, BOOK_BUDGET_S // 7))
    gb_deadline = max(feed_deadline, book_deadline - reserve)
    try:
        gb = harvest_gutenberg(w, gb_deadline)
    except Exception as e:
        print("gutenberg error:", e, file=sys.stderr)
    try:
        se = harvest_standardebooks(w, book_deadline)
    except Exception as e:
        print("standardebooks error:", e, file=sys.stderr)
    try:
        ia = harvest_archive(w, book_deadline, limit=8)
    except Exception as e:
        print("archive error:", e, file=sys.stderr)
    w.flush()
    elapsed = time.time() - t0
    new_n = w.new_feed + w.new_books
    # machine-readable summary for the workflow commit message
    print(f"INGEST_NEW={new_n}")
    print(f"INGEST_FEED={w.new_feed}")
    print(f"INGEST_BOOKS={w.new_books}")
    print(f"INGEST_GUTENBERG={gb}")
    print(f"INGEST_STANDARDEBOOKS={se}")
    print(f"INGEST_ARCHIVE={ia}")
    print(f"INGEST_STREAMS={w.new_streams}")
    print(f"INGEST_SECONDS={int(elapsed)}")
    print(f"ingest: {new_n} new")
    return 0


if __name__ == "__main__":
    sys.exit(main())
