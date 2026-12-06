# 06E rupture 审阅与证据

维护者于 2026-12-06（Australia/Brisbane）确认预览完成，06E 母卡和三张子卡已归档。定稿字距为 `-0.035em`。[06E 母卡](../../tasks/completed_tasks/06E_RUPTURE_VISUAL_REINFORCEMENT.md) · [06E-A 入场](../06E-A/README.md) · [06E-B 首页结构](../06E-B/README.md) · [06E-C 字距定稿](../06E-C/README.md) · [结项复验](closeout.json)

## 首轮审阅历史

本轮以 06D 归档后的真实站点为基线。完整证据保存在本机 `artifacts/runs/06E/baseline-20261205T220339675Z/` 与 `artifacts/runs/06E/final-20261205T221545401Z/`。运行 ID 使用 UTC，任务记录使用 Australia/Brisbane。全分辨率截图、完整首屏录制帧、网络和性能样本由 Git 忽略。下列精选报告、对照图和时序图可随源仓库交付。

- 五类页面桌面及手机前后对照。每行依次为改版前、改版后、改版前去图、改版后去图。[桌面 1440×900](screenshots/desktop.png) · [手机 390×844](screenshots/mobile.png)
- 无输入实录首屏帧及鼠标悬停、按压前后的实际反馈。[首屏时序](screenshots/startup.png) · [交互反馈](screenshots/interactions.png)
- 实施方的设计自查、页面差异和剩余取舍。[视觉审阅](visual-review.md)
- 动作、主题资源隔离、全路由报告和原图保护。[验收摘要](acceptance.json) · [性能样本](performance-summary.json) · [资源差异](asset-diff.json)

审阅服务已在本机回环地址启动，五类页面逐一返回 HTTP 200。也可在 `hexo-core/` 运行 `npm run server`，访问命令返回的地址。从浏览器开发者工具执行 `nobodyLabTheme.set('rupture')`。需查看对照主题时使用 `nobodyLabTheme.set('glass')`。[打开本机首页](http://127.0.0.1:4040/)

| 页面 | 路径 |
| --- | --- |
| 首页 | `/` |
| 关于我 | `/about/` |
| 文章索引 | `/archives/` |
| 正文 | `/2026/01/28/qt-01-first-project/` |
| 项目 | `/projects/` → 解决方案 |

复测先运行 `npm run clean`、`npm run build`、`npm test`、`npm run test:browser` 和 `npm run test:acceptance`。将 `RUPTURE_EVIDENCE` 指向同一独立 run 目录，再运行 `npm run test:rupture-visual`。要采集原版对照，在原版构建上调用 `npm run test:rupture-visual -- --baseline`，并改用另一个 run 目录。专项截图在双方用同一设置采集。视口 1440×900 或 390×844，DPR 1，系统字体，浏览器滚动条隐藏。稳定性对照启用减少动效，双方停用外部装饰图标 CDN。去图同时屏蔽 rupture 专属图片请求，隐藏 `data-background` 装饰并停用动画与过渡。保留组件 CSS 和阅读内容。时序组启用实际动画，记录导航后的真实时间戳与第一可见帧，移动 DPR 为 2。

首屏性能依 06C 的 4× CPU、150 ms 延迟和 1.6 Mbps 下行协议。项目页移动冷测的 Resource Timing 在采样点未回报图片字节，同次 CDP 网络已记录素材返回 200 和 166,896 B。精选报告并列保留两个读数，以 CDP 对照实际传输。桌面正文的组合脚本前后均出现 248 ms 记录，五次独立鼠标及键盘目录操作均完成，最高可见计时 24 ms，无长任务。[性能样本及独立复测](performance-summary.json)
