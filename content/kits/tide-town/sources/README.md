# 潮汐小镇 · 版本 1

夏日濑户内海印象，左上晨光，俯视港湾。按水色、朱红、奶黄和靛蓝布置远海、市场与赶海人。底卡 1536 × 1024，设计坐标 768 × 512。所有画稿由内置 imagegen 根据本目录同号 txt 提示生成。0 为永久地形与远村，2 和 5 的透明背景未通过，改用 12 和 15。其他编号按原样采用。每张从左到右、从上到下编号。bay-N-J 表示第 N 批第 J 件，拆分时合并双豚、双鸽和拖鞋各自的分离部分。第 3 批第 3 件、第 10 批第 19 件、第 11 批第 3 和 16 件舍弃。无独立整幅参考。

plan.txt 每两行一批，分别为名称及中心横坐标、落底纵坐标、目标长边像素。atlas.mjs 读取透明连通区域，make.mjs 分装原像素、补透明边、按密度定位。list.json 保存中间结果，最终坐标、图层、纸页与区域按上一级 layout.json。上级套装目录执行 node sources/make.mjs 后执行 node sources/layout.mjs published 可以重建。test.png 和 beach.png 属于过程试排，交付以校样 composite.png 为准。

13 区 22 页。检查全景、整页、全部 200 件黑白底缩略图与原稿。红浮标、信鸽等已移位，最终无警告。咖啡师为桌后半身贴，搭配下一页圆桌。船钟依赖红鲷摊，四件茶点依赖圆桌。play.spec.ts 使用独立 Playwright 环境对桌面及 Pixel 7 模拟触控各完成 200 件拖贴、撤销、暂放调整、刷新与收藏。未测真机。项目根目录设置 TIDE_URL 后使用 node node_modules/@playwright/test/cli.js test -c content/kits/tide-town/sources/check.config.ts。
