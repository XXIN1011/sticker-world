# 造景贴纸

在手机或电脑浏览器里对照成品，用镊子拖贴零件。本地发布清单包含三套场景，共 798 片贴纸、28 页、42 个区域。

| 套装 | 贴纸 | 纸页 | 区域 |
| --- | ---: | ---: | ---: |
| [秋日精灵野餐会](https://xxin1011.github.io/sticker-world/?kit=picnic) | 293 | 3 | 12 |
| [潮汐小镇](https://xxin1011.github.io/sticker-world/?kit=tide-town) | 200 | 22 | 13 |
| [花季里的七个秘密](content/kits/flower-secrets-hd/kit.json) | 305 | 3 | 17 |

## 本地运行

使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

打开终端显示的地址，在首页选套装。默认打开《秋日精灵野餐会》，地址后加 `?kit=tide-town` 可直达《潮汐小镇》。用同一局域网中的手机打开时，可以运行 `npm run dev -- --host 0.0.0.0`，再访问终端显示的 Network 地址。

## 十分钟接入第一套样例

已安装依赖后，在仓库根目录执行。命令适用于 PowerShell 和 Linux。

~~~sh
npm run kit:new -- window-garden
npm run kit:build -- window-garden
npm run kit:check -- window-garden
npm run kit:preview -- window-garden
npm run kit:play -- window-garden
~~~

1. new 把[两片可玩模板](templates/window-garden/)复制到 `content/kits/window-garden/`。同名目录不会被覆盖。用自己的 kit.json、layout.json、base.png 和 stickers/ 下的独立透明 PNG 替换示例内容。
2. build 单套打包，check 校验源图和图集。preview 生成 `art-check/kits/window-garden/index.html`，包含整页、合成、目标 ID 和黑白底独立图片。play 在开发服务器中显式打开草稿，使用终端给出的地址，结束按 Ctrl+C。
3. 审核通过后将 kit.json 的 `status` 改为 `published`，在[发布清单](content/release.json)的 `published` 中按目录顺序登记 ID、版本、片数、页数和区域数，再运行 `npm run kit:build -- window-garden`、`npm run assets:check`、`npm run build`。用 `npm run dev` 或 `npm run preview` 验证首页和 `?kit=window-garden`。保留 draft 时正常构建会排除这套。
4. 在干净检出执行 `npm ci`、`npx playwright install chromium webkit` 和 `npm run test:kit`，即可在临时副本复现随机 ID 的八片双页套装接入、实际拖贴、换图、负例、自动排页和移除。证据保存在 `art-check/upgrade/proof-*/`。

[架构与存档](docs/架构.md) · [制作手册](docs/制作手册.md) · [美术交付清单](docs/美术交付清单.md) · [本地验收记录](docs/验收报告.md)

## 秋日精灵野餐会

通过 `?kit=picnic` 打开。竖版底卡和成品为 2624 × 3656，三张整页共 293 片。用「分区放大」浏览当前区域的贴纸，左右翻组，点「整页」回到原排版。写生素材跨两页，12 个底卡位置对应 13 组取件视图。分区、视角、撤销记录和作品按套装独立保存。

[重绘原稿和构建脚本](scripts/picnic/)包含内置 ImageGen 生成的空景、三张独立原稿和[生成提示词](scripts/picnic/prompts.md)。照片只用于比对，新素材由重绘稿分离。运行 `node scripts/picnic/ink.mjs index` 可在 `art-check/picnic` 查看原稿编号。[摆放表](scripts/picnic/layout.txt)依次指定原稿图案编号、名称、成品坐标、宽高、叠放顺序和同页前置编号。小配件按重绘后的边界分组，五官、包装字样和局部轮廓与实物照片有差异。

运行 `npm run kit:build -- picnic` 生成素材，`npm run kit:preview -- picnic` 检查整页和合成，`npx playwright test picnic` 从整页逐片拖放。

## 潮汐小镇

通过 `?kit=tide-town` 打开。用区域选择器在灯塔岬、鱼市和海滩之间切换。查看[套装配置](content/kits/tide-town/kit.json)和[摆放表](content/kits/tide-town/layout.json)，运行 `npm run kit:preview -- tide-town` 生成校样。

## 花季里的七个秘密

本地通过 `?kit=flower-secrets-hd` 打开。17 个区域跨三张纸页，常规分区模式共有 18 组。花房和野餐会在触屏手机首次进入密集纸页时默认放大分区，窄屏会拆小分组。点「整页」切回原稿排版。已有进度优先恢复保存的视角，低密度的小镇保留整页。

## 测试与构建

| 命令 | 用途 |
| --- | --- |
| `npm run assets:build` | 在暂存目录逐套重建正式内容，验证成功后替换各套产物 |
| `npm run test:kit` | 在隔离副本实测新套装的增改、回滚和移除 |
| `npm run assets:check` | 检查所有已收录套装的图片、排布、前置关系和图集，输出合成图与校验报告 |
| `npm run test:rules` | 仅用小型固定场景验证规则和本地备份，无需准备任何正式素材 |
| `npm test` | 增量准备普通套装，验证三套实际内容、规则、坐标、备份和状态恢复 |
| `npm run test:full` | 串行重建、核验、单测、生产构建、子路径测试、全通关和新增套装隔离验收 |
| `npx playwright install chromium webkit` | 安装首次运行浏览器测试所需的引擎 |
| `npm run test:e2e` | 测桌面鼠标、模拟手机触摸、WebKit、三套完整游玩路径及存档 |
| `npm run build` | 类型检查并生成 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run test:built` | 在已有 dist 上复测生产入口、存档故障与归档，不重复打包 |
| `npm run test:production` | 构建后从两层子路径加载资源、真实拖贴并检查控制台 |

日常调整规则可直接运行 `npm run test:rules`。只验某套通关时，在准备好素材后运行 `npm run test:e2e -- flower.spec.ts`，也可换成 `picnic.spec.ts` 或 `tide.spec.ts`。首次运行全量测试前先安装浏览器。

可将 `dist/` 静态托管在站点根目录或子目录。目录地址应以斜杠结尾。游戏运行时从同一站点加载资源，无需在线服务。

## 套装和存档

- 套装配置定义底卡尺寸、各页固定排布、零件的图形、锚点、目标、层级与前置件。每个零件的 `target` 是它左上角在底卡中的设计坐标，`anchor` 是零件内部的锚点，`sheet` 表示页内中心坐标和展示比例。吸附判定结合屏幕误差和零件设计尺度。[野餐会配置](src/picnic/scene.json)
- 界面标题使用随项目提供的马善政字体子集。[字体原始版本](https://github.com/googlefonts/mashanzheng/tree/6bfdbe288f5935c6e9072cdd6ab1aa102a006aab) · [OFL 许可](public/fonts/OFL-Ma-Shan-Zheng.txt)
- 浏览器按贴纸页读取无损图集，进入工作台时优先读取当前页和底卡。放大成品参考时加载原尺寸图片。
- IndexedDB 按套装 ID 和内容版本保存正式落贴的零件、撤销记录、当前贴纸页和作品收藏时间。分区场景另外记录区域、倍率和平移位置。最后一片与完成标记在同一事务保存。只要浏览器的同源存档仍在，就能回到入口继续。尚未确认的手持和暂放位置保留在当前工作台，刷新后按最近保存成功的正式状态恢复。
- 读取失败时暂停写入，请点「重试读取」。写入失败可重试保存，多标签冲突可下载本页的 JSON 副本再确认重读。恢复时在套装首页打开「备份与恢复」。
- 贴纸册按需显示缩略图。当前没有归档套装。已删除的测试内容不显示在贴纸册中，失效链接可返回套装目录。
- 在套装入口、工作台或完成页选择「重新贴」并确认，会清空这套的落贴、撤销记录和收藏，从第 1 页与全景开始。

## 备份、续玩与撤销

首页的「备份与恢复」按当前套装下载 JSON。换设备时先选择同一套装和内容版本，打开备份文件，核对已贴数量、页码、可撤销步数、收藏状态和时间。确认替换前可先下载当前进度。取消不会写入，恢复失败时保留原存档。文件只在本机处理。备份包含已确认进度，不含图片、暂放位置或浏览器缓存。

撤销揭回可恢复该步之前的完成与收藏时间。最近 1,024 步可逐步撤销，之前的落贴结果保留在起始快照中。直接打开首页时，若最近保存且尚未完成的套装与当前套装不同，会出现「继续上次」入口。带 `?kit=` 的直达链接仍进入指定套装。

## 三个手动验收动作

1. 在《秋日精灵野餐会》第一页夹住烤炉下层木架，拖到底卡后故意贴偏，再从暂放位置对准虚线轮廓。
2. 先拖守家的松鼠，核对缺少树屋时的提示。贴好树屋和松鼠后，确认须先揭下松鼠才能揭下树屋。
3. 换一页、贴几件、揭回一片并撤销。等到显示已保存便刷新，核对进度与页码。最后一片存好后再次刷新，查看实际合成的画面并收进贴纸册。
