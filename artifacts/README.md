# 验收证据

`artifacts/<任务号>/` 保存随源仓库交付的精选证据。任务文档记录结论，精选目录提供可复现的报告、截图及路径索引。机器详情和运行日志保存在 `artifacts/runs/<任务号>/<run-id>/` 中。每次运行分配独立路径。`artifacts/tmp/` 用于临时处理，两个目录均由 Git 忽略。整个证据目录位于 Hexo 构建范围之外。

[本机原始证据索引](local-runs.md)列出历史任务引用的本机文件。GitHub 上的链接会定位到对应路径说明，截图、清单和报告可从下表直接查看。

在 `hexo-core/` 运行 `npm run clean`、`npm run build`、`npm test`、`npm run test:browser`、`npm run test:acceptance`。联合验收默认创建 `artifacts/runs/06C/<run-id>/`。设置 `THEME_EVIDENCE` 可指定新的专用目录，完整输出不可写进精选目录或网站发布目录。已启动的路径会保留标记，重试时用新的 run ID。浏览器夹具截图可用 `STAGE1_SCREENSHOTS` 指向同一 run 下预先建立的子目录。

| 任务 | 精选证据 | 本机历史位置 |
| --- | --- | --- |
| 01、03 | 已归档任务的验收记录 | 原临时目录当前无截图 |
| 04、05 | 已归档任务的验收记录 | `runs/04/legacy/`、`runs/05/legacy/` 保存可取的旧截图副本 |
| 06A | [路由及资源](06A/final/routes.json)、[原图哈希](06A/final/original-assets.json)、[glass 启动](06A/final/glass-startup.json)、[rupture 启动](06A/final/rupture-startup.json) | `runs/06A/legacy/{baseline,final}/` |
| 06B | [资源优化报告](06B/asset-optimization.json) | `runs/06B/legacy/`，内含 `asset-alpha.png` 及 `real-pages/` |
| 06C | [功能](06C/functional.json)、[性能](06C/performance.json)、[发布清单](06C/publication.json)、[桌面](06C/pages/rupture-home-1440.png)、[手机](06C/pages/rupture-home-390.png) | `runs/06C/legacy/`，内含完整截图、录制帧、日志和网络清单 |
| 06D | [整理索引与复验](06D/README.md) | `runs/06D/` 下对应的基线和最终 run |
| 06E | [视觉审阅与性能复验](06E/README.md) | `runs/06E/` 下对应的基线和最终 run |
| 06E-A | [二次完善、宽屏、Art-off 与实录](06E-A/README.md) | `runs/06E-A/` 下对应的基线和最终 run |
| 06E-B | [三段入场、前后关键帧与性能](06E-B/README.md) | `runs/06E-B/` 下对应的基线和最终 run |
| 06E-C | [首页原字距与三种候选](06E-C/README.md) | `runs/06E-C/` 下的候选截图、补测和最终 run |
| 07A | [双主题基线、G01–G20 映射和保护清单](07A/README.md) | `runs/07A/` 下的开工采集、原始失败日志及本机浏览器复跑 |
| 07B | [光学原型、实拍及运动/性能证据](07B/README.md) | `runs/07B/` 下的开工、各次原型复验和双主题回归 |
| 07C | [组件、材质、刻痕与合成对比](07C/README.md) | `runs/07C/` 下的开工、组件全量证据及双主题复验 |
| 07D | [原图迁移、艺术资源与首页光场](07D/README.md) | `runs/07D/` 下的原图审阅、编码、实拍及双主题回归 |
| 07E | [五类页面、光学排版与交接](07E/README.md) | `runs/07E/` 下的页面实拍、布局及双主题回归 |
| 07F | [光学事件、连续状态与转场实拍](07F/README.md) | `runs/07F/` 下的原始 JPEG 序列、时序、移动 trace 和双主题回归 |
| 07G | [Glass 实验失败结项](07G/experiment-closeout.md) · [2026-12-08 技术联验及审阅包](07G/README.md) | `runs/07G/` 下的同相位对照、正式页面实录、光学/组件、性能与双主题回归 |
| 07G-A | [隐藏界面、归档迁移及 Rupture 回归](07G-A/verification.json) | `runs/07G-A/` 下独立开工快照、迁移审计、复验及提交前检查 |
| 08 | [Rupture favicon 与标签页状态，已验收归档](08/README.md) | `runs/08/` 下的开工基线、图标编码、标签页时序、发布盘点及回归 |
| 09A | [生产候选与验收，已归档](09A/README.md) | `runs/09A/` 下独立开工、两次干净构建、浏览器回归、发布契约及问题复验 |
| 09B | [正式发布与公网验收，已归档](09B/README.md) | `runs/09B/` 下的首推、GitHub 文件树、DNS、TLS、HTTP、Chromium 性能与维护者确认记录 |
| 10A | [IHATEIT 本地接管、日落四机位和播放验证](10A/README.md) · [交接清单](10A/handoff.json) · [博客对照](10A/blog.json) | `runs/10A/` 下的原站备份、两次生成、断网浏览器报告、同机位 PNG 及恢复测试 |
| 10B | [IHATEIT 双语与旋律记忆](10B/README.md) | `runs/10B/` 临时资料、视口与自然播放报告 |
| 10C | [IHATEIT 北境积雪、轨迹与对照](10C/README.md) | `runs/10C/` 双路径基线、定机位和实走记录 |
| 10D | [IHATEIT 雨巷、三景切换与日落回归](10D/README.md) | `runs/10D/` 镜面与遮挡、轨迹、日落哈希和博客校验 |
| 10E | [整站回归、性能和恢复](10E/README.md) · [发布清单](10E/publication.json) | `runs/10E/` 内的干净构建、HTTP、断网与双路径报告 |
| 10F | [GitHub Pages 增量发布](10F/README.md) · [版本映射、HTTPS 与回退](10F/release.json) | `runs/10F/` 内的双库基线、独立检出、部署与公网报告 |
| 10G | [正式上线与回滚手册](10G/README.md) · [部署映射](10G/release.json) · [DNS](10G/dns.json) · [双站 Chrome](10G/browser.json) | `runs/10G/` 内的源站、DNS、Cloudflare 摘要、TLS、HTTP 与 Chrome 回归 |

06D 保留已有精选文件的路径及字节。`runs/<任务号>/legacy/` 保存当前工作区可取得的历史文件。全量映射包括原位置、新位置、大小与哈希。[历史迁移清单](06D/migration-map.json)
