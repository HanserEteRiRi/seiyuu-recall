"""Prepare the Japanese anime cast index from the public Bangumi Wiki Archive."""

import hashlib
import html
import json
import math
import re
import zipfile
from collections import defaultdict
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/catalog"
CACHE.mkdir(parents=True, exist_ok=True)
DUMP = "dump-2026-12-08.210335Z.zip"
ARCHIVE = CACHE / DUMP
review = json.loads(Path(__file__).with_name("review.json").read_text(encoding="utf8"))
if not ARCHIVE.exists():
    with requests.get(
        "https://github.com/bangumi/Archive/releases/download/archive/" + DUMP,
        stream=True,
        timeout=120,
    ) as r:
        r.raise_for_status()
        temp = ARCHIVE.with_suffix(".part")
        with temp.open("wb") as f:
            for chunk in r.iter_content(1024 * 1024):
                f.write(chunk)
        temp.replace(ARCHIVE)

with ARCHIVE.open("rb") as f:
    sha256 = hashlib.file_digest(f, "sha256").hexdigest()
    if sha256 != "14ab1b09d039aa5c5d2274c6ace8c94c4c6f51b210e76d8ae863c7a7cb5d5eb0":
        raise ValueError("Unexpected or incomplete Bangumi Archive")
z = zipfile.ZipFile(ARCHIVE)


def lines(table, pattern=b""):
    with z.open(table + ".jsonlines") as src:
        for line in src:
            if pattern in line:
                yield json.loads(line)


def field(x, key):
    match = re.search(r"\|" + key + r"[ \t]*=([^\n\r|{}]*)", x["infobox"])
    return html.unescape(match[1].strip()) if match else ""


# Profiles with swapped reading fields, romanized aliases or missing kana.
readings = {
    3890: "おおはら さやか",
    63120: "ななせ つむぎ",
    21044: "かなざわ まい",
    74010: "いちのみや れい",
    22632: "いとう はるか",
    27966: "くさち ふみえ",
    36727: "とまつ ゆきな",
    95924: "いわさき りな",
    26509: "こんどう れいな",
    44250: "おかだ めい",
    4854: "はぎわら えみこ",
    44256: "わたせ ゆづき",
    4171: "たまがわ さきこ",
    56021: "よねざわ あかね",
    4773: "みやざき うい",
    39033: "くりさか みなみ",
    14843: "もり ななこ",
    79488: "もり ふうこ",
    15994: "たなか まりか",
    4079: "みずき じゅん",
    69844: "そのやま ひかり",
    67773: "ひとみ さや",
    5710: "ジェーニャ",
    63623: "ひたか ましろ",
    54888: "りな",
    54889: "みれい",
    54890: "ゆり",
    54891: "しゅり",
    54892: "なつ",
}
people = {}
for p in lines("person", b'"seiyu"'):
    if p["type"] != 1 or "seiyu" not in p["career"] or field(p, "性别") != "女":
        continue
    kana = re.search(r"\[纯假名\|([^\]\r\n]*)\]", p["infobox"])
    p["kana"] = kana[1].strip() if kana else ""
    p["kana"] = " ".join(readings.get(p["id"], p["kana"]).split("/")[0].split())
    if not p["kana"] and re.fullmatch(r"[ぁ-ヿ]+", p["name"]):
        p["kana"] = p["name"]
    people[p["id"]] = p
print("female seiyu", len(people), flush=True)

works = {}
for x in lines("subject", b'"type":2,'):
    if (
        x["type"] != 2
        or x["nsfw"]
        or "日本" not in x["meta_tags"]
        or (x["date"] or "") > "2026-12-08"
    ):
        continue
    score = sum(x["favorite"].values())
    works[x["id"]] = ((x["name_cn"] or x["name"]).strip(), score)
print("anime", len(works), flush=True)

casts = defaultdict(list)
needed = set()
for a in lines("person-characters"):
    sid, pid, cid = a["subject_id"], a["person_id"], a["character_id"]
    if pid == 33677:  # duplicate record for 大谷理美
        pid = 47949
    if pid in people and sid in works:
        casts[pid].append((sid, cid))
        needed.add(cid)
print("cast", len(casts), flush=True)
roles = {
    (x["subject_id"], x["character_id"]): x["type"]
    for x in lines("subject-characters")
    if x["subject_id"] in works and x["character_id"] in needed
}
chars = {
    x["id"]: (field(x, "简体中文名") or x["name"].strip(), x["collects"])
    for x in lines("character")
    if x["id"] in needed and x["role"] == 1
}

data = []
for pid, cast in casts.items():
    p = people[pid]
    if str(pid) in review["exclude"]:
        continue
    if not (
        str(pid) in review["include"]
        or re.search("[ぁ-ヿ]", p["name"] + p["kana"])
        or re.search("日本|声優|県", p["infobox"] + p["summary"])
    ):
        continue
    top = []
    for sid, cid in cast:
        if cid not in chars or (sid, cid) not in roles:
            continue
        work, views = works[sid]
        char, stars = chars[cid]
        if not work or not char or char == p["name"]:
            continue
        part = roles[sid, cid]
        score = (
            {1: 1, 2: 0.46, 3: 0.12}.get(part, 0.10)
            * (1 + math.sqrt(views))
            * (1 + math.log1p(stars))
        )
        top.append((score, work, char, cid))
    chosen = []
    seen = set()
    for score, work, char, cid in sorted(top, reverse=True):
        if char in seen or cid in seen:
            continue
        seen.update((char, cid))
        chosen.append(
            {"name": char, "work": work, "url": "https://bgm.tv/character/" + str(cid)}
        )
        if len(chosen) >= 12:
            break
    if not chosen:
        continue
    rating = (
        math.log1p(p["collects"]) * 1.7
        + math.log1p(sum(sorted((i[0] for i in top), reverse=True)[:12])) * 0.8
        + math.log1p(len(chosen)) * 0.4
    )
    name = {6839: "劉セイラ", 47249: "白石綾乃", 47266: "蘭笛Saku"}.get(
        pid, p["name"].strip()
    )
    cn = re.split(r"[（(]", field(p, "简体中文名"))[0].strip()
    if not p["kana"]:
        match = re.match(
            r"\s*([^（(]{1,20})[（(]([ぁ-ゖァ-ヿー　 ]{3,19})[、，,）)]", p["summary"]
        )
        if match and "".join(match[1].split()) == name:
            p["kana"] = " ".join(match[2].split())
    data.append(
        (
            rating,
            {
                "id": "bgm-" + str(pid),
                "name": name,
                "cn": cn,
                "kana": p["kana"],
                "photo": "",
                "url": "https://bgm.tv/person/" + str(pid),
                "roles": chosen,
            },
        )
    )
data.sort(key=lambda a: -a[0])
(CACHE / "raw.json").write_text(
    json.dumps([a[1] for a in data], ensure_ascii=False), encoding="utf8"
)
print("indexed", len(data))
