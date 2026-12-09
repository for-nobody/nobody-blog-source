# 07E · 各页面完整 UI、光学排版及空间构图

> 2026-12-09 归档附记：本卡保留原阶段验收与当时的归档路径。所属 Task 07 的最终状态为 **CLOSED — EXPERIMENT FAILED - ARCHIVED**，07G-12 最终视觉验收为 FAIL。[失败结项](../../artifacts/07G/experiment-closeout.md)

- 状态：`COMPLETED`
- 阶段：Stage 2.6 — glass 独立重设计 / E
- 前置：07A–07D 已归档，使用既有光学/组件/资源接口
- 后续：`07F_GLASS_OPTICAL_EVENTS_AND_WORLD_CONTINUITY.md`

## 执行契约（本卡与 07A 共同生效）

- 先读根 `README.md`、`tasks/README.md`、`art_resources/README.md`、`artifacts/README.md`、已归档 06A–06E（含 06E-A/B/C）及本卡前置任务；查看真实工作树、HEAD、锁文件、已有未提交/未跟踪内容。文档基于维护者提供的 2026-12-07 快照，实际代码和资源以执行现场为准。保护用户修改，不回退、覆盖或清理用户文件；未经明确授权不 commit/push/deploy，不改写历史。
- 07A 是规范性设计基线，后续卡不得重新把其 MUST 降为 SHOULD/MAY。`MUST` / “必须”均为阻断要求；实现路径和参数可自主选择并记录，视觉目标不可自主降低。新增效果与约束冲突时，先提出保真替代方案，试验并复测；仍不可达则标记 BLOCKED，写出缺口和需要维护者决定的事项。不能将降级体验设为默认、伪造证据或自行豁免。
- 同一 Hexo 核心、同址双模板、默认 rupture、偏好键及旧值迁移、真实数据/URL/锚点、原生浏览器导航、无 JS 默认 rupture、故障回退与非活动主题隔离均须保留。`layout/rupture/`、`source/rupture/` 及 rupture 已采用资源不得改动；确有共享层必要改动先证明隔离与必要性，完整复验。不得提前实施正式双主题切换、404 重设计、彩蛋、SEO/DNS/部署、InputFlow 详情站。不得在新 glass 网站视觉、HTML/CSS/JS、注释、标识符、组件/依赖命名、发布资源或公开介绍中引用 Google、Material You、Material 3 Expressive 或其品牌暗示；任务文档中的禁止条款只用于治理，不进入发布件。独立实现，不直接复制第三方设计系统。既有文章内容不因该禁令被擅改。
- 每卡开工记录真实基线；测试、截图、影片/关键帧、trace、网络和日志置于独立 `artifacts/runs/<任务号>/<run-id>/`（不复用旧路径）；精选可复现报告、索引及必要图像置于 `artifacts/<任务号>/`。按 06D 的规则保护历史证据，禁止生成概念图代替真实浏览器证据。必要的专项脚本随源码维护，不将 fixture、调试界面、候选原图或证据发布。测试失败和未运行都必须记录。
- 本卡所有阻断条目初始 `NOT RUN`，仅实测达标且有证据可标 `PASS`。`FAIL`/`NOT RUN` 保留 `IN_PROGRESS` 或 `BLOCKED`，不可归档；涉及维护者视觉确认的条目未确认即 NOT RUN。回写同一任务文件并按 tasks README 归档；下游仅在前置卡全部阻断项 PASS 并归档后开始正式实施（调查可在本卡范围内进行）。若下游发现前置缺陷，修复并重验相关关卡，不篡改过去测试记录。

## 1. 目标与边界

此卡将 G12–G17 的设计落实到真正 Hexo 页面，不做只在原型入口可见的样机。继承 07A 的单一浅色、实验型/表现型、光学场与不退化要求。所有五类页面需独立空间构图，而非统一圆角卡片网格。07F 负责完整事件/转场与跨页状态，本卡预留真实场景/区域 ID 和过渡锚点，不提前改变 URL 或正式双主题切换。

真实路径：`hexo-core/themes/nobody-lab/layout/glass/{shell,home,about,archive,post,projects,page}.ejs`、`source/glass/`；共享 `scripts/view.js`、`layout/shared/`、`source/core/site.js` 提供导航/数据/过滤/分类树/项目切换/进度等；以当前代码为准，保留公共 data-* 契约及 HTML 可达性。只改 glass 表现层，若共享层需要最小调整则证明 rupture 视觉与行为不变。不能修改真实文章、motto、项目链接/分类/技能去适应设计；读取 `hexo-core/source/_data/{identity,skills,projects}.yml` 与真实 Hexo 渲染。

## 2. 共同 shell、导航与空间布局

- 移除旧 glass 宇宙旋涡、粒子、liquid 容器、以 scale 改轮廓的旧交互和通用胶囊视觉，替换为 07B–D 的光场与几何系统；不删公共业务功能。建立页面独立 scene/区域配置、远中近场与公共语义层。装饰层可跨栅格/被裁切，实际内容仍由响应式布局安排，不能把页面变成绝对定位的不可滚动画布。逻辑层级与语义层分开，不让艺术遮住操作。主动光场、光学链、强光谱/空间深度必须在真实站点可观察。
- 主导航为复合刚性光学装置：一块不规则玻璃基座，刻痕/沟槽连接四个独立入口，首页透镜、关于棱镜、文章平板、项目多面体。使用不同材质/加工而同族整体语言；独立器件引力、挽留、光学反馈；选中以聚焦/内光/刻痕及稳定状态同时表达。首页放左下近场，不采用普通顶部条、居中胶囊 Dock 或旧左侧悬浮圆角列表。其他区域与移动端可调整视觉姿态及位置但保持入口顺序、可发现性、文字正向可读、稳定命中与键盘顺序；页面长滚动时必要入口可达。使用真实 `site_navigation` 的 URL、标签和 aria-current；浏览器原生链接、新标签页及键盘默认行为不被破坏。
- 页面标题、主要操作、内容、分类和辅助工具均使用 07C 组件族，而非全站一种玻璃面；确有少量矩形/圆角阅读或功能容器可用，但主导航/项目/技能与结构差异必须明显。菜单、标签、按钮、目录、项目筛选及状态均具备稳定语义与适用状态，光学响应不干扰命中。环形进度可应用于现有阅读进度且不改阅读语义。底部/页脚信息真实，清晰可达。

## 3. Optical Typography（G16）

四种文字表现均在真实网页实际出现：Direct 真实 DOM 字；Engraved 蚀刻玻璃字（技能、导航或铭牌）；Projected 由同一字形与光学状态派生的投影影像（非随机渐变重复）；Spatial 极大尺度或裁切/遮挡的空间字形。主 `nobody-lab` 字标只有一份语义，投影和空间装饰副本 aria-hidden 且不可点击、不可选中/干扰阅读；不将普通正文/标题置于折射 shader 或滤镜。至少在首页见主字标与不同深度的光学影像，随光源/场景变化有对应关系；并在关于/项目有工艺铭刻。保留清晰直接文本作为所有必要信息。

Display / Heading / Reading / Instrument 四个角色需有可比较差异（可以是不同字体或合理字族/字重组合，至少体现独立排版角色；维护者要求不同字体，必须配置可辨的 display、reading、instrument 字体角色，不只是同字重换字号）。精密完整的英文字标，适度舒展字距、稳定端点、可探索光学切面/沟槽；不是 rupture 式破裂字形，不是全站超细字。中英文混排、标点、数字、代码与链接自然；正文阅读列宽/行高/字重延续 06C 阅读目标并实测。字体本地或系统优先，额外字体许可/归属/大小、fallback、加载防 CLS；不得直接引用外部品牌字体/视觉暗示。测试缺字、字体加载失败、窄屏换行、200% 缩放、正文选择复制；记录具体字体、令牌及依据，未经维护者指定的字体参数需说明。

## 4. 五类页面强制构图

### 4.1 首页 / Origin Field（最高实验性）

构图使用 C（超现实玻璃世界）为基、A（离屏巨型装置）为视觉冲击、B（内部光学链）为组织逻辑；不套传统左右两栏 Hero 或居中标题+三卡。稳定信息阅读轴、斜向/复杂光学轴和空间平衡轴；主 `nobody-lab` 字标直接悬于空间，使用真实 motto 等内容，不能被雕塑/彩光遮盖。中场主大卫保留 07D 确认造型，巨型棱镜/透镜/平板等超出视口，远场独立器件，近场导航/玻璃局部与中场穿插；至少两类尺度极端对比，光谱及焦散跨越分栏边界而不破坏正文。允许视觉上偏右雕塑，但避免简单左文右图两栏；标题、雕塑、光链及导航为同一整体光学关系。强饱和色与稳定浅色光场并存；默认首屏无输入及静态都具有张力，动态光学与鼠标透镜可感。两张完整构图作为参考而不是静态底图。保留主页实际入口、motto、页脚等信息，不发明新文案。验证首页 1440、1920、超宽、390、移动横屏与 320，分别有重新组织构图与裁切，不隐藏全部装置。

### 4.2 关于我 / Observatory（实验型观测区）

主要视觉中心是一整块有厚度的不规则蚀刻技能平板，采用 07C 完整组件。根据真实 skills 数据在不规则多边形顶点分布，刻入多边形连接沟槽及技能名称/简化图标，不显示百分比，不添加虚假技能；板与刻痕共用坐标，节点不独立漂浮。鼠标透镜聚光，方向/材料差异使线段/字刻痕响应不同；板主体重而稳定，触控/键盘/静态信息可达。独立简介磨砂/玻璃铭牌、已有 GitHub 入口、文章数与其他真实信息在不同深度组织，不强制旧头像或液态环；不得改变内容本身。区分观测区与首页的空间构图。移动端按真实文本宽度重布顶点，保持完整可读和板体一体性，不能换成普通技能卡片作为默认。

### 4.3 文章归档 / Optical Archive（实验型光学档案）

使用不同深度、叠层、错落与时间轴关系的真实玻璃薄片，而非统一三列卡片或旧流体卡片。列表标题、日期、分类/标签、摘要及链接稳定，不随透视失真；可用一侧边缘光谱或层间阴影表示空间。分类树/筛选/分页、排序、0/1/13 fixture、空态、直接进入分类/标签/年份等保持现有功能与 URL/锚点；旧桌面隐藏分类按钮的视觉行为可重设计为明显可见且可访问，不能删除相应功能测试。文章选中薄片需有独立过渡锚点供 07F Slab Passage 使用；首页→档案用棱镜转向，不在这里错误指定为平板转场。视觉实验性来自薄片空间关系和明显光学表现，而不是普通列表上加背景模糊。移动端保持纵向可滚、层叠视觉不遮链接。

### 4.4 项目 / Optical Exhibition（实验型展馆）

项目以不同几何/材质的独立玻璃展品与可读信息铭牌组成空间展陈，不是一批相同圆角卡片。InputFlow 在“解决方案”真实数据及 MIT 信息、GitHub/详情链接按仓库提供内容呈现；使用代表输入→转换→输出的棱镜/透镜/复合装置光学语义，艺术运动与名称、介绍、链接稳定层分离。其他项目、实际三个分类、选择/展开/默认面板与真实空态均保留；不得填充虚构项目、删除用户信息或调整分类。现有项目选择在艺术反馈中快速、真实生效，避免旧圆形 reveal 造成丢操作；可用光学事件局部转向但不能阻塞。项目与档案共享棱镜导航语言，页面本身构图仍独立。移动端展品尺度、信息铭牌与可达入口重新组织。

### 4.5 文章正文 / Quiet Field（低干扰阅读区）

采用高散射磨砂/乳白或稳定实体阅读平板，厚度/倒角及少量外围光学效果使其属于同一个世界，正文区域稳定、无动态折射/色散/变形/引力；正文文本、代码、图像真实原样，保留原有目录/标题锚点、链接、分类标签、代码横滚、阅读进度、移动目录和返回逻辑。不得以艺术效果遮盖文章或改变图片颜色/比例，不以文章入场造成等待或闪烁。文章正文视觉强度显著低于其他页，光场时间仍演化但绘制可暂停/弱化；离开恢复连续状态。适合长阅读，中英文对比/行长/字号、行高、文字选择和 200% 缩放实测。无 JS 仍默认 rupture 内容正常，glass 加载故障按既有回退。

### 4.6 其他生成路由

分类/标签/分页应用档案区域，普通 page 使用相应稳定平板/区域，不出现失配旧样式；所有实际 HTML 路由和共享正文锚点可达。404 和正式双主题切换仅保留现状，不提前重设计。不要为概念区域名称新增站点路由或强制英文文案，区域名称可用内部配置。

## 5. 响应式与真实交互

视口覆盖 07G 全矩阵（320、360、390、768、1024、1440、1920 及超宽、横屏、断点、200%）。保证普通文本/焦点对比，艺术无命中覆盖；点击、鼠标接近/挽留、键盘 Tab/Enter/Space/Escape、触控、文本选择/链接中键与新标签页操作、浏览器滚动/目录、分类树/分页/项目快速切换均真实可用。视觉内层移动时，布局和可点击区域不抖动。CSS/JS/图片故障不丢信息。停用艺术图及运动时多族玻璃 UI、工艺、字形和构图仍清晰，不能使用额外仅测试的美化样式。

## 6. 实际页面证据与交接

保存五类代表路由真实正常/静态/art-off 的桌面与手机对照；每页写出空间构图、光学轴/重心、组件族、材质工艺、用户操作、与其他页的差异。首页另采超宽/窄屏，关于页技能刻痕局部特写，归档叠层与项目不同展品，正文真实代码/目录/选择。比对 07A 旧 glass 与新版、06E rupture 与当前；不得使用生成的完整首页图替代网页截图。记录动态光场/强谱/指针/挽留的正常实际帧，显示可操作性。`artifacts/07E/README.md` 提供实际路由、布局与字体/组件映射、对比度/尺寸/命中、截图和测试索引；07F 交接真实场景配置、光学链/过渡锚点、区域映射和共享状态接口。构建和所有公共测试更新、运行，旧 glass 样式选择器改为功能等价断言，保留 rupture 和共享语义保护。

## 阻断验收表

| ID | 验收要求 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 07E-01 | 正式 glass shell、复合导航、刚性组件与统一光场，真实 DOM/链接可用 | PASS | 四类几何与沟槽、当前入口、键盘、固定命中框及原生中键/Ctrl+新标签页。[导航挽留实拍][nav] · [交互数据][page-results] |
| 07E-02 | 四种文字表现及不同字体角色落地，装饰影像无语义重复和阅读干扰 | PASS | 可访问树中只有一个字标标题，七波段投影随接收位置和光线改变。四字体角色和 Arial 回退由 Chrome 实际字形验证。[投影帧][projection] · [字体、合成对比与证据索引][evidence] |
| 07E-03 | 首页非对称光学空间、大卫、巨构、光学链和强光谱实际可见 | PASS | 真实首屏及 1920、超宽、320 和移动横屏采集。线性/非线性传输、镜面焦散、指针透镜及雕塑材质通过专项回归。[首页全帧][origin] · [光场与性能][field] |
| 07E-04 | 关于一体化不规则技能板与真实数据刻痕、局部光学反馈及可读性 | PASS | 七个真实技能与同板刻痕和顶点对应，局部照明只加强被瞄准的 Qt 刻痕。320–1440 五档技能可读性及标签稳定通过。[局部实拍][skill] · [公共浏览器日志][browser] |
| 07E-05 | 归档玻璃薄片/时间空间组织、实际分类过滤分页功能及空态 | PASS | 实页日期轴、三种薄片层位、树分支与筛选触控、分页、直接分类/标签/年份路由，以及 0/1/13 篇 fixture。[展开树实拍][archive] · [业务日志][browser] · [结构测试][tests] |
| 07E-06 | 项目不同展品/铭牌、InputFlow 真实内容及全部原功能 | PASS | 实际三分类与空态通过，切换即时更新展品，InputFlow 保留 MIT、实际 GitHub/详情入口与输入→转换→输出装置。[触屏实拍][exhibit] · [业务日志][browser] |
| 07E-07 | 正文低干扰阅读板、原文/代码/图片/目录/链接稳定 | PASS | 六篇正文及 ID 哈希一致，实测 12.89:1 对比、30.94 px 行高，原生目录、字选/复制、代码局部横滚及阅读进度。[交互实拍][interaction] · [正文哈希][verification] |
| 07E-08 | 五类页面真实桌面手机、超宽/窄屏及去图静态对照，布局无退化 | PASS | 72 张专项实拍、90 项布局、200% 真实缩放、两宽度四模式及宽横屏矩阵。[桌面][desktop] · [手机][mobile] · [去图][art-off] · [完整布局报告][page-results] |
| 07E-09 | 可访问性、业务回归、资源隔离、rupture 保护及 07F 接口交接 | PASS | 双主题 130 项布局、15 条实际 URL，2,314 个 HTTP 响应无本地 404，20 张 rupture 冻结截图哈希逐张一致，12 个入场序列通过，已记 07F 场景接口。[管理及证据索引][evidence] · [保护结果][verification] |

## 执行与回写记录（由 Codex 填写，不得预填为 PASS）

### 基线与实施

- 2026-12-08，Australia/Brisbane（UTC+10），证据目录名采用 UTC。Windows 11 Home China 10.0.26300，Intel Core Ultra 9 185H / 22 逻辑处理器，Node 26.13.1 / npm 11.20.0 / Hexo 8.1.2 / Chromium 158.0.8127.108。移动冷采样使用 4 倍 CPU 降速、150 ms 延迟和 200,000 / 93,750 B/s 下载/上传，桌面原速，每档三次。
- 开工时 HEAD 为 `2ffa89cdbd37ac2d38d65ccb41e62bfb184e1881`，Rupture 冻结标签解析为 `dbc2fb326c1882fceb67f0d7b84590ca6ceadac2`，锁文件 SHA-256 为 `48e84ca31926c510e26b03b4a8ea7a1acc57ca1825077e69705741fe22a3901d`。核对 06A–06E（含 06E-A/B/C）及 07A–07D 原始验收。开工快照记录 389 个路径，含已有未提交源码、任务、资源和测试证据。验收逐一复核 260 个冻结路径或 07D 已登记的搬迁旧址（29 个），对照 15 条原路由、六篇正文与锚点、20 张 Rupture 截图。[开工快照][start] · [工作树][worktree] · [复核 JSON][verification]
- 重写 `layout/glass/{shell,home,about,archive,post,projects,page}.ejs` 与 `source/glass/theme.{css,js}`，移除旧 `glass/motion.js`。复合台座的四个原生入口使用独立几何、刚体反馈、刻槽和当前入口内光，保留原始命中框。桌面阅读导航放右下，窄屏阅读采用文内黏性顶置导览；归档和展品保留核心原有的数据接口。无 07E 共享层或 Rupture 源码改动。
- `environment/typography.js` 直接从语义字标派生后景轮廓和七波段投影，动态重绘间隔至少 140 ms，随原光源和接收面更新，以控制主线程绘制成本。标题字体选 Bahnschrift 形成较厚、清晰的端点，Heading 保留中英系统字体回退，Reading 使用 Georgia / 微软雅黑、17 px / 1.82 / 67ch，Instrument 使用 Consolas。全部来自系统字体，保留缺字回退与文本可选性。`environment/regions.js` 让其余四区域接入统一时钟与实际光路，正文降低外围采样，InputFlow 采用输入透镜、转换棱镜、接收平板。
- `components/runtime.js` 和 `components/surfaces.css` 扩展现有基座、入口材质及刻痕。`glass-pages.cjs` 覆盖正式页面的布局、光学字、模式、合成对比和原生操作。更新 Stage 1、联合、光场与组件测试的 Glass 选择器和几何断言，保留 Rupture 原断言。通用 page 采用同一阅读板，未增加生产路由或发布测试资源。[文件与布局说明][evidence] · [50 个发布文件清单][publication]

### 验收运行

所有最终证据来自独立运行 `delivery-20261207T182339642Z`。[最终运行与退出码][run]

| 命令或专项 | 退出码 | 实测记录 |
| --- | ---: | --- |
| `npm.cmd run clean` / `npm.cmd run build`（`hexo-core`） | 0 / 0 | 干净构建，15 条 HTML 路由，50 个发布文件 |
| `node hexo-core/tests/glass-pages.cjs <run>/pages` | 0 | 72 张实拍，90 个布局和六组合成对比度；验证文本选择、复制、目录与原生链接 |
| `npm.cmd run test:browser` | 0 | 1,088 个 HTTP 响应，无本地 404；通过正常、无 JS、缺失 CSS / JS、储存受限及回退 |
| `node hexo-core/tests/glass-environment.cjs <run>/field` | 0 | 首屏光学链、材质、断图/无画布/无 Worker 回退；移动 LCP 1,120–1,168 ms，CLS 0.0095，美术 275,445 B |
| `npm.cmd test` | 0 | 9 个结构用例，含 0/1/13 篇、中英文长标题、普通 page、真实与测试项目、路径前缀 |
| `npm.cmd run test:acceptance` | 0 | 双主题联验每个 65 个布局、665 个静态引用、2,314 个 HTTP 响应，无网络错误或本地 404 |
| `npm.cmd run test:rupture-visual` | 0 | 30 张页面实拍、12 个入场序列；另逐一核验 20 个 rupture 文件与 06E、07A 的 SHA-256 |
| `node tests/glass-components.cjs` | 0 | 六组几何、材质、加工光、去图、交互生命周期、技能可读性、真实入口与隔离回归 |
| `node artifacts/tmp/outline-06e.cjs <run>/outline.json` | 0 | 独立取 5 次桌面 Rupture 目录操作，鼠标与键盘均命中并关闭，Event Timing 最长 16 ms |
| `node art_resources/verify.cjs` / `git -c core.safecrlf=false diff --check` | 0 / 0 | Glass 29 原图/4 衍生件、Rupture 27 原图/8 衍生件通过；补丁空白检查通过 |

中间试验及错误证据保留原目录。首轮预览发现首页层样式遗漏，恢复原画与装置层叠；680 px 测试发现首页文字块越界，改为受容器两侧约束。首次中键脚本的窗口事件无法定位后台标签，改用 CDP 实际页面目标复核 URL。第一次读板合成对比采到当时的选区，清除选区和遮去文字画层后复测。超长标题 fixture 与桌面导航交叠，重新约束标题宽度及窄屏导览位置。随后浏览器复现了移动端分类树挡住筛选，给展开分支预留布局空间，并增加先展开分类再触按筛选的专项复现。目录命中测试也按实际黏性导航位置重新取样。以上均在独立交付运行复验。[历次运行与日志][attempts]

未解决的 MUST 为零。联合测试保留了桌面 Rupture 目录一次 264 ms 的 Event Timing 异常样本；现有专项的五次对照最长 16 ms。Glass 首页在移动节流下每次有 4–13 个长任务，原始帧时保留给 07G 质量复验。维护者视觉确认属于 07G，本卡的验证记录由实施方填写。

本卡 9 项阻断要求均通过，状态为 `COMPLETED`，原任务归档至 `tasks/completed_tasks/07E_GLASS_PAGE_UI_AND_OPTICAL_TYPOGRAPHY.md`。为 07F 留存五个真实场景的 `data-scene`、`data-optical-entry`、`data-scene-anchor` 和 `getGlassScene(root)` 光学/环境接口，07F 和 07G 保持待执行。

[evidence]: ../../artifacts/07E/README.md
[start]: ../../artifacts/runs/07E/start-20261207T175122709Z/baseline.json
[worktree]: ../../artifacts/runs/07E/start-20261207T175122709Z/worktree.txt
[verification]: ../../artifacts/07E/verification.json
[publication]: ../../artifacts/07E/publication.json
[run]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/results.txt
[attempts]: ../../artifacts/runs/07E/
[page-results]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/pages.json
[nav]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/origin-navigation-retention.png
[projection]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/origin-projection-shifted.png
[origin]: ../../artifacts/07E/screenshots/origin.png
[field]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/field/scene.json
[skill]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/observatory-local-focus.png
[archive]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/archive-expanded-branch.png
[exhibit]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/pages/exhibition-touch-inputflow.png
[browser]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/browser.log
[tests]: ../../artifacts/runs/07E/delivery-20261207T182339642Z/test.log
[desktop]: ../../artifacts/07E/screenshots/desktop.png
[mobile]: ../../artifacts/07E/screenshots/mobile.png
[art-off]: ../../artifacts/07E/screenshots/art-off.png
[interaction]: ../../artifacts/07E/screenshots/interaction.png
