# 06E-B · 首页标题与空间层次修订

首页预览可直接查看入场。主操作旁的 `↻` 按钮重播几何切入、结构组装和信号恢复。启用系统减少动态效果后，页面直接显示稳定版式。在 `hexo-core/` 运行 `npm run server -- --port 4040` 后[打开本机首页](http://127.0.0.1:4040/)

## 浏览器证据

- 正常稳定首屏。[1440×900 桌面](screenshots/desktop.png) · [768×1024 平板](screenshots/tablet.png) · [390×844 手机](screenshots/phone.png)
- 同条件前后对照，包含正常首页与 Art-off。Art-off 屏蔽现有美术，保留 CSS 几何、标题和橙色主轴。[正常与去图对照](screenshots/before-after.png)
- 自然入场无输入录制，按切入早期、组装中期、恢复中期和稳定状态排列。白色构件分段承载黑色字形，随后由斜向边界切走，稳定后回到暗空间中的白字。帧时间从浏览器导航计起。[四阶段关键帧](screenshots/wordmark-motion.png)
- 同一浏览器、视口、构图的叠层对照。依次显示完整前后层、仅后线和雕像、仅后线并关闭雕像。斜线在实体覆盖处被挡住，前方只在靠近肩颈的局部显露。[雕像前后层证明](screenshots/rail-layers.png)
- 桌面导航与舞台间的橙色粗轴与上下结构边界相接，选中项在中轴顶部形成断点。手机与平板在导航底部采用同一色彩和切口。[橙色粗轴](screenshots/divider.png)

## 复验

基线使用 `artifacts/runs/06E-B/final-20261206T002036659Z/`。本轮完整帧、资源网络和对照原片在 `artifacts/runs/06E-B/home-final-20261206T004324648Z/`。静态复拍可在 `hexo-core/` 执行 `npm run build`，设置 `RUPTURE_EVIDENCE` 为独立路径后运行 `npm run test:rupture-visual`。联合复验使用 `npm run test:acceptance` 并通过 `THEME_EVIDENCE` 指定独立输出目录。

[验收与像素计数](verification.json) · [性能测量](performance.json) · [06E-B 归档](../../../tasks/archived_tasks/06E-B.md)
