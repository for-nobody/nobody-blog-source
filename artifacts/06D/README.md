# 06D 整理与复验

基于 `59ca186` 的工作树在 2026-12-06（Australia/Brisbane）执行。Node 26.13.1、npm 11.20.0、Hexo 8.1.2、无头 Chrome 158.0.8127.107，使用本机回环 HTTP。运行 ID 中的时间为 UTC。

| 证据 | 用途 |
| --- | --- |
| [整理前清单](inventory-before.json) · [整理后清单](inventory-after.json) | 文件、大小与 SHA-256。历史结论和证据通过保留原件或逐文件迁移保存。 |
| [迁移清单](migration-map.json) | 原图、精选报告和完整历史输出逐项对应。01 和 03 的原临时目录无可恢复的截图。 |
| [Git 规则审计](ignore-audit.json) | 规则探针、原图的实际索引条目、验收运行目录保护。 |
| [发布差异](publication-diff.json) | 基线、真实最终构建及两套隔离构建的全部输出清单。 |
| [验收结果](acceptance.json) | 命令、活动 DOM、截图及性能对照，含首次取样问题和专项复测。 |
| [代表截图](screenshots/home-equivalence.png) | 两主题的桌面及手机首页前后对照。 |

完整运行输出保存在本机的 `artifacts/runs/06D/baseline-20261205T214718638Z/` 和 `artifacts/runs/06D/final-20261205T215356988Z/`。这些目录含正常渲染截图、受控对照截图、原始性能样本、网络和命令日志。它们由 Git 忽略。

复跑时从同一源码基线建立独立工作区，保留整理前真实构建。在 `hexo-core/` 对两版运行 `npm run clean`、`npm run build`、`npm test`、`npm run test:browser` 和 `npm run test:acceptance`，各用新的 `THEME_EVIDENCE` 目录。静态视觉对照使用 1440×900 和 390×844、DPR 1、减少动效、同一本机字体，在两边均停用装饰图标 CDN 并隐藏浏览器滚动条。项目页选中解决方案，页面保持初始滚动位置。报告记录正常浏览器验收中的布局和活动首屏请求，以及两边采用相同静态条件的像素和 DOM 对照。
