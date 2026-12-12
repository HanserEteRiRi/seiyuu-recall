"""Fetch a bounded number of person thumbnails and publish the local JSON index."""

import argparse
import io
import json
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from PIL import Image, ImageOps, ImageStat

root = Path(__file__).resolve().parents[2]
cache = root / ".cache/catalog"
photo = root / "public/photos/base"
photo.mkdir(parents=True, exist_ok=True)
out = root / "public/data/base.json"
out.parent.mkdir(parents=True, exist_ok=True)
args = argparse.ArgumentParser()
args.add_argument(
    "--limit", type=int, default=0, help="fetch this many people in rank order"
)
args.add_argument("--user-agent", default=os.getenv("BGM_USER_AGENT"))
options = args.parse_args()
if options.limit and not options.user_agent:
    args.error("set BGM_USER_AGENT or --user-agent per Bangumi API guidelines")
data = json.loads((cache / "raw.json").read_text(encoding="utf8"))
blocked = set(
    json.loads(Path(__file__).with_name("skip-images.json").read_text(encoding="utf8"))
)
known = {row["id"] for row in data} - blocked
# Keep reviewed rejects and obsolete thumbnails out of the packaged app.
series = out.with_name("series.json")
refs = series.read_text(encoding="utf8") if series.exists() else ""
for item in photo.glob("bgm-*.webp"):
    if item.stem not in known and "photos/base/" + item.name not in refs:
        (cache / "unused").mkdir(exist_ok=True)
        item.replace(cache / "unused" / item.name)
if out.is_file():
    for row in json.loads(out.read_text(encoding="utf8")):
        key = row["id"]
        if (
            key in known
            and row.get("imageUrl")
            and not (cache / (key + ".url")).exists()
        ):
            (cache / (key + ".url")).write_text(row["imageUrl"], encoding="utf8")


def publish():
    count = 0
    for row in data:
        key = row["id"]
        pic = photo / (key + ".webp")
        src = cache / (key + ".url")
        row["photo"] = ""
        row["common"] = False
        if key not in blocked and pic.is_file() and src.is_file():
            row["photo"] = "photos/base/" + pic.name
            row["imageUrl"] = src.read_text(encoding="utf8")
            count += 1
            row["common"] = count <= 180
    tmp = cache / "published.json"
    tmp.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )
    for attempt in range(6):
        try:
            tmp.replace(out)
            break
        except PermissionError:
            if attempt == 5:
                raise
            time.sleep(0.2)
    print("photos", count, "/", len(data), flush=True)


guard = threading.Lock()
next_request = 0
local = threading.local()


def fetch(row):
    global next_request
    key = row["id"]
    dest = photo / (key + ".webp")
    url = cache / (key + ".url")
    if key in blocked or (dest.exists() and url.exists()):
        return
    if not hasattr(local, "session"):
        local.session = requests.Session()
        local.session.headers["User-Agent"] = options.user_agent
    with guard:
        time.sleep(max(0, next_request - time.monotonic()))
        next_request = time.monotonic() + 0.2
    try:
        pid = key[4:]
        r = local.session.get(
            "https://api.bgm.tv/v0/persons/" + pid + "/image?type=medium", timeout=12
        )
        if r.status_code == 429:
            with guard:
                next_request = time.monotonic() + max(
                    20, int(r.headers.get("Retry-After", "30"))
                )
        r.raise_for_status()
        if "/" + pid + "_" not in r.url or "image/" not in r.headers.get(
            "Content-Type", ""
        ):
            raise ValueError("no person photo")
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(r.content))).convert("RGB")
        if min(im.size) < 96 or ImageStat.Stat(im.convert("L")).stddev[0] < 10:
            raise ValueError("too small or blank")
        im.thumbnail((400, 550), Image.Resampling.LANCZOS)
        temp = cache / (key + ".tmp")
        im.save(temp, "WEBP", quality=87)
        url.write_text(r.url, encoding="utf8")
        temp.replace(dest)
    except (
        requests.RequestException,
        OSError,
        ValueError,
        Image.DecompressionBombError,
    ) as exc:
        print(key, str(exc)[:90], flush=True)


publish()
if options.limit:
    with ThreadPoolExecutor(8) as pool:
        for i, _ in enumerate(pool.map(fetch, data[: options.limit])):
            if (i + 1) % 100 == 0:
                publish()
    publish()
