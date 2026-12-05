---
name: "造景贴纸"
description: "把微缩街景装进一套可亲手布置的纸本贴纸。"
colors:
  ground: "#f6f0e5"
  paper: "#fcf7ec"
  ink: "#293b32"
  soft: "#635744"
  pine: "#254939"
  pine-hover: "#326046"
  line: "#dacdb7"
  ochre: "#a1533c"
  primary-text: "#fff4df"
  progress-fill: "#58785b"
  progress-track: "#deceb3"
  board-panel: "#fbf4e8"
  board-mat: "#bca586"
  tray: "#eee3cd"
  sheet: "#fcf3e1"
  print: "#fff9ed"
typography:
  display:
    fontFamily: "'Ma Shan Zheng', 'Songti SC', SimSun, Georgia, serif"
    fontSize: "clamp(60px, 7.1vw, 108px)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-.035em"
  display-mobile:
    fontFamily: "'Ma Shan Zheng', 'Songti SC', SimSun, Georgia, serif"
    fontSize: "clamp(43px, 11vw, 66px)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-.035em"
  heading:
    fontFamily: "'Ma Shan Zheng', 'Songti SC', SimSun, Georgia, serif"
    fontSize: "clamp(36px, 5vw, 58px)"
    fontWeight: 400
    lineHeight: 1.1
  body:
    fontFamily: "'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif"
    fontSize: "16px"
    lineHeight: 1.9
  control:
    fontFamily: "'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif"
    fontSize: "14px"
    lineHeight: 1.2
  panel-title:
    fontFamily: "'PingFang SC', 'Microsoft YaHei', sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  window: "2px"
  sheet: "5px"
  tool: "6px"
  control: "8px"
  panel: "12px"
spacing:
  compact-paper-inset: "4px"
  compact-desk-gap: "7px"
  desk-gap: "17px"
components:
  button-primary:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.primary-text}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "9px 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.pine-hover}"
  button-secondary:
    backgroundColor: "#fffaf02b"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
    height: "44px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "9px 10px"
    height: "44px"
  button-tool:
    backgroundColor: "transparent"
    textColor: "#493d2c"
    rounded: "{rounded.tool}"
    size: "44px"
  progress-track:
    backgroundColor: "{colors.progress-track}"
    rounded: "{rounded.tool}"
    height: "6px"
  board-panel:
    backgroundColor: "{colors.board-panel}"
    rounded: "{rounded.panel}"
    padding: "0 13px 13px"
  sheet-panel:
    backgroundColor: "{colors.tray}"
    rounded: "{rounded.panel}"
    padding: "0 13px 13px"
  reference-dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "0 10px 10px"
    width: "min(720px, calc(100% - 22px))"
---

# Design System: 造景贴纸

## Overview

**Creative North Star: "纸本贴纸套装"**

开场像摊开一套街角面包店贴纸。米白纸底托住带琥珀色和灰绿的印刷画，手写场景名和贴着纸胶带的成品图建立套装的识别度。

进入工作台后，底卡与贴纸页各有边界。较安静的工具栏把找件、对位和落贴留在画面中央，贴完的作品沿用相纸样式。

**Key Characteristics:**

- 米白纸纹、细描边和轻投影构成纸面层次。
- 场景名称用手写字体，操作与进度用清晰的无衬线字。
- 底卡和贴纸页同屏，竖屏上下排，桌面与横屏左右排。

## Colors

### Primary

- **深森林绿** `pine` 用于开始、继续与收藏等主要动作，配暖白字。悬停使用稍亮的 `pine-hover`。

### Secondary

- **陶土红** `ochre` 用于键盘焦点和开场小图标。**灰绿色** `progress-fill` 表示确认贴好的进度。琥珀色与灰绿主要留在插画内。

### Neutral

- `ground` 是画布外的米白底，`paper`、`print` 和 `sheet` 分别用于参考弹窗、相纸和贴纸纸面。底卡衬垫和贴纸托盘稍深，便于识别边界。
- `ink` 用于正文和大部分控件，`soft` 用于次要文字，`line` 用于分隔和纸面描边。

## Typography

- Ma Shan Zheng 以常规字重用于套装首屏、品牌和作品标题，由宋体或衬线字回退。首屏标题在宽屏分行，窄屏省去手动换行。
- UI 继承苹方、微软雅黑或 Noto Sans CJK SC。工具字默认 14 px，进度和缩放读数用 12 px 等宽数字。首屏叙述宽屏为 16 px，窄屏为 14 px。

## Layout

- 套装页的内容宽度上限为 1120 px，宽屏文案和相纸并排。640 px 及以下时改成单列，保留封面和三步说明的浏览顺序。
- 工作区宽度上限为 1240 px。顶栏保留返回、贴纸进度和成品参考。中间桌面列宽比为 1.54∶1，底卡在左，贴纸页在右。900 px 及以下时缩小外边距和间隔。
- 640 px 及以下的竖屏以接近全宽的底卡在上，贴纸页紧接其后。两块区域分别受动态视口高度限制，680 px 及以下的竖屏进一步分配高度。缩放和翻页各归所属面板，提示、撤销及状态提示放在下方。
- 横向且至少 580 px 宽、至多 550 px 高时使用双栏，列宽比为 1.18∶1。底卡与贴纸页保留各自的可视区域。

## Elevation & Depth

- 纸面主要靠色差与细边框分层。封面相纸有柔和的暖色投影，底卡衬垫用内阴影形成凹位，贴纸纸页以 3 px 硬边影表现纸层。
- 未揭贴纸带浅投影，揭起时显示镊子和更明显的浮起阴影。暂放零件保留较浅投影并维持可移动状态，确认贴合后按场景层级绘制。

## Shapes

- 相纸保留方角、轻微倾斜和斜贴胶带，图像开口为 6∶5。
- 面板用柔和圆角（12 px，窄屏 8 px），底卡窗口和贴纸纸面用更小圆角（2 px 和 5 px）。按钮和图标工具分别使用 8 px 和 6 px 圆角。

## Components

### 按钮和工具

- 森林绿实底按钮用于主要流程动作，首页按钮为宽屏 52 px、窄屏 46 px 最小高度。贴纸册或查看成品用细边框按钮，提示和撤销用无色底按钮。
- 缩放、翻页和弹窗关闭保留至少 44 × 44 px 点击区，图标本身为 16 px。图标按钮有明确的无障碍名称，键盘焦点使用 2 px 陶土色描边。按钮禁用时降低不透明度。

### 底卡与贴纸页

- 底卡为齐平的画面窗口，缩放手势和按钮只改变底卡的视图。贴纸页维持每页印刷坐标，拿起或已用零件的位置留印痕；翻页时更新页名与页码。
- 拖入底卡时，沿目标贴纸的可见轮廓绘制浅琥珀虚线，保留凹口与镂空。进入可落贴范围时，虚线变为浅绿实线。暂放时保留虚线轮廓。主动点击「提示」可在贴纸页寻找下一片，或在底卡缩放后找到视野外的落点。
- 暂放保留阴影并显示「放回贴纸页」，进度只累计确认落贴的零件。贴合动效默认约 145 ms。开启减少动态效果后，落贴直接归位，揭角效果停用，控件过渡缩短。

### 成品参考与作品

- 成品参考以纸面弹窗覆盖工作台，暗化背景，独立提供图像缩放和滚动。完成页与贴纸册把玩家实际贴出的结果装进与封面同款的相纸。

## Do's and Don'ts

- **Do** 给狭窄屏幕上的缩放、翻页和返回保留 44 px 点击区。
- **Do** 维持贴纸的纸面坐标，揭起与使用后留出印痕。
- **Do** 用贴纸的虚线轮廓、实线轮廓和短状态文字区分查找落点、已对准和暂放，松手后才确认落贴。
