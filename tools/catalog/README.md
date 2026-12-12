# 基础名录

这份离线名录收录在日本动画中有角色记录的女性声优。它与系列辞书独立生成，合并时请使用人物 ID。个人以日语配音活动为筛选依据，不限制国籍。

本次产物包含 3,390 位声优、17,472 条代表角色记录和 3,247 张可用于练习的离线照片。180 位常见声优均有照片。143 位因原站缺图、仅有插画、图片尺寸不足或人脸难以辨认等原因暂未配图。3,090 条提供简体中文姓名，2,864 条提供假名。照片采用 2026 年 12 月 12 日抓取时的人物资料图，重跑时原站图片可能更新。已逐张目检缩略图以筛查非真人头像，未逐一向经纪公司核验照片身份。部分历史资料图有固有文字或水印。

## 来源与范围

使用 [Bangumi Wiki Archive](https://github.com/bangumi/Archive) 的 [2026 年 12 月 8 日快照](https://github.com/bangumi/Archive/releases/download/archive/dump-2026-12-08.210335Z.zip)。脚本校验文件 SHA-256 后，在本地关联人物、出演记录、动画、角色和角色重要程度。每条人物记录的 `url` 指向原资料页，`roles[].url` 指向角色页，已保存照片的 `imageUrl` 记录实际图床链接。人物照片经 [Bangumi API](https://bangumi.github.io/api/) 的 `/v0/persons/{id}/image?type=medium` 获取，转为最大 400 × 550 像素的 WebP 缩略图，保留原始宽高比。

筛选条件包括个人、职业含 `seiyu`、资料明确标注女性、至少一条已关联的日本动画出演记录。动画须有“日本”公共标签，排除标注 NSFW 和档案日期之后的条目。再根据姓名、读音、简介中的日语信息与人工检查剔除其他语言的配音条目。`review.json` 记录人工复核的纳入和排除项。大谷理美的两条重复档案合并为 `bgm-47949`。

中文名来自人物资料，去掉括号内职业说明。假名优先采用原始读音，部分取自人物简介开头的姓名注音、罗马字及词条别名。补充核对了 [渡瀬結月](https://anime.eiga.com/person/101654/)、[森風子](https://www.animatetimes.com/tag/details.php?id=26746) 和 [トゲナシトゲアリ成员](https://www.universal-music.co.jp/togenashitogeari/biography/) 的读音。无可靠记录时留空。

每人选取最多 12 个不同角色，主角优先，兼顾作品收藏总量和角色收藏量。人物顺序综合人物收藏量、代表角色热度和出演角色数，前 180 位有照片的声优标记为常见。该顺序仅用于学习，和官方排名无关。资料依赖社区维护，可能有遗漏和误记。仅从事游戏配音、缺少性别或职业标记、缺少出演关联的声优可能未被收录。

照片仅供本地识记。头像、照片及原始作品的权利归各自权利人，公开访问和署名不等于获得再分发许可。对外发布前请另行确认授权。

## 重新生成

在项目根目录运行以下 PowerShell 命令。使用 Python 3.11 或以上版本，安装 requests 和 Pillow。请遵守 [Bangumi User Agent 建议](https://github.com/bangumi/api/blob/master/docs-raw/user%20agent.md)，按实际开发者信息填写标识。

```powershell
python -m pip install requests Pillow
python tools/catalog/index.py
$env:BGM_USER_AGENT = 'YOUR_ID/BubeiSeiyu/1.0 (Windows)'
python tools/catalog/photos.py --limit 4000
python tools/catalog/check.py --sheets
```

第一次执行会下载约 473 MB 的压缩档案。中间文件及图片来源缓存位于 `.cache/catalog/`，应用运行无需这些文件。`--limit` 为按名录顺序处理的人数上限，超过人数会自动截断。下载器复用现有缩略图，每秒最多发起 5 次 API 请求。省略该参数只根据本地照片更新 `public/data/base.json`。如果更新快照，请同步核对下载文件名、日期上界和校验值。

检查脚本验证 ID 和姓名唯一性、角色关联、图像格式、图片哈希去重和常见人数。`--sheets` 在缓存目录生成按人物 ID 标识的缩略图联系表。请目检新增或更新的头像，将插画、合照、严重遮挡等不适合作练习题的 ID 加入 `skip-images.json`，再运行 `python tools/catalog/photos.py` 和 `python tools/catalog/check.py`。未通过检查的缩略图移入缓存，系列辞书仍在使用的文件会保留。缺图人物的 `photo` 留空，不能用作看图识人试题。
