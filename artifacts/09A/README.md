# 09A · 生产候选审阅

本地技术验收已通过。维护者于 2026-12-09 接受生产候选，09A 已结项归档。正式发布结果见后续 09B 公网验收。 [09A 归档任务卡](../../tasks/archived_tasks/09A_PRODUCTION_READINESS_AND_RELEASE_VALIDATION.md) · [09B 公网验收](../09B/README.md)

## 预览候选

在预览中查看首页、深路径 404 和「项目 → 解决方案」。404 可用 Tab 选中「返回首页」。InputFlow 显示「详情页建设中」，GitHub 仓库链接可用。 [首页](http://127.0.0.1:4090/) · [深路径 404](http://127.0.0.1:4090/missing/deep/path/) · [项目](http://127.0.0.1:4090/projects/)

下列命令在仓库根目录运行，预览当前版本。服务仅监听本机回环地址，未知路径返回自定义 `404.html` 和 HTTP 404。09A 的 62 文件候选属于历史版本，当时的[本机候选目录](../local-runs.md#09a-14)没有随源码提交。当前发布检查还会核对 10E 新增的独立页。

```powershell
npm.cmd --prefix hexo-core run build
npm.cmd --prefix hexo-core run test:release -- --preview
```

- 桌面、移动及禁用 JavaScript 的本地 Chromium 证据。 [桌面 404](screenshots/404-desktop.png) · [移动 404](screenshots/404-mobile.png) · [无 JS 404](screenshots/404-no-js.png) · [InputFlow](screenshots/inputflow-mobile.png)
- 候选包含 62 个文件、16 个 HTML 路由和 15 个可索引 URL。两次独立清理和构建的逐文件哈希一致。 [发布清单、字节数与 SHA-256](publication.json) · [候选目录](../local-runs.md#09a-14) · [双构建对照](../local-runs.md#09a-15)
- 36 项 Node 检查、130 项浏览器布局检查、761 个站内引用和 9 个发布拒绝夹具通过。浏览器覆盖正常与子路径 404、Rupture 入场与标签行为、隐藏 Glass 连续性。 [验收与退出码](verification.json) · [浏览器 404 六场景](../local-runs.md#09a-27)

## 交接

候选基于 `bf8cdc3792abf28fbd43cc9ebce14c096c57eed6` 及本轮未提交工作树。清单记录源文件集合与候选文件集合的 SHA-256。最终发布须与已审阅构建字节一致。 [源码与保留文件对照](../local-runs.md#09a-13)

GitHub 仓库经 HTTPS 验证，InputFlow 的计划详情域名在本次查询中未能解析。联合验收中桌面正文有一次 264 ms Event Timing 采样，独立五次键鼠复测最高 16 ms。真实移动系统切换、生产域名、证书、实际 GitHub Pages 404 和公网性能留待对应验收。 [风险与复测](../../tasks/archived_tasks/09A_PRODUCTION_READINESS_AND_RELEASE_VALIDATION.md#85-遗留事项与维护者确认)
