# 07G · 视觉强化与对照

## 实际发现与修正

| 观察 | 强化 | 固定条件证据 |
| --- | --- | --- |
| 原档案和项目的粗谱带横贯标题区，空间走向相近。档案边缘色条沿用同一分布，使不同层位在窄屏难辨。 | 档案的方向光先经远侧厚玻璃，再由收集片指向当前可见薄片。七个波段在真实左缘汇入，薄片的三个层位用不同厚边反射，截图中的文章、类别和时间列保持可读。 | [锐化前后实拍](screenshots/before-after.png) |
| InputFlow 的原光路在接收板旁只留下稀薄的光斑，透镜、棱镜和接收板的传输终点不够清楚。 | 从已有实际落点在接收板内投影两个焦散折面。波长影响交点，指针聚光会改变亮度和折面厚度。画布在展品几何之上及文字层之外。 | [展馆强化前后](screenshots/before-after.png) · [手机实际项目](screenshots/mobile.png) |
| 窄屏铭文右侧靠近大卫局部反射，强光改变背景亮度。 | 加强磨砂铭文背板的中段遮蔽，保留末端过渡与位置。实测两档屏幕冷、暖、强光下的铭文最小对比仍超过 10:1。 | [首页小屏对照](screenshots/before-after.png) · [光谱取样](../runs/07G/final-20261208T093012166Z/visual/pages.json) |

同条件对照把真实运行页置于减弱动效模式，固定世界时钟为 UTC 纪元后 12.24 秒，清洁视口、无初始指针偏置，展馆通过实际点击选择解决方案。正常实拍与原始录制另用实时世界、默认光照、真实输入，不共享这项采集固定值。

初轮移动节流录到档案棱镜转场在结束采样前只绘制六帧。强化后让运动中的器件和已绘制的背景层共享世界时钟，转场期间复用后者，结束后继续采样。相同条件复验在结束采样前绘制十五帧，最长任务由 203 ms 降至 102 ms。区域艺术、实际器件和正文读取保持可用。[首轮移动实录](../runs/07G/review-20261208T092019421Z/continuity/mobile-route-optics/) · [复验移动实录](../runs/07G/final-20261208T093012166Z/continuity/mobile-route-optics/)

## 观看顺序

1. 在 1440×900 和 390×844 观察五类区域，其后查看对应的 Art-off 实拍。[桌面](screenshots/desktop.png) · [手机](screenshots/mobile.png) · [Art-off 桌面](screenshots/art-off-desktop.png) · [Art-off 手机](screenshots/art-off-mobile.png)
2. 查看首页四阶段、大卫和技能细节。真实 Art-off 浏览器拦截 Glass WebP，正文及装置功能保留。[光学细节](screenshots/optical-details.png) · [入场与转场动画](../runs/07G/final-20261208T093012166Z/continuity/)
3. 以旧 Glass 和冻结 Rupture 对照当前首屏。历史效果保留原始证据路径，冻结截图的 SHA-256 另逐张核验。[旧界面及 Rupture 对照](screenshots/baselines.png) · [发布与保护](publication-and-protection.json)

2026-12-08 制作此审阅记录时，07G-12 待维护者确认。维护者于 2026-12-09 审阅后判定视觉验收 FAIL。上方强化对照保留为当时技术实录。[最终结项](experiment-closeout.md)
