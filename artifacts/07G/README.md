# 07G · Glass 终验与维护者审阅包

本目录保留 2026-12-08 的真实 Chromium 技术联验和视觉审阅包。当日 07G-12 为 `NOT RUN`。维护者于 2026-12-09 拒绝最终视觉验收，结果为 **FAIL**，Task 07 以 **`CLOSED — EXPERIMENT FAILED - ARCHIVED`** 结项。[最终决定与证据保留说明](experiment-closeout.md)

## 审阅入口

- 五个实际区域的正常场景与去图对照。[桌面](screenshots/desktop.png) · [手机](screenshots/mobile.png) · [Art-off 桌面](screenshots/art-off-desktop.png) · [Art-off 手机](screenshots/art-off-mobile.png)
- 同一视口及光相位的前后对照、冻结旧界面和细节裁切。[强化前后](screenshots/before-after.png) · [07A 旧 Glass 与 06E Rupture](screenshots/baselines.png) · [大卫与技能刻痕](screenshots/optical-details.png)
- 真实浏览器场景的动画短片，使用原始时间戳降采样转为 GIF。[首页四阶段](screenshots/alignment.gif) · [棱镜转场](screenshots/prism-passage.gif) · [档案到正文](screenshots/slab-passage.gif) · [全部原始转场、挽留与时序](../runs/07G/final-20261208T093012166Z/continuity/)
- 18 组合成页面对比、去图网络拦截、10 组实际可访问树审计及四模式完整原帧。视觉截图优先展示默认光场，颜色诊断单独施加角度和强度。[页面验收原始报告](../runs/07G/final-20261208T093012166Z/visual/pages.json) · [五类区域原始帧](../runs/07G/final-20261208T093012166Z/visual/)
- G01–G20 全链、修改依据、性能、发布白名单与归档状态。[强制要求追踪](requirements-trace.md) · [视觉强化记录](visual-review.md) · [验收状态](acceptance.json) · [性能](performance-summary.json) · [发布与保护](publication-and-protection.json)

## 运行环境与复现

Windows 11 Home China 10.0.26300，Intel Core Ultra 9 185H，22 逻辑线程，Node 26.13.1、npm 11.20.0、Hexo 8.1.2、Chromium 158.0.8127.108。日期按 Australia/Brisbane，运行目录用 UTC。开工路径为 `start-20261208T091631215Z`，主验收路径为 `final-20261208T093012166Z`。同一构建运行真实业务、页面、光学、发布和 Rupture 专项。[开工快照](../runs/07G/start-20261208T091631215Z/) · [退出码与完整日志](../runs/07G/final-20261208T093012166Z/)

在仓库根目录运行下列命令可复核技术行为。启动 `npm.cmd --prefix hexo-core run server`，再用浏览器控制台 `nobodyLabTheme.set('glass')` 查看保留的实验界面。Rupture 是默认及唯一正式生产界面。

```powershell
$id = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$run = (New-Item -ItemType Directory "artifacts/runs/07G/recheck-$id").FullName
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
npm.cmd --prefix hexo-core run test:glass-visual -- "$run/visual" --review
npm.cmd --prefix hexo-core run test:glass-visual -- "$run/reference" --reference
npm.cmd --prefix hexo-core run test:glass-visual -- "$run/keyboard" --keyboard
npm.cmd --prefix hexo-core run test:glass-optics -- "$run/field"
npm.cmd --prefix hexo-core run test:glass-continuity -- "$run/continuity"
npm.cmd --prefix hexo-core run test:glass-continuity -- "$run/links" --links
npm.cmd --prefix hexo-core run test:glass-continuity -- "$run/intro" --intro
$env:GLASS_COMPONENT_EVIDENCE = "$run/components"
node hexo-core/tests/glass-components.cjs
$env:GLASS_PROTOTYPE_EVIDENCE = "$run/prototype"
node hexo-core/tests/glass-prototype.cjs
npm.cmd --prefix hexo-core test
$env:STAGE1_SCREENSHOTS = (New-Item -ItemType Directory "$run/stage1").FullName
npm.cmd --prefix hexo-core run test:browser
$env:THEME_EVIDENCE = "$run/joint"
npm.cmd --prefix hexo-core run test:acceptance
$env:RUPTURE_EVIDENCE = "$run/rupture"
npm.cmd --prefix hexo-core run test:rupture-visual
node art_resources/verify.cjs
git -c core.safecrlf=false diff --check
```

原发布校验使用 2026-12-08 的基线路径与当时的脚本。[历史发布报告](publication-and-protection.json) · [归档迁移后的发布复验](../07G-A/verification.json)

## 历史审阅范围

2026-12-08 的审阅包包含五区视觉、去图组件、首页光学建立及双向转场。原技术记录保存在本目录，最终失败原因和对应目标由归档母卡记录。[视觉强化实录](visual-review.md) · [归档母卡](../../tasks/archived_tasks/07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md)
