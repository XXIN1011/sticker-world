# 造景贴纸

在手机或电脑浏览器里对照成品，用镊子拖贴零件。街角面包店有 28 片，雨后街角花摊有 26 片。每套各有两张固定贴纸页和可放大的成品参考图。

[GitHub Pages](https://xxin1011.github.io/sticker-world/) · [面包店操作演示](https://xxin1011.github.io/sticker-world/demo/StickerWorld-demo.mp4)

## 本地运行

使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

打开终端显示的地址，在首页选套装。地址后加 `?kit=rain-flower-stall` 可直达花摊。用同一局域网中的手机打开时，可以运行 `npm run dev -- --host 0.0.0.0`，再访问终端显示的 Network 地址。

## 测试与构建

| 命令 | 用途 |
| --- | --- |
| `npm run assets:check` | 检查两套的图片、排布、前置依赖及关键接缝，输出 `art-check/` 下的合成和差异图 |
| `npm test` | 用 Vitest 验证规则、坐标和状态恢复 |
| `npx playwright install chromium webkit` | 安装首次运行浏览器测试所需的引擎 |
| `npm run test:e2e` | 测桌面鼠标、模拟手机触摸、WebKit、两条完整游玩路径及存档 |
| `npm run build` | 类型检查并生成 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run test:production` | 构建后从两层子路径加载资源、真实拖贴并检查控制台 |

可将 `dist/` 静态托管在站点根目录或子目录。目录地址应以斜杠结尾。游戏运行时从同一站点加载资源，无需在线服务。

## 套装和存档

- 套装配置定义底卡尺寸、各页固定排布、零件的图形、锚点、目标、层级与前置件。每个零件的 `target` 是它左上角在底卡中的设计坐标，`anchor` 是零件内部的锚点，`sheet` 表示页内中心坐标和展示比例。判定误差使用屏幕 CSS 像素。[面包店配置](src/bakery/scene.json) · [花摊配置](src/flower-stall/scene.json)
- `npm run assets:build` 可重绘并打包两套原创插画。图片分别位于 `public/bakery/` 和 `public/flower-stall/`。[面包店原画脚本](scripts/art.mjs) · [花摊原画脚本](scripts/flower-art.mjs)
- 界面标题使用随项目提供的马善政字体子集。[字体原始版本](https://github.com/googlefonts/mashanzheng/tree/6bfdbe288f5935c6e9072cdd6ab1aa102a006aab) · [OFL 许可](public/fonts/OFL-Ma-Shan-Zheng.txt)
- 浏览器按贴纸页读取无损图集，进入工作台时优先读取当前页和底卡。放大成品参考时加载原尺寸图片。
- IndexedDB 按套装 ID 和内容版本保存正式落贴的零件、撤销记录、当前贴纸页和作品收藏时间。最后一片与完成标记在同一事务保存。只要浏览器的同源存档仍在，就能回到入口继续。尚未确认的手持和暂放位置保留在当前工作台，刷新后按最近保存成功的正式状态恢复。

## 三个手动验收动作

1. 查看成品后，从纸页夹住细柄杯的杯把边缘拖过分区。对比点进杯把空洞和夹住边缘的结果，观察镊尖是否始终夹在同一点。
2. 把格纹窗帘拖到底卡，沿着窗帘的虚线轮廓对准，观察虚线变成实线后再松手。缺窗框时，底卡会直接提示先贴窗框。放回并贴好窗框后，再故意贴偏一次，跟着保留的轮廓从暂放位置重新对准。
3. 换一页、贴几件、揭回一片并撤销。等到显示已保存便刷新，核对进度与页码。最后一片存好后再次刷新，查看实际合成的画面并收进贴纸册。
