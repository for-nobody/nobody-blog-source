# 回归断言移交

本次使用原样的 06C、06E 与 Stage 1 测试。下表记录将来仅因 Glass 改版而需要迁移的断言。替换单条断言时应在对应卡记录旧选择器、新证据和等价覆盖，并复跑同一功能的既有夹具。此表中的验收要求来自 07A–07G 任务卡。

| 当前断言与入口 | 原有功能覆盖 | 后续 Glass 证据 |
| --- | --- | --- |
| `stage1-browser.cjs`、`vortex.cjs` 的 `.vortex-ring`、初次/刷新 5 秒像素采样，以及 `theme-acceptance.cjs` 的后台 CSS 动画时钟 | 正常和刷新时背景可见，后台暂停且恢复 | 07B、07F、07G 以新世界状态/渲染计数及对应真实像素检查背景成立、相位连续、隐藏/离屏停止或降频和回前台恢复。保留正常/刷新两组与动态 reduced-motion 对照。 |
| `stage1.test.cjs` 的 `.skills-constellation`、`.skill-node`、`◆技能◆` 和 SVG polygon，浏览器套件的 `checkConstellation`、7 个节点 hover 与手机 wrap | 七项数据无百分比，标签、连线和触达无冲突 | 07C、07E 在一个板上验证七个真实标签、连线端点对齐、沟槽/蚀刻局部响应、宽窄布局与键盘/触控。Rupture 继续执行现行星图条件。 |
| `stage1.test.cjs` 与 `stage1-browser.cjs` 的 `.project-tag-btn`、旧项目侧栏位置与 `theme-acceptance.cjs` 的 `.circle-reveal-overlay` | 选择/取消分类、空态、InputFlow 可读可点、非活动面板 inert，桌面和触控可操作 | 07E 用原 `data-project-*` 与可访问控件，按真实 DOM 状态完成条件等待，实测快速操作、重选、焦点、44 px 命中、项目链接全字段和两个空态。 |
| 静态和浏览器夹具的 `.droplet-title`、`.droplet-article`、`.card-glass-body` 及相关 Glass 样式选择器 | 归档只过滤本页，树状面板真实链接，日期／同日排序／分类与分页，摘要转义 | 07E 迁移到 `data-archive-*` 及实际标题、摘要、分类树和分页的语义结构，保留 0/1/13 夹具、子路径、标签/分类连接和键鼠触控矩阵。若调整桌面隐藏面板样式，继续实测可发现与可达。 |
| `theme-acceptance.cjs` 的 `.intro-block-motto`、`.text-card`、`.social-pills`、`.footer-copy` 与 `.project-status` | 品牌文字、简介、真实社交与项目状态，两主题正文一致，已知文本有实测对比 | 07E 用对应语义区域和实际合成背景测量，保留品牌/简介/项目数据对照、全文/锚点校验，扩展新色谱下正文、状态、链接和焦点的测点。 |
| `rupture-visual.cjs` 的旧 Glass 参考截图与本轮 Glass 截图 | 07A 旧视觉留作历史对照，06E Rupture 视觉及结构回归 | 07G 新增专属 Glass 正常、静态与 Art-off 证据。Rupture 的 CSS/模板/资源哈希、静态画面、真实三段入场、标题字距、暂停和非活动主题网络继续复跑。 |

## 两主题共享约定

- `layout/shared/views.ejs` 输出默认 Rupture 和惰性的 Glass 模板。Glass 挂载时移动唯一 `[data-prose]`，锚点和内容仍由真实 URL 到达。保留 `data-prose-slot`、核心导航、归档和项目 `data-*` 属性，或逐个更新消费者并复验两主题。
- 启动回归保留默认主题、`nobody-lab-ui`、旧 `v2/v3/acid` 迁移、非法/拒绝存储、跨标签同步、刷新及历史、无 JS、CSS/模块下载阻断、缺失模板、查询/锚点、首个可见帧和非活动主题请求隔离。首次启动与故障需按 07G 的实际场景记录，可手工核验的浏览器能力仍需证据。
- 旧 Glass 正文模板有原文和阅读进度，Rupture 正文另有目录及归档返回链接。后续 07E 在 Glass 正文落实目录与返回时使用现有 Hexo 标题锚点，Rupture 目录的移动浮层、Escape、焦点与锚点行为照常复跑。
- `publication.json` 与本轮 `routes.json` 提供路由、项目/技能、正文指纹和锚点基线。保留本地资源白名单、零意外站内 404、零未捕获异常、主题网络隔离和实际性能门槛。若新版使用新字体/模型/纹理格式，按真实路径更新白名单并继续检测未用素材和测试产物。
- 本轮性能使用 06C 的 4× CPU、150 ms、200,000 B/s 下载、每例三冷样本。既有测点是 Rupture 首页、项目、正文和旧 Glass 项目。07G 新增 Glass 首页与实际光学链路/动效/转场的测试，门槛沿用 LCP 中位数 ≤ 2.5 秒、CLS ≤ 0.1、冷缓存首屏艺术实传 ≤ 1,000,000 B。实验室 Event Timing 可供定位，真实用户 INP 留至上线。
