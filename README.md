<div align="center">

# 不背声优 · Seiyuu Recall

**记得角色，却想不起是谁配的？从一部喜欢的动画开始，把角色、名字和真人照片连起来。**

[![Windows 10 / 11 x64](https://img.shields.io/badge/Windows_10_%2F_11-x64-1769aa)](https://github.com/HanserEteRiRi/seiyuu-recall/releases)
![简体中文](https://img.shields.io/badge/简体中文-离线练习-09866f)
![声优人数](https://img.shields.io/badge/女声优-3%2C398_人-7955b6)

[**Windows 版本发布页**](https://github.com/HanserEteRiRi/seiyuu-recall/releases)　·　[界面预览](#界面预览)　·　[辞书收录](#辞书收录)　·　[反馈与纠错](https://github.com/HanserEteRiRi/seiyuu-recall/issues)

![不背声优首页，选择辞书、练习模式并查看今日进度](docs/home.png)

</div>

不背声优是一款简体中文的日本女声优（声優 / CV）记忆与查询工具。可以按动画作品、角色、中文名、日文名或假名查找声优，也可以用四选一小测练习认人。辞书、照片和人物资料随程序提供，四种题型均可离线使用。

## 从第一组开始

1. 版本发布后，在 [Releases](https://github.com/HanserEteRiRi/seiyuu-recall/releases) 的 **Assets** 下下载 `不背声优.exe`，双击运行。无需解压源码。
2. 打开「辞书」，从「常见女声优」开始，或挑选喜欢的系列。预览名单后，点「选用这本辞书」。
3. 回到「学习」，选一种题型或直接开始「混合练习」。默认每组 10 题，每日目标 20 题。

> 适用于 Windows 10 / 11 x64，需要 .NET Framework 4.8 和 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。程序未做代码签名。查看外部资料来源时需要联网。

| 想练什么 | 选择题型 |
| :--- | :--- |
| 看演出名单时，能想起本人长什么样 | 看名字选照片 |
| 看活动合照时，能认出哪位是她 | 看照片选名字 |
| 看到喜欢的角色，能说出配音演员 | 看角色选声优 |
| 看到声优名字，能想起她配过谁 | 看声优选角色 |

用鼠标或 <kbd>1</kbd> 至 <kbd>4</kbd> 作答，照片可放大。选「不认识」会显示答案并记入错题。**答完后再点任一选项**，就能查阅那位声优的角色和经历，不影响得分。按 <kbd>Esc</kbd> 关闭资料或暂停练习，按空格或 <kbd>Enter</kbd> 继续。

## 界面预览

**试试这道题：哪位是小原好美？**

![看名字选照片，按数字键选择四张真人照片中的一张](docs/quiz.png)



| 选辞书 · 搜索角色和作品 | 查资料 · 对照名字与照片 |
| :---: | :---: |
| [![辞书选择与名单筛选](docs/books.png)](docs/books.png) | [![声优基本信息](docs/basic.png)](docs/basic.png) |
| **读经历 · 了解配音生涯** | **继续练习 · 回到上次进度** |
| [![人物经历](docs/career.png)](docs/career.png) | [![恢复未完成的练习](docs/resume.png)](docs/resume.png) |

## 辞书收录

| v1.1.0 辞书 | 声优人数 | 可练照片题 |
| :--- | ---: | ---: |
| 常见女声优 | 180 | 180 |
| 偶像大师（THE IDOLM@STER） | 210 | 210 |
| Love Live! | 66 | 66 |
| BanG Dream! | 50 | 50 |
| **所有女声优（去重）** | **3,398** | **3,255** |

各辞书有重叠，同一位声优共享学习进度。「所有女声优」指本版完整名录，主要收录有日语动画配音记录的女性及系列选角。暂无适用照片的 143 位仍可参加文字题。

共收录 **17,735 条出演关联**。只有作品署名、缺少角色名的记录仅供查阅。同一角色有多位配音演员时，出题会避开其他正确人选。

## 复习与存档

- **间隔复习**　优先复习到期声优，再认识新面孔。答错后 10 分钟到期，连续答对后间隔依次为 1、3、7、14、30、60、120 天。首页「待复习」汇总所有辞书。
- **专项练习**　在「错题本」重练上次答错的题型，答对即移出。也可以只练「收藏」中的声优，在「统计」查看近七天学习量和各题型正确率。
- **中途退出**　作答、设置和收藏自动保存。重启后可继续上次练习，开始新一组也会保留已答题目的记录。同组不重复同一位声优，人数不足时题量会相应减少。

<details>
<summary><strong>升级或换电脑，怎样保留进度？</strong></summary>

v1.1 沿用 v1.0 的本地档案，位置为 `%LOCALAPPDATA%\BubeiShengyou\Profile`。

换电脑前，从右上角「学习设置」导出 JSON，再到新电脑恢复。备份包含进度、每日记录、分题型统计、错题、收藏和设置，**不含当前未完成的一组**。确认恢复后会覆盖现有记录。

</details>

## 资料来源与纠错

基础名录来自 [Bangumi Wiki Archive](https://github.com/bangumi/Archive)（2026 年 12 月 8 日快照），系列和照片来自 [Bangumi 公开 API](https://github.com/bangumi/api)。补充角色参考 [踏切時間演职员记录](https://www.mau2.com/anime/fumikirijikan) 和 [WEB ザテレビジョン](https://thetv.jp/person/2000040687/)。

人物与角色页保留来源链接。若发现照片错配、同名混淆或出演记录遗漏，请在 [Issues](https://github.com/HanserEteRiRi/seiyuu-recall/issues) 附上声优名、相关作品和可核对的出处。照片权利归原权利人所有。若需另行分发，请自行核实授权。首页使用[原创插画](docs/artwork.md)。

## 开发与验证

使用 Node.js 24、Python 3.12、Windows 自带的 .NET Framework C# 编译器。首次构建需联网获取 npm 依赖和指定版本的 WebView2 SDK。构建脚本核对 SDK 的 SHA-256，随后会复用缓存。

```powershell
npm.cmd ci
npm.cmd run data
npm.cmd run dev
```

```powershell
npm.cmd test
npm.cmd run package
npm.cmd run smoke
$p = Start-Process -FilePath '.\release\不背声优.exe' -ArgumentList '--smoke .cache\wintest\home.png' -WindowStyle Hidden -PassThru -Wait
$p.ExitCode
Get-Content .cache\wintest\home.json
```

- `npm.cmd test` 验证离线资源、五本辞书、四种题型、混合出题的全员覆盖、错题重练、间隔复习与备份校验。
- `npm.cmd run package` 先合并名录，再编译前端，最后通过 `desktop/build.mjs` 嵌入资源，生成 Windows x64 单文件 `release/不背声优.exe`。程序通过 WebView2 在内存中按需读取压缩包里的本地资源。
- `npm.cmd run smoke` 使用本机 Edge 的无头模式检查导航和筛选的位置、资料标签、四种题型答后的全部选项，以及在未答题、已答题和整组答完时关闭进程后重启的状态。截图位于 `.cache/screens/`。上面的 Windows 原生启动检查另用独立的测试档案，不影响正式学习记录。
- [声优详细资料与经历](tools/profiles/README.md) 可通过 `npm.cmd run profiles` 从本地档案生成。资料与答题数据分开打包，第一次查看人物详情时才读取，用于查阅的原始页面需要联网。
- 数据抓取和核对步骤见[基础名录](tools/catalog/README.md)及[系列辞书](tools/series/README.md)。更新数据后重新打包即可。运行软件无需下载器、开发工具或 `.cache`。
- [AGENTS.md](AGENTS.md) 保存本项目的子模型分工要求。
