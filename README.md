# 造景贴纸

在手机或电脑浏览器里对照成品，用镊子拖贴零件。街角面包店有 28 片，雨后街角花摊有 26 片，各有两张贴纸页。《巷口杂货铺·周末到货》有 245 片、12 张贴纸页和八个可直达区域。《乐意效劳》有 378 片、33 页和 29 个可直达区域。《秋日精灵野餐会》有 293 片、3 张整页和 12 个区域。[《潮汐小镇》](https://xxin1011.github.io/sticker-world/?kit=tide-town)有 200 片、22 张贴纸页和 13 个区域。六套合计 1170 片、74 页。

[GitHub Pages](https://xxin1011.github.io/sticker-world/) · [面包店操作演示](https://xxin1011.github.io/sticker-world/demo/StickerWorld-demo.mp4)

## 本地运行

使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

打开终端显示的地址，在首页选套装。地址后加 `?kit=rain-flower-stall` 可直达花摊，`?kit=grocery` 可直达杂货铺。用同一局域网中的手机打开时，可以运行 `npm run dev -- --host 0.0.0.0`，再访问终端显示的 Network 地址。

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
3. 审核通过后将 kit.json 的 `status` 改为 `published`，再运行 `npm run kit:build -- window-garden`、`npm run assets:check`、`npm run build`。用 `npm run dev` 或 `npm run preview` 验证首页和 `?kit=window-garden`。保留 draft 时正常构建会排除这套。
4. 在干净检出执行 `npm ci`、`npx playwright install chromium webkit` 和 `npm run test:kit`，即可在临时副本复现随机 ID 的八片双页套装接入、实际拖贴、换图、负例、自动排页和移除。证据保存在 `art-check/upgrade/proof-*/`。

旧套装使用公开 ID。corner-bakery 与 rain-flower-stall 也接受目录别名 bakery 和 flower-stall，其余为 grocery、service、picnic。未指定 URL 时按顺序打开面包店。

[架构与存档](docs/架构.md) · [制作手册](docs/制作手册.md) · [美术交付清单](docs/美术交付清单.md) · [本地验收记录](docs/验收报告.md)

## 秋日精灵野餐会

通过 `?kit=picnic` 打开。竖版底卡和成品为 2624 × 3656，三张整页共 293 片。用「分区放大」浏览当前区域的贴纸，左右翻组，点「整页」回到原排版。写生素材跨两页，12 个底卡位置对应 13 组取件视图。分区、视角、撤销记录和作品按套装独立保存。

[重绘原稿和构建脚本](scripts/picnic/)包含内置 ImageGen 生成的空景、三张独立原稿和[生成提示词](scripts/picnic/prompts.md)。照片只用于比对，新素材由重绘稿分离。运行 `node scripts/picnic/ink.mjs index` 可在 `art-check/picnic` 查看原稿编号。[摆放表](scripts/picnic/layout.txt)依次指定原稿图案编号、名称、成品坐标、宽高、叠放顺序和同页前置编号。小配件按重绘后的边界分组，五官、包装字样和局部轮廓与实物照片有差异。

运行 `npm run kit:build -- picnic` 生成素材，`npm run kit:preview -- picnic` 检查整页和合成，`npx playwright test picnic` 从整页逐片拖放。

## 乐意效劳

地址后加 `?kit=service`。点封面可放大看全景，工作台可直接选择区域或贴纸页。相机位置和进度按套装独立保存。

第 3 版重新规划了街道、接待大厅和办公区，底卡与成品为 4800 × 3360。用户提供的海报用于参考场景构图、角色和色彩。人物、动物和物件由内置 ImageGen 分组绘制，[各组原画与提示词](scripts/service-source/)同名，`.ids` 记录图中每个位置对应的贴纸。其余配件用[矢量路径](scripts/service-fittings.mjs)绘制。地板、街道与墙面按透视绘制，局部材质来自生成的空景。小图无法辨认的细节、遮挡处和刀线按画面重建。第 1、2 版存档保留仍在使用的贴纸及其所需底件。旧版页码映射到同一区域，镜头按区域重新居中，撤销记录从新版开始。原来的存档仍在原版本键下。

[摆放表](scripts/service-source/layout.txt)按区域分组。每行依次记录原始序号、名称、水平中心、底边、尺寸、叠放顺序、前置贴纸序号和可选的水平翻转标记。尺寸为正数时指定高度，负数时指定宽度，宽高同时指定用斜杠分隔。原始序号保留空缺，供存档和插画映射使用。底卡和摆放表共用 1600 × 1120 的设计坐标。使用 `node scripts/service-art.mjs --preview` 可预览摆放结果并在 `art-check/service/rebuilt/issues.txt` 中检查遮挡。

1. `npm run kit:build -- service` 读取布局尺寸和独立画稿，生成透明 PNG、无损页图集、底卡与成品。每片贴纸用 density 记录像素密度，纸页、镊尖和已贴图层共用同一张图。
2. `npm run kit:check -- service` 核对每片的图集像素、透明通道、夹取点与依赖关系，按图层叠放并对比成品。`node scripts/service-visibility.mjs` 检查遮挡。
3. `node scripts/service-poster.mjs` 生成总览、底卡、三张排版纸页与坐标表，保存在 `art-check/service/`。
4. `npx playwright test e2e/service.spec.ts` 检查桌面全部 378 片和手机模拟触摸抽样。

## 测试与构建

| 命令 | 用途 |
| --- | --- |
| `npm run assets:build` | 在暂存目录逐套重建正式内容，验证成功后替换各套产物 |
| `npm run test:kit` | 在隔离副本实测新套装的增改、回滚和移除 |
| `npm run assets:check` | 检查所有已收录套装的图片、排布、前置及关键接缝，输出合成、差异图和杂货铺分区片数 |
| `npm test` | 用 Vitest 验证规则、坐标和状态恢复 |
| `npx playwright install chromium webkit` | 安装首次运行浏览器测试所需的引擎 |
| `npm run test:e2e` | 测桌面鼠标、模拟手机触摸、WebKit、五套完整游玩路径及存档 |
| `npm run build` | 类型检查并生成 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run test:production` | 构建后从两层子路径加载资源、真实拖贴并检查控制台 |

可将 `dist/` 静态托管在站点根目录或子目录。目录地址应以斜杠结尾。游戏运行时从同一站点加载资源，无需在线服务。

## 套装和存档

- 套装配置定义底卡尺寸、各页固定排布、零件的图形、锚点、目标、层级与前置件。每个零件的 `target` 是它左上角在底卡中的设计坐标，`anchor` 是零件内部的锚点，`sheet` 表示页内中心坐标和展示比例。吸附判定结合屏幕误差和零件设计尺度。[面包店配置](src/bakery/scene.json) · [花摊配置](src/flower-stall/scene.json) · [杂货铺配置](src/grocery/scene.json)
- 单独重建杂货铺运行 `npm run kit:build -- grocery`，生成校样运行 `npm run kit:preview -- grocery`。制作原稿见[杂货铺排布稿](scripts/grocery-plan.mjs) · [杂货铺原画脚本](scripts/grocery-art.mjs)
- 杂货铺的空店室内、合抬果箱的店员、糖果干货、果蔬和陈列装饰使用内置 ImageGen 按用户提供的水彩插画制作。四位人物和两位搬货员手里的橘子箱分别切成可揭贴的独立素材。[绘画源图](scripts/grocery-source/) · [人物拆件](scripts/grocery-people.mjs)
- 素材以货架、台面和地砖上的接触点重排。柜体与门框沿所在平面调整，瓶罐、袋装货和人物保留自身的高宽比。[尺寸基准](scripts/grocery-scale.mjs) · [场景投影](scripts/grocery-composition.mjs)
- 界面标题使用随项目提供的马善政字体子集。[字体原始版本](https://github.com/googlefonts/mashanzheng/tree/6bfdbe288f5935c6e9072cdd6ab1aa102a006aab) · [OFL 许可](public/fonts/OFL-Ma-Shan-Zheng.txt)
- 浏览器按贴纸页读取无损图集，进入工作台时优先读取当前页和底卡。放大成品参考时加载原尺寸图片。
- IndexedDB 按套装 ID 和内容版本保存正式落贴的零件、撤销记录、当前贴纸页和作品收藏时间。杂货铺另外记录区域、倍率和平移位置。最后一片与完成标记在同一事务保存。只要浏览器的同源存档仍在，就能回到入口继续。尚未确认的手持和暂放位置保留在当前工作台，刷新后按最近保存成功的正式状态恢复。
- 杂货铺第 4 版优先迁移第 3 版进度，也支持第 1、2 版。已完成的作品保留收藏和原有画面，未完成的作品可从素材页继续揭贴人物。在套装入口、工作台或完成页选择「重新贴」并确认，会清空这套的落贴、撤销记录和收藏，从第 1 页与全景开始。

## 三个手动验收动作

1. 查看成品后，从纸页夹住细柄杯的杯把边缘拖过分区。对比点进杯把空洞和夹住边缘的结果，观察镊尖是否始终夹在同一点。
2. 把格纹窗帘拖到底卡，沿着窗帘的虚线轮廓对准，观察虚线变成实线后再松手。缺窗框时，底卡会直接提示先贴窗框。放回并贴好窗框后，再故意贴偏一次，跟着保留的轮廓从暂放位置重新对准。
3. 换一页、贴几件、揭回一片并撤销。等到显示已保存便刷新，核对进度与页码。最后一片存好后再次刷新，查看实际合成的画面并收进贴纸册。
