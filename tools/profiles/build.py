"""Build compact, offline profile details for the existing catalog (Python 3.11+)."""
import hashlib
import html
import json
import re
import unicodedata
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / ".cache/catalog/dump-2026-12-08.210335Z.zip"
DIGEST = "14ab1b09d039aa5c5d2274c6ace8c94c4c6f51b210e76d8ae863c7a7cb5d5eb0"
DATA = ROOT / "public/data"
DATE = "2026-12-08"


def rows(archive, table, marker=b""):
    with archive.open(table + ".jsonlines") as src:
        for line in src:
            if marker in line:
                yield json.loads(line)


def clean(value):
    return " ".join(html.unescape(value).split())


def info(person):
    return {k.strip(): clean(v) for k, v in
            re.findall(r"^\|([^=\r\n]+)=([^\r\n]+)", person["infobox"], re.M)
            if v.strip() and len(v.strip()) <= 44 and not re.search(r"[{}\[\]<>]|https?:", v)}


def birthday(value):
    raw = re.sub(r"\s|\([^)]*\)", "", unicodedata.normalize("NFKC", value))
    if re.fullmatch(r"(?:19|20)\d\d(?:年(?:\d{1,2}月)?|-\?\?-\?\?)?", raw):
        return raw[:4] + "年" + (raw[5:] if raw.endswith("月") else "")
    match = re.fullmatch(r"(?:([\d?]{3,4})[-./年])?(\d{1,2})[-./月](\d{1,2})日?", raw)
    if not match:
        return ""
    year, month, day = match.groups()
    year = year if year and year.isdigit() else ""
    try:
        parsed = date(int(year or 2000), int(month), int(day))
    except ValueError:
        return ""
    if not 1850 <= parsed.year <= 2026:
        return ""
    return (year + "年" if year else "") + f"{parsed.month}月{parsed.day}日"


# These titles span many years. Credits in later episodes cannot be dated by premiere.
LONG_RUNNING = {"航海王", "名侦探柯南", "海螺小姐", "蜡笔小新", "樱桃小丸子",
                "哆啦A梦", "哆啦A梦 大山版", "面包超人", "忍者乱太郎", "火影忍者疾风传",
                "龙珠Z", "银魂", "宝可梦", "精灵宝可梦", "火影忍者", "死神"}


def work_history(archive, catalog):
    # Join on person, character and subject. Do not guess the date from a title alone.
    works = {}
    for s in rows(archive, "subject", b'"type":2,'):
        if (s["type"] != 2 or s["nsfw"] or "日本" not in s["meta_tags"]
                or not s["date"] or s["date"] > DATE or not re.match(r"(19|20)\d\d-", s["date"])):
            continue
        works[s["id"]] = (clean(s["name_cn"] or s["name"]), s["date"][:4], sum(s["favorite"].values()))

    casts = defaultdict(list)
    needed = set()
    for r in rows(archive, "person-characters"):
        pid, sid, cid = r["person_id"], r["subject_id"], r["character_id"]
        if pid == 33677:  # Same duplicate as tools/catalog/index.py
            pid = 47949
        if pid in catalog and sid in works:
            casts[pid].append((sid, cid))
            needed.add(cid)
    characters = {}
    for c in rows(archive, "character"):
        if c["id"] in needed and c["role"] == 1:
            characters[c["id"]] = info(c).get("简体中文名") or clean(c["name"])

    history = {}
    for pid, person in catalog.items():
        ranked = {(r["url"], clean(r["work"])): index for index, r in enumerate(person["roles"])}
        candidates = []
        for sid, cid in casts[pid]:
            title, year, views = works[sid]
            role = characters.get(cid, "")
            if role.startswith(("参与配音", "其他配音", "声の出演")):
                role = "参与配音"
            if re.match(r"旁白\s*[(（]", role):
                role = "旁白"
            if (not title or not role or role == person["name"] or len(title) > 65
                    or len(role) > 34 or re.search(r"https?:|[<>{}]", title + role)):
                continue
            rank = ranked.get((f"https://bgm.tv/character/{cid}", title), 100)
            if role == "参与配音":
                rank = 200
            if title in LONG_RUNNING:
                rank += 300
            candidates.append((rank, -views, year, sid, cid, title, role))
        entries = []
        seen = set()
        for rank, _, year, sid, cid, title, role in sorted(candidates):
            if year in seen or cid in seen or role in seen or title in seen:
                continue
            if title in LONG_RUNNING and entries:
                continue
            text = f"在《{title}》中为{role}配音。" if role != "参与配音" else f"参与《{title}》的配音。"
            if role == "旁白":
                text = f"担任《{title}》的旁白。"
            if title in LONG_RUNNING:
                text = f"《{title}》首播。她在该系列中为{role}配音，具体参与年份未详。"
            entries.append({"year": year, "text": text,
                            "url": f"https://bgm.tv/subject/{sid}/characters"})
            seen.update((year, cid, title, role))
            if len(entries) >= (7 if person.get("common") else 5):
                break
        history[pid] = entries
    return history


PREFECTURES = (
    "北海道|东京都|大阪府|京都府|(?:青森|岩手|宫城|秋田|山形|福岛|茨城|栃木|群马|埼玉|千叶|"
    "神奈川|新潟|新泻|富山|石川|福井|山梨|长野|岐阜|静冈|爱知|三重|滋贺|兵库|奈良|和歌山|"
    "鸟取|岛根|冈山|广岛|山口|德岛|香川|爱媛|高知|福冈|佐贺|长崎|熊本|大分|宫崎|鹿儿岛|冲绳)县"
)
PLACE_CHARS = str.maketrans("県東宮島馬葉長岡愛賀庫鳥広徳児沖縄沢浜豊郡現", "县东宫岛马叶长冈爱贺库鸟广德儿冲绳泽滨丰郡现")


def facts(person):
    pid = person["id"]
    data = info(person)
    result = {}
    result["生日"] = birthday(data.get("生日", ""))
    for key in ("出身地", "出身", "出身地区", "出生地"):
        if key in data:
            place = data[key].translate(PLACE_CHARS).replace("・", "·")
            result.setdefault("出生地" if key == "出生地" else "出身地", re.sub(r"^日本[ ·，]?", "", place))
    if not result.get("出生地") and not result.get("出身地"):
        summary = person["summary"][:240].translate(PLACE_CHARS)
        origin = re.search(rf"({PREFECTURES})(?:[一-龥]{{1,5}}[市区町村])?出身|出身地[：:\s]+({PREFECTURES})", summary)
        if origin:
            result["出身地"] = origin[1] or origin[2]

    blood = unicodedata.normalize("NFKC", data.get("血型", "")).replace(" ", "")
    if match := re.fullmatch(r"(?:Rh-)?(AB|[ABO])\+?型?", blood):
        result["血型"] = match[1] + "型"
    height = unicodedata.normalize("NFKC", data.get("身高", ""))
    if match := re.fullmatch(r"(\d{3}(?:\.\d+)?) *(?:cm|厘米)?(?:\(.*\))?", height, re.I):
        if 120 <= float(match[1]) <= 200:
            result["身高"] = match[1] + " cm"
    result["事务所"] = data.get("事务所") or data.get("所属事务所")
    result["毕业院校"] = data.get("毕业院校")
    jobs = {"seiyu": "声优", "artist": "音乐人", "actor": "演员", "writer": "作家",
            "mangaka": "漫画家", "illustrator": "插画师", "producer": "制作人"}
    result["职业"] = "、".join(name for code, name in jobs.items() if code in person["career"] or code == "seiyu")
    if roman := re.search(r"\[罗马字\|([a-zA-ZÀ-ž '’.-]{2,38})\]", person["infobox"]):
        result["罗马字"] = clean(roman[1])
    if pid in VERIFIED:
        result.update(VERIFIED[pid][1])
    return [[k, v] for k, v in result.items() if v and v not in ("?", "不明", "无")]


def debuts(person):
    if person["id"] in (4703, 4765):
        return
    box = person["infobox"]
    for field in re.finditer(r"^\|(声优·?|歌手·?)?出道时间=[ \t]*(\{[^}]*\}|[^\r\n]*)", box, re.M):
        kind, value = field.groups()
        for year, job in re.findall(r"((?:19|20)\d{2})年?\s*[（(](声优|歌手|演员)[）)]", value):
            yield year, f"以{job}身份出道。"
        if kind and (match := re.fullmatch(r"((?:19|20)\d{2})年?", value.strip())):
            yield match[1], f"以{kind.rstrip('·')}身份出道。"


def build():
    catalog = {int(c["id"].removeprefix("bgm-")): c for c in
               json.loads((DATA / "catalog.json").read_text(encoding="utf8"))}
    with ARCHIVE.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != DIGEST:
            raise ValueError("Unexpected archive SHA-256")
    with zipfile.ZipFile(ARCHIVE) as archive:
        people = {p["id"]: p for p in rows(archive, "person") if p["id"] in catalog}
        history = work_history(archive, catalog)

    awards = defaultdict(list)
    for key, name, edition, prize in json.loads(Path(__file__).with_name("awards.json").read_text(encoding="utf8")):
        pid = int(key[4:])
        if pid in catalog and catalog[pid]["name"] == name:
            awards[pid, edition].append(prize)
    special = json.loads(Path(__file__).with_name("milestones.json").read_text(encoding="utf8"))
    profiles = {}
    for pid, row in catalog.items():
        person = people[pid]
        career = [{"year": year, "text": text, "url": url} for year, text, url in special.get(row["id"], [])]
        for year, text in debuts(person):
            career.append({"year": year, "text": text, "url": row["url"]})
        for (winner, edition), prizes in awards.items():
            if pid == winner:
                career.append({"year": str(2006 + edition), "text": f"获第{edition}届日本声优奖{'、'.join(prizes)}。",
                               "url": f"https://www.seiyuawards.jp/winning/winning_{edition:02d}/index.php"})
        for event in history[pid]:
            if pid == 4703 and event["year"] == "2005":
                continue
            career.append(event)
        profiles[row["id"]] = {"facts": facts(person), "career": sorted(career, key=lambda e: e["year"])}
    print(Counter(k for profile in profiles.values() for k, v in profile["facts"]))
    print("profiles:", len(profiles), "events:", sum(len(v["career"]) for v in profiles.values()))
    print("no dated event:", [k for k, v in profiles.items() if not v["career"]])
    for profile in profiles.values():
        for event in profile["career"]:
            assert re.fullmatch(r"(19|20)\d\d", event["year"]) and event["url"].startswith("https://")
            assert not re.search(r"[<>]|https?://", event["text"])
        for label, value in profile["facts"]:
            assert label and value and not re.search(r"[<>]|https?://", value)
    (DATA / "profiles.json").write_text(json.dumps(profiles, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


VERIFIED = {
    4703: ("https://www.amuse.co.jp/artist/A8465/index.html", {"事务所": "アミューズクリエイティブスタジオ"}),
    4765: ("https://osawa-inc.co.jp/women/hanazawakana/", {"出身地": "东京都", "事务所": "大沢事務所"}),
    5847: ("https://osawa-inc.co.jp/women/kayanoai/", {"事务所": "大沢事務所"}),
    4244: ("https://www.aoni.co.jp/search/sawashiro-miyuki.html", {"事务所": "青二プロダクション"}),
    40794: ("https://www.aoni.co.jp/search/yomiya-hina.html", {"罗马字": "Youmiya Hina", "事务所": "青二プロダクション"}),
    15497: ("https://www.artsvision.co.jp/talent/14244/", {"出身地": "新潟县", "罗马字": "LYNN"}),
    36024: ("https://www.kenproduction.co.jp/talent/202", {"事务所": "賢プロダクション"}),
    34866: ("https://www.himawari.net/media/?c=%E5%A3%B0%E5%84%AA%E5%87%BA%E6%BC%94", {"事务所": "劇団ひまわり"}),
}


if __name__ == "__main__":
    build()
