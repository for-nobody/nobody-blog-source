# 06E-B · Rupture 入场审阅

维护者预览后的首页修订已有独立实录，包含白色结构退场、前后遮挡与橙色主轴的证据。[当前首页修订审阅](home-revision/README.md)

在本机正常打开页面即可观看入场。浏览器曾选过 glass 时，可在控制台执行 `nobodyLabTheme.set('rupture')`。若预览服务尚未运行，可在 `hexo-core/` 执行 `npm run server -- --port 4040`。

| 页面 | 本机入口 |
| --- | --- |
| 首页 | [打开首页](http://127.0.0.1:4040/) |
| 关于 | [打开关于页](http://127.0.0.1:4040/about/) |
| 项目 | [打开项目页](http://127.0.0.1:4040/projects/) |
| 索引 | [打开文章索引](http://127.0.0.1:4040/archives/) |
| 正文 | [打开示例正文](http://127.0.0.1:4040/2026/01/28/qt-01-first-project/) |

- 浏览器无输入实录的桌面对照，四行分别为改版前、改版后、改版前 Art-off 与改版后 Art-off。截图时间从导航计起，包含首绘开销。[前后及去图关键帧](screenshots/choreography.png)
- 390×844 去图手机、768×1024 平板和 2560×1440 桌面。几何切面随实际场景裁剪，标题的位置调整幅度与屏幕宽度相配。[响应式入场](screenshots/responsive.png)
- 关于、项目与索引的切面位置、标题归位方向及信号强度各异。正文仅移动标题区的外围边界。[内页入场](screenshots/pages.png)
- 首页切割 0–280 ms，组装 70–420 ms，信号恢复 160–450 ms。技术验收记录浏览器实测重叠、标题归位、图层移除、触点和布局。[验收记录](verification.json) · [性能复验](performance.json)

本机完整基线为 `artifacts/runs/06E-B/baseline-20261206T001611908Z/`，最终运行位于 `artifacts/runs/06E-B/final-20261206T002036659Z/`。两者保存原始帧和测试运行结果，运行 ID 使用 UTC。性能对照使用同版 06E-A 的完整节流验收。设置 `RUPTURE_EVIDENCE` 为新运行目录，在 `hexo-core/` 构建后运行 `npm run test:rupture-visual` 可复录。设置 `THEME_EVIDENCE` 后使用 `npm run test:acceptance` 可复测功能和性能。Art-off 阻断 rupture 专属图片请求并隐藏景观节点，保留程序化界面图层。

维护者已确认结项，技术记录随 06E 归档。[06E-B 归档](../../tasks/archived_tasks/06E-B.md) · [06E 母卡](../../tasks/archived_tasks/06E_RUPTURE_VISUAL_REINFORCEMENT.md)
