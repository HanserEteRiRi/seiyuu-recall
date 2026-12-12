# 三个系列的声优名单

本次从 14 部动画、游戏的演职员表选取主要成员与部分配角，共计 313 人、327 条配音记录。已检查 313 张照片的缩略图。本名单保留曾经配音的声优，代表作品只选取一部分。

| 辞书 | 人数 | 记录数 | 范围 |
| --- | ---: | ---: | --- |
| imas | 210 | 211 | 本家、百万现场、闪耀色彩、学园偶像大师、灰姑娘女孩等 |
| lovelive | 66 | 66 | μ’s、Aqours、虹咲、Liella!、莲之空等 |
| bandori | 50 | 50 | 少女乐团派对、MyGO!!!!!、Ave Mujica 等 |

同一个人可进入多本辞书。双海亚美与双海真美均由下田麻美配音。优木雪菜分别收录第二季的楠木ともり与 NEXT SKY 的林鼓子。今井莉莎、白金燐子和三峰结华也保留历任配音。

## 来源和更新

- [Bangumi](https://bgm.tv/) 演职员表通过 [公开 API](https://github.com/bangumi/api) 查询。selection.json 中 id 为作品编号，roles 的键为角色编号，actors 为核对过的声优编号。修改选角时同时核对作品、角色和演员，脚本在三者关联缺失时会停止。
- labels.json 的中文名与假名来自 [Bangumi Archive](https://github.com/bangumi/Archive/releases/tag/archive) 的 dump-2026-12-08.210335Z.zip。喜多日菜子、氷渡香名江缺中文标签，保留原名。3 人缺中文名、13 人缺假名。薮島朱音和絵森彩没有填写性别字段，按 Liella! 成员保留。
- 生成数据中的 url 指向人物条目，roles[].url 指向相应作品演职员表，imageUrl 记录 Bangumi 人物照片来源。照片的权利归各权利人所有，对外分发前应确认授权。

从项目根目录运行以下命令，使用 Python 3.12、requests 和 Pillow。联网请求可通过 BGM_USER_AGENT 环境变量设置客户端标识与联系方式。已有 labels.json 时，可以省去重新提取标签的步骤。

~~~powershell
python -m pip install requests Pillow
python tools/series/build.py
~~~

脚本串行获取演职员表，缓存在 .cache/series/<作品编号>.json。如需更新某部作品，可先将对应缓存移出目录。下载照片最多同时运行四个任务，每次请求前等待至少 0.6 秒。优先复用 public/photos/series 和 public/photos/base 的同编号文件，生成 public/data/series.json。下载失败时打印 Missing 并保留空照片字段，重跑即可重试。首次生成后应检查新照片，确认真人头像、缺图和角色名。

若需用本地 Bangumi Archive ZIP 重新提取标签，运行以下命令。

~~~powershell
python tools/series/labels.py .cache/catalog/archive.zip
python tools/series/build.py
~~~
