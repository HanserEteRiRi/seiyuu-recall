"""Refresh Chinese and kana labels using a local Bangumi Archive ZIP."""

import json
import re
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
works = json.loads((HERE / "selection.json").read_text(encoding="utf8"))
characters = {int(key): value for w in works for key, value in w["roles"].items()}
actors = {aid for w in works for char in w["roles"].values() for aid in char["actors"]}


def field(pat, info):
    m = re.search(pat, info)
    return m[1].strip() if m else ""


labels = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    for kind, wanted in [("person", actors), ("character", characters)]:
        index = {}
        labels[kind] = index
        with z.open(kind + ".jsonlines") as src:
            for line in src:
                entry = json.loads(line)
                if entry["id"] not in wanted:
                    continue
                info = entry["infobox"]
                cn = field(r"\|简体中文名[ \t]*=([^\r\n]*)", info)
                row = {"cn": cn} if cn else {}
                if kind == "person":
                    gender = field(r"\|性别[ \t]*=([^\r\n]*)", info)
                    if gender != "女":
                        print(entry["name"], "gender", gender)
                    kana = field(r"\[纯假名\|([^\]]+)\]", info)
                    if kana:
                        row["kana"] = kana
                if row:
                    index[entry["id"]] = row
                else:
                    print(kind, entry["name"], "missing label")
        print(kind, len(index), len(wanted))
(HERE / "labels.json").write_text(
    json.dumps(labels, ensure_ascii=False, indent=2), encoding="utf8"
)
