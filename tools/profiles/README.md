# 声优资料与经历

本版为 3,398 位声优建立了离线资料，包含 10,213 条按年份排列的经历。资料与照片分开维护，人物 ID 对应 `public/data/catalog.json` 中的 `bgm-数字`。软件在首次打开人物卡片时加载 `public/data/profiles.json`，不会联网获取个人信息。

## 资料范围

- 生日、血型、身高、出身地、出生地、职业、事务所、毕业院校及罗马字主要由 [Bangumi Archive](https://github.com/bangumi/Archive) 的 2026 年 12 月 8 日快照提取。部分地名来自简介中明确写明的出身地。只有月日的记录不会补算出生年份。缺失字段省略，101 人在新增基本资料中仅有职业。部分人物使用事务所公布的资料修正，核对链接在 `build.py` 的 `VERIFIED` 表中。
- 按人物、作品和角色编号关联配音记录，每人选取至多 5 条动画作品经历，常见辞书上限为 7 条。年份采用作品首播年。长篇连载中演员实际加入时间可能更晚，不能由收录的最早一部作品推断出道时间。
- 从 [日本声优奖官网](https://www.seiyuawards.jp/) 的第 1 至 20 届名单按日文姓名匹配个人奖项，同届多个奖合并展示。团体获奖不拆分给个人。其他有年份依据的经历来自人物档案与 [milestones.json](milestones.json) 中的公开来源，包括[牧野由依官网](https://www.yuiyuimakino.com/profile/index.html)等。每条经历保留了链接。
- 资料是有选择的摘录。档案可能存在错漏，事务所等信息也可能发生变化。软件内点击经历可在系统浏览器中查看来源。

## 重建

使用 Python 3.11 或更新版本。在项目根目录执行。若没有 `.cache/catalog/dump-2026-12-08.210335Z.zip`，先按[基础名录说明](../catalog/README.md)运行 `python tools/catalog/index.py` 下载快照。

```powershell
npm.cmd run data
npm.cmd run profiles
npm.cmd test
npm.cmd run package
```

生成脚本校验档案 SHA-256，并复用已保存的 `awards.json`。如需重抓获奖名单，安装 `requests` 和 `beautifulsoup4`，在生成资料前运行 `python tools/profiles/awards.py`。该脚本会复用 `.cache/profiles` 下的网页缓存。更新时检查姓名匹配、奖项翻译和各届标签，避免把同名者或团体错误归给个人。
