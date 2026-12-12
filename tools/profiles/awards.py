"""Optional refresh of the official Seiyu Awards winners index."""
import json
import time
import unicodedata
from pathlib import Path

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/profiles"
CACHE.mkdir(parents=True, exist_ok=True)

PRIZES = {
    "主演女優賞": "最佳女主角奖", "主演声優賞": "主演声优奖",
    "助演女優賞": "最佳女配角奖", "サブキャラクター女優賞": "最佳女配角奖",
    "助演声優賞": "助演声优奖", "新人女優賞": "新人女声优奖",
    "新人声優賞": "新人声优奖", "歌唱賞": "歌唱奖",
    "パーソナリティ賞": "主持奖", "功労賞": "功劳奖", "特別功労賞": "特别功劳奖",
    "高橋和枝賞": "高桥和枝奖", "富山敬・高橋和枝賞": "富山敬·高桥和枝奖",
    "キッズ・ファミリー賞": "儿童家庭奖", "キッズファミリー賞": "儿童家庭奖",
    "外国映画・ドラマ賞": "海外影视配音奖", "ゲーム賞": "游戏奖",
    "インフルエンサー賞": "影响力奖", "最多得票賞": "最高票数奖",
    "海外ファン賞": "海外粉丝奖", "特別賞": "特别奖",
    "MVS": "最有价值声优奖", "MVS（Most Valuable Seiyu）": "最有价值声优奖",
}
catalog = json.loads((ROOT / "public/data/catalog.json").read_text(encoding="utf8"))
def normalized(value):
    return unicodedata.normalize("NFKC", "".join(value.split()))


names = {normalized(c["name"]): (c["id"], c["name"]) for c in catalog}
assert len(names) == len(catalog)
awards = []
with requests.Session() as session:
    for number in range(1, 21):
        url = f"https://www.seiyuawards.jp/winning/winning_{number:02d}/index.php"
        page = CACHE / f"awards-{number}.html"
        if not page.exists():
            time.sleep(0.6)
            response = session.get(url, timeout=20)
            response.raise_for_status()
            page.write_bytes(response.content)
        soup = BeautifulSoup(page.read_bytes(), "html.parser")
        if not soup.select(".vaFlexWrap .vaBox p"):
            raise ValueError(f"Check the markup of {url}")
        for entry in soup.select(".vaBox p"):
            heading = entry.find_previous("h5")
            prize = PRIZES.get(heading.get_text(strip=True)) if heading else None
            name = normalized(next(entry.stripped_strings, ""))
            if prize and name in names:
                awards.append([*names[name], number, prize])
Path(__file__).with_name("awards.json").write_text(
    json.dumps(awards, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n["), encoding="utf8"
)
print(len(awards), "individual awards")
