"""Check the packaged catalogue offline. Optionally render contact sheets for review."""

import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

from PIL import Image, ImageDraw

args = argparse.ArgumentParser()
args.add_argument(
    "--sheets",
    action="store_true",
    help="render numbered sheets for manual verification",
)
args = args.parse_args()
root = Path(__file__).resolve().parents[2]
cache = root / ".cache/catalog"
cache.mkdir(parents=True, exist_ok=True)
data = json.loads((root / "public/data/base.json").read_text(encoding="utf8"))
blocked = set(
    json.loads(Path(__file__).with_name("skip-images.json").read_text(encoding="utf8"))
)
for key in ("id", "name"):
    dup = [value for value, count in Counter(x[key] for x in data).items() if count > 1]
    if dup:
        raise ValueError(f"duplicate {key} {dup}")
seen = {}
count = 0
common = 0
sheets = []
for row in data:
    key = row["id"]
    pid = key.removeprefix("bgm-")
    assert pid.isdigit() and row["url"] == "https://bgm.tv/person/" + pid, key
    assert row["name"] and 1 <= len(row["roles"]) <= 12, key
    assert all(
        r["name"] and r["work"] and r["url"].startswith("https://bgm.tv/character/")
        for r in row["roles"]
    ), key
    if not row["photo"]:
        assert not row["common"], key
        continue
    assert row["photo"] == "photos/base/" + key + ".webp" and key not in blocked, key
    assert (
        row["imageUrl"].startswith("https://lain.bgm.tv/")
        and "/" + pid + "_" in row["imageUrl"]
    ), key
    path = root / "public" / row["photo"]
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest not in seen, (key, seen.get(digest))
    seen[digest] = key
    with Image.open(path) as image:
        assert image.format == "WEBP" and min(image.size) >= 96, key
        image.load()
        if args.sheets:
            i = count % 150
            if i == 0:
                page = Image.new("RGB", (1300, 1100), "#111111")
                sheets.append(page)
            x, y = i % 13 * 100, i // 13 * 91
            image.thumbnail((99, 75))
            page.paste(image, (x, y))
            ImageDraw.Draw(page).text((x, y + 75), pid, fill="white")
    count += 1
    common += int(row["common"])

for j, page in enumerate(sheets):
    page.save(cache / f"sheet-{j + 1:02}.jpg", quality=90)
assert common == min(180, count)
print(
    f"People {len(data)}, common {common}, roles {sum(len(row['roles']) for row in data)}, photos {count}, missing {len(data) - count}."
)
