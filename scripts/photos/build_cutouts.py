#!/usr/bin/env python3
"""
Player cutouts: turns freely licensed Wikipedia / Wikimedia Commons photos into
uniform, studio-style headshots, so every player avatar on the site looks like
part of one set.

For each player in the configured leagues (ESPN rosters):
  1. find their Wikipedia article and lead image (strict matching: the article
     must describe a footballer and the birth year must match when known);
     when the lead image fails a check below, try up to ALT_TRIES other
     free-licence photos of the player from the same article;
  2. detect the face and its landmarks; reject group shots, profiles, tiny or
     tilted faces;
  3. rotate and scale so the eyes are level, the same distance apart and at the
     same height in every image;
  4. remove the background (person segmentation, keeping only the subject);
  5. apply one gentle colour normalisation;
  6. save a 256x256 transparent WebP and record the source, author and licence.

Runs incrementally: processed players and recent misses are skipped, and a
time budget stops the run cleanly so the next run continues where it left off.

Output (in --out):
  index.json   {espn_id: {f, n, page, file, a, l, lu, v}}  (served to the site)
  state.json   misses and source URLs (pipeline only)
  p/<id>.webp  the cutouts

Licences: CC BY / CC BY-SA images require credit, and edited versions of
CC BY-SA images are shared under the same licence. The site credits every
image (author, licence, link) on the player page and on /credits.
"""
from __future__ import annotations

import argparse
import base64
import html
import io
import json
import math
import os
import re
import sys
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import requests
from PIL import Image

PIPE_VERSION = 3
REPO_URL = f"https://github.com/{os.environ.get('GITHUB_REPOSITORY', 'halfspace-live/halfspace-live.github.io')}"
UA = f"HalfspacePhotoPipeline/1.0 (+{REPO_URL}; player cutouts from free-licence photos)"
ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer"
WIKI_API = "https://en.wikipedia.org/w/api.php"
DEFAULT_LEAGUES = "eng.1,esp.1,ger.1,ita.1,fra.1,por.1,ned.1,usa.1,ksa.1,eng.2"
MISS_RETRY_DAYS = 21
# Face detail (Laplacian variance over the face, on the 256px output). Below
# this, cutouts are soft, smeared or have something in front of the face;
# calibrated on the first 1,540 cutouts (about the lowest 1.5%).
MIN_SHARPNESS = 60.0
BLOCKLIST = Path(__file__).with_name("blocked.txt")
ALT_TRIES = 3  # other photos from the article to try when the lead image fails
# File names that are rarely a portrait of the player.
NOT_PORTRAIT = re.compile(r"logo|crest|badge|emblem|kit|shirt|jersey|stadium|arena|signature|autograph|map|flag|trophy|cup_final|squad|team|line-?up|statue|mural|banner|poster|stamp|card", re.I)
FREE_LICENCE = re.compile(r"^(cc0|cc[- ]by|public domain|pd|attribution|gfdl|fal|copyrighted free use)", re.I)

S = 256  # output size
EYE_DIST = 0.18 * S  # distance between the eyes in the output
EYE_Y = 0.44 * S  # height of the eye line (leaves headroom above the hair)

session = requests.Session()
session.headers["User-Agent"] = UA


def log(*a):
    print(*a, flush=True)


def get_json(url, params=None, tries=5):
    for i in range(tries):
        try:
            r = session.get(url, params=params, timeout=30)
            if r.status_code == 429:
                wait = int(r.headers.get("retry-after") or 30)
                log(f"  429 from {url.split('/')[2]}, waiting {wait}s")
                time.sleep(min(wait, 120))
                continue
            r.raise_for_status()
            return r.json()
        except requests.RequestException as e:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))
            log(f"  retry {url.split('/')[2]}: {e}")
    return None


# ---------------------------------------------------------------- players


def roster_players(leagues: list[str]) -> dict[str, dict]:
    players: dict[str, dict] = {}
    for lg in leagues:
        try:
            js = get_json(f"{ESPN}/{lg}/teams")
        except Exception as e:  # noqa: BLE001
            log(f"! {lg}: teams failed: {e}")
            continue
        teams = [t["team"] for t in (js.get("sports", [{}])[0].get("leagues", [{}])[0].get("teams", []))]
        log(f"{lg}: {len(teams)} teams")
        for t in teams:
            try:
                r = get_json(f"{ESPN}/{lg}/teams/{t['id']}/roster")
            except Exception as e:  # noqa: BLE001
                log(f"! roster {t.get('displayName')}: {e}")
                continue
            for a in r.get("athletes", []):
                pid = str(a.get("id") or "")
                if not pid or pid in players:
                    continue
                dob = a.get("dateOfBirth") or ""
                year = int(dob[:4]) if re.match(r"^\d{4}", dob) else None
                players[pid] = {
                    "id": pid,
                    "name": a.get("displayName") or a.get("fullName") or "",
                    "full": a.get("fullName") or "",
                    "year": year,
                    "team": t.get("displayName"),
                    "league": lg,
                }
            time.sleep(0.15)
    return players


# ---------------------------------------------------------------- wikipedia

FOOTBALLER = re.compile(r"footballer|soccer player|association football", re.I)


def candidates(p: dict) -> list[str]:
    out: list[str] = []
    for n in dict.fromkeys([p["name"].strip(), p["full"].strip()]):
        if not n:
            continue
        if p["year"]:
            out.append(f"{n} (footballer, born {p['year']})")
        out += [f"{n} (footballer)", n]
    return list(dict.fromkeys(out))


def accept(desc: str | None, year: int | None) -> bool:
    if not desc or not FOOTBALLER.search(desc):
        return False
    m = re.search(r"born (\d{4})", desc)
    born = int(m.group(1)) if m else None
    if year and born:
        return born == year
    if not year and born:
        return born >= datetime.now().year - 44
    return True


def wiki_lookup(players: list[dict]) -> dict[str, dict]:
    """espn id -> {page, file, src, w, h}"""
    titles: list[str] = []
    for p in players:
        titles += candidates(p)
    titles = list(dict.fromkeys(titles))
    pages: dict[str, dict] = {}
    for i in range(0, len(titles), 50):
        chunk = titles[i : i + 50]
        js = get_json(
            WIKI_API,
            {
                "action": "query",
                "format": "json",
                "formatversion": "2",
                "redirects": "1",
                "prop": "pageimages|description",
                "piprop": "thumbnail|name",
                "pithumbsize": "960",
                "titles": "|".join(chunk),
            },
        )
        q = (js or {}).get("query", {})
        alias = {n["from"]: n["to"] for n in q.get("normalized", []) + q.get("redirects", [])}
        by_title = {pg["title"]: pg for pg in q.get("pages", [])}
        for t in chunk:
            final = t
            for _ in range(3):
                final = alias.get(final, final)
            pg = by_title.get(final)
            if pg and not pg.get("missing"):
                pages[t] = pg
        time.sleep(1.0)
        if (i // 50) % 20 == 0:
            log(f"  wikipedia: {min(i + 50, len(titles))}/{len(titles)} titles")
    found: dict[str, dict] = {}
    for p in players:
        for t in candidates(p):
            pg = pages.get(t)
            th = (pg or {}).get("thumbnail")
            if th and th.get("source") and accept(pg.get("description"), p["year"]):
                found[p["id"]] = {"page": pg["title"], "file": pg.get("pageimage"), "src": th["source"], "w": th.get("width"), "h": th.get("height")}
                break
    return found


def strip_html(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def attributions(files: list[str]) -> dict[str, dict]:
    out: dict[str, dict] = {}
    files = [f for f in dict.fromkeys(files) if f]
    for i in range(0, len(files), 50):
        chunk = files[i : i + 50]
        js = get_json(
            WIKI_API,
            {
                "action": "query",
                "format": "json",
                "formatversion": "2",
                "prop": "imageinfo",
                "iiprop": "extmetadata",
                "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl",
                "titles": "|".join(f"File:{f}" for f in chunk),
            },
        )
        for pg in (js or {}).get("query", {}).get("pages", []):
            md = ((pg.get("imageinfo") or [{}])[0]).get("extmetadata", {})
            name = pg["title"].split(":", 1)[-1].replace(" ", "_")
            out[name] = {
                "a": strip_html(md.get("Artist", {}).get("value", ""))[:120],
                "l": strip_html(md.get("LicenseShortName", {}).get("value", "")),
                "lu": md.get("LicenseUrl", {}).get("value", ""),
            }
        time.sleep(1.0)
    return out


def ascii_lower(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def alt_photos(page: str, name: str, lead_file: str | None) -> list[dict]:
    """Other free-licence photos of the player in their article, newest first.

    Only JPEGs whose file name contains the player's surname, that don't look
    like logos, kits, stadiums or team photos, and are at least 400px tall.
    Group shots that slip through are rejected later by the face checks.
    """
    js = get_json(WIKI_API, {"action": "query", "format": "json", "formatversion": "2", "prop": "images", "imlimit": "50", "titles": page})
    titles = [im["title"] for pg in (js or {}).get("query", {}).get("pages", []) for im in pg.get("images", [])]
    parts = [t for t in re.split(r"[\s\-]+", ascii_lower(name)) if len(t) >= 3]
    if not parts:
        return []
    surname = parts[-1]
    lead = (lead_file or "").replace(" ", "_").lower()
    keep = []
    for t in titles:
        base = t.split(":", 1)[-1]
        nb = ascii_lower(base).replace(" ", "_")
        if not nb.endswith((".jpg", ".jpeg")) or nb == lead or NOT_PORTRAIT.search(nb) or surname not in nb:
            continue
        keep.append(t)
    if not keep:
        return []
    time.sleep(0.5)
    js = get_json(
        WIKI_API,
        {
            "action": "query",
            "format": "json",
            "formatversion": "2",
            "prop": "imageinfo",
            "iiprop": "url|size|extmetadata",
            "iiurlwidth": "960",
            "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl",
            "titles": "|".join(keep[:20]),
        },
    )
    out = []
    for pg in (js or {}).get("query", {}).get("pages", []):
        ii = (pg.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        lic = strip_html(md.get("LicenseShortName", {}).get("value", ""))
        if not lic or not FREE_LICENCE.search(lic) or (ii.get("height") or 0) < 400:
            continue
        file = pg["title"].split(":", 1)[-1].replace(" ", "_")
        years = [int(y) for y in re.findall(r"(?<!\d)(20[0-3]\d)(?!\d)", file)]
        out.append(
            {
                "file": file,
                "src": ii.get("thumburl") or ii.get("url"),
                "a": {"a": strip_html(md.get("Artist", {}).get("value", ""))[:120], "l": lic, "lu": md.get("LicenseUrl", {}).get("value", "")},
                "year": max(years) if years else 0,
            }
        )
    out.sort(key=lambda x: -x["year"])
    return out[:ALT_TRIES]


# ---------------------------------------------------------------- imaging


class Processor:
    def __init__(self):
        import mediapipe as mp
        from rembg import new_session

        self.fd = mp.solutions.face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.6)
        self.seg = new_session("u2net_human_seg")

    def process(self, rgb: np.ndarray) -> tuple[Image.Image | None, str]:
        import cv2
        from rembg import remove

        h, w = rgb.shape[:2]
        res = self.fd.process(rgb)
        dets = res.detections or []
        if not dets:
            return None, "no-face"
        boxes = []
        for d in dets:
            bb = d.location_data.relative_bounding_box
            boxes.append((bb.width * w * bb.height * h, d))
        boxes.sort(key=lambda x: -x[0])
        area, det = boxes[0]
        if len(boxes) > 1 and boxes[1][0] > 0.45 * area:
            return None, "several-faces"
        bb = det.location_data.relative_bounding_box
        if bb.width * w < 56:
            return None, "face-too-small"
        kp = det.location_data.relative_keypoints
        # mediapipe: 0 right eye, 1 left eye (subject's), 2 nose tip, 3 mouth
        e1 = np.array([kp[0].x * w, kp[0].y * h])
        e2 = np.array([kp[1].x * w, kp[1].y * h])
        nose = np.array([kp[2].x * w, kp[2].y * h])
        left, right = (e1, e2) if e1[0] < e2[0] else (e2, e1)  # as seen in the image
        d = np.linalg.norm(right - left)
        if d < 14:
            return None, "face-too-small"
        roll = math.degrees(math.atan2(right[1] - left[1], right[0] - left[0]))
        if abs(roll) > 28:
            return None, "tilted"
        mid = (left + right) / 2
        yaw = abs(nose[0] - mid[0]) / d
        if yaw > 0.5:
            return None, "profile"

        # Similarity transform: eyes level, EYE_DIST apart, centred at (S/2, EYE_Y).
        # Work at 2x for a cleaner mask, then downscale.
        k = 2
        scale = (EYE_DIST * k) / d
        M = cv2.getRotationMatrix2D((float(mid[0]), float(mid[1])), roll, scale)
        M[0, 2] += (S * k) / 2 - mid[0]
        M[1, 2] += EYE_Y * k - mid[1]
        size = (S * k, S * k)
        warped = cv2.warpAffine(rgb, M, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        valid = cv2.warpAffine(np.full((h, w), 255, np.uint8), M, size, flags=cv2.INTER_NEAREST, borderValue=0)
        # The avatar circle must be (almost) fully covered by the photo.
        yy, xx = np.mgrid[0 : S * k, 0 : S * k]
        circle = (xx - S * k / 2) ** 2 + (yy - S * k / 2) ** 2 <= (S * k * 0.48) ** 2
        cover = (valid[circle] > 0).mean()
        if cover < 0.9:
            return None, "tight-crop"

        mask = remove(Image.fromarray(warped), session=self.seg, only_mask=True)
        m = np.array(mask).astype(np.float32) / 255.0
        m *= valid.astype(np.float32) / 255.0
        # Keep only the subject: the connected region that contains the face.
        bin_ = (m > 0.5).astype(np.uint8)
        n, lab = cv2.connectedComponents(bin_)
        fx, fy = int(S * k / 2), int(EYE_Y * k + EYE_DIST * k * 0.6)
        keep = lab[min(fy, S * k - 1), fx]
        if keep == 0:
            return None, "mask-missed-face"
        subject = (lab == keep).astype(np.float32)
        subject = cv2.dilate(subject, np.ones((5, 5), np.uint8))
        m *= subject
        fg = m.mean()
        if fg < 0.12 or fg > 0.92:
            return None, f"mask-{'small' if fg < 0.12 else 'full'}"
        # Background must be gone above the shoulders: the top corners, beside
        # the head, should be (almost) empty. Leftover stands, boards or
        # bystanders show up here.
        Sk = S * k
        corners = np.concatenate([m[: int(0.34 * Sk), : int(0.2 * Sk)].ravel(), m[: int(0.34 * Sk), int(0.8 * Sk) :].ravel()])
        if corners.mean() > 0.12:
            return None, "background-left"
        face_box = m[int(EYE_Y * k - EYE_DIST * k * 0.6) : int(EYE_Y * k + EYE_DIST * k * 1.3), int(S * k / 2 - EYE_DIST * k * 0.7) : int(S * k / 2 + EYE_DIST * k * 0.7)]
        if face_box.size == 0 or face_box.mean() < 0.65:
            return None, "mask-cut-face"
        m = cv2.GaussianBlur(m, (3, 3), 0)

        img = normalise_colour(warped, m)
        rgba = np.dstack([img, (m * 255).astype(np.uint8)])
        out = Image.fromarray(rgba, "RGBA").resize((S, S), Image.LANCZOS)
        if face_sharpness(out) < MIN_SHARPNESS:
            return None, "blurry"
        return out, "ok"


def normalise_colour(rgb: np.ndarray, m: np.ndarray) -> np.ndarray:
    """Even out brightness and contrast without touching hue.

    Works on lightness only (CIELAB L), measured on the subject, so a red or
    green kit can never tint the face (balancing all three channels over the
    whole body did exactly that). Then a very small, capped warm/cool
    correction taken from the face alone.
    """
    import cv2

    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    sel = m > 0.6
    if sel.sum() < 500:
        return rgb
    L = lab[..., 0]
    lo, hi = np.percentile(L[sel], [1, 99])
    if hi - lo > 30:
        stretched = (L - lo) * (235.0 / (hi - lo)) + 10
        L = L * 0.6 + stretched * 0.4
    # Keep the overall exposure close to a common mid-level (face-height band).
    h = m.shape[0]
    band = sel.copy()
    band[: int(0.3 * h)] = False
    band[int(0.62 * h) :] = False
    if band.sum() > 200:
        shift = np.clip(138 - float(np.median(L[band])), -18, 18)
        L = L + shift * 0.5
        # Face colour cast: nudge a/b towards a typical skin balance, capped hard.
        for ch, target in ((1, 140.0), (2, 146.0)):
            d = np.clip(target - float(np.median(lab[..., ch][band])), -7, 7)
            lab[..., ch] += d * 0.7
    lab[..., 0] = L
    out = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
    return out


def contact_sheet(paths: list[Path], cols=10, cell=72) -> bytes:
    rows = max(1, math.ceil(len(paths) / cols))
    sheet = Image.new("RGB", (cols * cell, rows * cell), (28, 30, 36))
    for i, p in enumerate(paths):
        try:
            im = Image.open(p).convert("RGBA").resize((cell, cell), Image.LANCZOS)
        except Exception:  # noqa: BLE001
            continue
        bg = Image.new("RGBA", (cell, cell), (60, 66, 110, 255))
        bg.alpha_composite(im)
        sheet.paste(bg.convert("RGB"), ((i % cols) * cell, (i // cols) * cell))
    buf = io.BytesIO()
    sheet.save(buf, "JPEG", quality=70)
    return buf.getvalue()


# ---------------------------------------------------------------- main


def face_sharpness(im: Image.Image) -> float:
    """Detail in the face area of a finished cutout (eyes sit at a fixed place)."""
    import cv2

    a = np.array(im.convert("RGBA"))
    n = a.shape[0]
    y0, y1, x0, x1 = int(0.36 * n), int(0.66 * n), int(0.36 * n), int(0.64 * n)
    g = cv2.cvtColor(a[y0:y1, x0:x1, :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
    keep = a[y0:y1, x0:x1, 3] > 200
    if keep.sum() < 50:
        return 0.0
    return float(cv2.Laplacian(g, cv2.CV_32F)[keep].var())


def load_blocklist() -> set[str]:
    """Source files a person rejected after review (masks, hands over faces...)."""
    if not BLOCKLIST.exists():
        return set()
    out = set()
    for line in BLOCKLIST.read_text(encoding="utf-8").splitlines():
        line = line.split("#", 1)[0].strip()
        if line:
            out.add(line.replace(" ", "_"))
    return out


def fetch_and_process(proc, src: str):
    """Download one image and run it through the processor: (image | None, reason)."""
    try:
        r = session.get(src, timeout=30)
        if r.status_code == 429:
            time.sleep(int(r.headers.get("retry-after") or 30))
            return None, "rate-limited"
        r.raise_for_status()
        rgb = np.array(Image.open(io.BytesIO(r.content)).convert("RGB"))
        return proc.process(rgb)
    except Exception as e:  # noqa: BLE001
        return None, f"error:{type(e).__name__}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="photos-out")
    ap.add_argument("--leagues", default=os.environ.get("LEAGUES") or DEFAULT_LEAGUES)
    ap.add_argument("--max-new", type=int, default=int(os.environ.get("MAX_NEW") or 4000))
    ap.add_argument("--time-budget", type=float, default=float(os.environ.get("TIME_BUDGET_MIN") or 80), help="minutes")
    ap.add_argument("--sheet", action="store_true", help="print a base64 contact sheet of this run's cutouts to the log")
    args = ap.parse_args()
    t0 = time.time()
    out = Path(args.out)
    (out / "p").mkdir(parents=True, exist_ok=True)
    index = json.loads((out / "index.json").read_text()) if (out / "index.json").exists() else {}
    state = json.loads((out / "state.json").read_text()) if (out / "state.json").exists() else {"miss": {}}
    now = time.time()

    blocked = load_blocklist()
    # Re-check existing cutouts: drop blocklisted sources and ones that fail the
    # sharpness check (added after they were made); those players are retried,
    # alternates included.
    dropped = 0
    for pid, e in list(index.items()):
        path = out / e["f"]
        bad = (e.get("file") or "").replace(" ", "_") in blocked
        if not bad and path.exists():
            try:
                bad = face_sharpness(Image.open(path)) < MIN_SHARPNESS
            except Exception:  # noqa: BLE001
                bad = True
        if bad:
            index.pop(pid)
            if path.exists():
                path.unlink()
            state["miss"].pop(pid, None)
            dropped += 1
    log(f"re-check: dropped {dropped} cutouts (blocklist or blurry)")

    leagues = [s.strip() for s in args.leagues.split(",") if s.strip()]
    players = roster_players(leagues)
    log(f"players in rosters: {len(players)}")

    def due(pid: str) -> bool:
        e = index.get(pid)
        if e and e.get("v") == PIPE_VERSION and (out / e["f"]).exists():
            return False
        mm = state["miss"].get(pid)
        # Players whose lead photo failed before alternates existed get one retry now.
        if mm and not mm.get("alt") and mm.get("r") != "no-article-photo":
            return True
        return not (mm and now - mm["t"] < MISS_RETRY_DAYS * 86400)

    todo = [p for p in players.values() if due(p["id"])][: args.max_new]
    log(f"to look up: {len(todo)} (already done: {sum(1 for p in players if p in index)})")
    found = wiki_lookup(todo) if todo else {}
    log(f"wikipedia matches: {len(found)}/{len(todo)}")
    for p in todo:
        if p["id"] not in found:
            state["miss"][p["id"]] = {"t": now, "r": "no-article-photo"}
            old = index.pop(p["id"], None)
            if old and (out / old["f"]).exists():
                (out / old["f"]).unlink()

    attrib = attributions([f["file"] for f in found.values()]) if found else {}
    proc = Processor() if found else None
    reasons: dict[str, int] = {}
    made: list[Path] = []
    for i, (pid, f) in enumerate(found.items()):
        if time.time() - t0 > args.time_budget * 60:
            log(f"time budget reached after {i} images; the next run continues")
            break
        a = attrib.get((f["file"] or "").replace(" ", "_"), {})
        im, why, src_file = None, "", f["file"]
        if (f["file"] or "").replace(" ", "_") in blocked:
            why = "blocked"
        elif a.get("l") and not FREE_LICENCE.search(a["l"]):
            why = "licence"
        else:
            im, why = fetch_and_process(proc, f["src"])
            if why == "rate-limited":
                continue
        tried_alt = False
        if im is None:
            # The lead image failed: try other photos of the player from the article.
            try:
                alts = alt_photos(f["page"], players[pid]["name"], f["file"])
            except Exception:  # noqa: BLE001
                alts = []
            for alt in alts:
                if alt["file"] in blocked:
                    continue
                tried_alt = True
                time.sleep(0.25)
                im2, why2 = fetch_and_process(proc, alt["src"])
                if im2 is not None:
                    im, src_file, a = im2, alt["file"], alt["a"]
                    why = "ok-alt"
                    break
        reasons[why] = reasons.get(why, 0) + 1
        if im is None:
            state["miss"][pid] = {"t": now, "r": why, "alt": True, "alts": tried_alt}
            # A cutout from an older pipeline version that no longer passes is dropped.
            old = index.pop(pid, None)
            if old and (out / old["f"]).exists():
                (out / old["f"]).unlink()
        else:
            path = out / "p" / f"{pid}.webp"
            im.save(path, "WEBP", quality=82, method=6)
            made.append(path)
            index[pid] = {"f": f"p/{pid}.webp", "n": players[pid]["name"], "page": f["page"], "file": src_file, **a, "v": PIPE_VERSION}
            state["miss"].pop(pid, None)
        time.sleep(0.25)
        if i % 100 == 0:
            log(f"  {i}/{len(found)} processed · {len(made)} cutouts · {reasons}")

    # Drop players no longer on any roster? Keep them: they still appear in old match line-ups.
    (out / "index.json").write_text(json.dumps(index, separators=(",", ":"), ensure_ascii=False))
    (out / "state.json").write_text(json.dumps(state, separators=(",", ":")))
    summary = {
        "players": len(players),
        "with_cutout": sum(1 for p in players if p in index),
        "new_cutouts": len(made),
        "reasons": reasons,
        "minutes": round((time.time() - t0) / 60, 1),
        "at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    log("SUMMARY " + json.dumps(summary))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as fh:
            fh.write(f"## Player cutouts\n\n- Players in rosters: **{summary['players']}**\n- With a cutout: **{summary['with_cutout']}**\n- New this run: **{summary['new_cutouts']}**\n- Rejections: `{json.dumps(reasons)}`\n")
    if args.sheet and made:
        b = base64.b64encode(contact_sheet(made[:120])).decode()
        log("CONTACT_SHEET_BEGIN")
        for j in range(0, len(b), 4000):
            log(b[j : j + 4000])
        log("CONTACT_SHEET_END")


if __name__ == "__main__":
    sys.exit(main())
