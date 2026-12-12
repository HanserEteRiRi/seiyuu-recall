import io
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/series"
PUBLIC = ROOT / "public"
CACHE.mkdir(parents=True, exist_ok=True)


def get(url):
    for i in range(3):
        time.sleep(0.6 + 2 * i)
        try:
            r = requests.get(
                url,
                timeout=20,
                headers={
                    "User-Agent": os.getenv(
                        "BGM_USER_AGENT", "OfflineSeiyuu/1.0 (personal study)"
                    )
                },
            )
            if r.status_code in (403, 404):
                break
            r.raise_for_status()
            return r
        except requests.RequestException:
            pass
    raise RuntimeError(url)


def cast(id):
    p = CACHE / f"{id}.json"
    if not p.exists():
        data = get(f"https://api.bgm.tv/v0/subjects/{id}/characters").json()
        p.write_text(json.dumps(data, ensure_ascii=False), encoding="utf8")
    return json.loads(p.read_text(encoding="utf8"))


def roster():
    people = {}
    labels = json.loads(
        Path(__file__).with_name("labels.json").read_text(encoding="utf8")
    )
    for info in json.loads(
        Path(__file__).with_name("selection.json").read_text(encoding="utf8")
    ):
        sid = info["id"]
        characters = {str(c["id"]): c for c in cast(sid)}
        for cid, c in info["roles"].items():
            actors = {a["id"]: a for a in characters[cid]["actors"]}
            for aid in c["actors"]:
                a = actors[aid]
                im = a.get("images") or {}
                person = people.setdefault(
                    aid,
                    {
                        "id": f"bgm-{aid}",
                        "name": a["name"],
                        "url": f"https://bgm.tv/person/{aid}",
                        "photo": "",
                        "imageUrl": im.get("medium", ""),
                        "roles": [],
                    },
                )
                person.update(labels["person"].get(str(aid), {}))
                person["roles"].append(
                    {
                        "name": labels["character"].get(cid, {}).get("cn", c["name"]),
                        "work": info["work"],
                        "url": f"https://bgm.tv/subject/{sid}/characters",
                        "book": info["book"],
                    }
                )
    return list(people.values())


def photo(p):
    for folder in ["series", "base"]:
        rel = f"photos/{folder}/{p['id']}.webp"
        if (PUBLIC / rel).is_file():
            origin = (
                ROOT
                / ".cache"
                / ("catalog" if folder == "base" else "series")
                / (p["id"] + ".url")
            )
            if origin.exists():
                p["imageUrl"] = origin.read_text(encoding="utf8").strip()
            with Image.open(PUBLIC / rel) as im:
                im.load()
            p["photo"] = rel
            return
    url = p["imageUrl"]
    if url:
        for link in dict.fromkeys([url, url.replace("/r/400/", "/")]):
            try:
                with Image.open(io.BytesIO(get(link).content)) as im:
                    if min(im.size) < 90:
                        continue
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    im.thumbnail((480, 640))
                    p["photo"] = f"photos/series/{p['id']}.webp"
                    tmp = CACHE / (p["id"] + ".webp")
                    im.save(tmp, quality=87)
                    tmp.replace(PUBLIC / p["photo"])
                    (CACHE / (p["id"] + ".url")).write_text(link, encoding="utf8")
                    p["imageUrl"] = link
                    return
            except (RuntimeError, OSError) as exc:
                print(exc, flush=True)
    p["photo"] = ""
    print("Missing", p["name"], p["url"], flush=True)


if __name__ == "__main__":
    (PUBLIC / "photos/series").mkdir(parents=True, exist_ok=True)
    (PUBLIC / "data").mkdir(parents=True, exist_ok=True)
    people = roster()
    print("Cast", len(people), flush=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(photo, people))
    tmp = CACHE / "published.json"
    tmp.write_text(json.dumps(people, ensure_ascii=False, indent=2), encoding="utf8")
    tmp.replace(PUBLIC / "data/series.json")
    print("Photos", sum(bool(p["photo"]) for p in people))
