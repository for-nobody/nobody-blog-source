# 06A · Dual-theme Architecture Refactoring

状态：`COMPLETED`\
阶段：Stage 2.5 — 独立 UI 重设计 / A：架构基础\
前置：Task 01–05 已验收归档（重点阅读 `04_BRANDING_AND_UI_FINALIZATION.md`、`05_PROJECT_SHOWCASE_AND_CONTENT.md`）\
后续：`06B_RUPTURE_VISUAL_DESIGN_AND_IMPLEMENTATION.md` → `06C_RUPTURE_INTEGRATED_ACCEPTANCE.md`

## 1. 任务目的与执行方式

先阅读 `tasks/README.md`、根目录 `README.md`、前置任务及本阶段三份任务卡，检查 `git status`、当前文件、构建环境和未提交改动；将本卡标记为 `IN_PROGRESS`。本文基于 Task 04/05 完成后的 `nobody-blog-source-main(1).zip` 快照及维护者后续设计讨论制定，执行以真实工作树为准。以下路径均相对仓库根目录。

本任务把现有「一套 EJS DOM + 两套 CSS/JS」重构为「一个 Hexo 内容核心 + 两套独立表现层」。两套主题应能拥有不同的页面结构、公共框架、组件、背景和动画，同时共享全部真实内容、路由与功能逻辑。不新建第二个博客，不迁移 SPA，不引入后台服务。

06A、06B、06C 可在同一 Codex 会话中连续实施，但必须按顺序推进、分别回填记录、按各卡验收后归档。06A 不负责完成 rupture 美术设计，06B 不负责最终 glass 改版，06C 不代替前两卡的专项验收。

### 1.1 决策优先级

- **确定项 / MUST**：维护者已确认的主题名称 `glass`、`rupture`；弃用 `acid`；全站取消亮暗模式；rupture 单一暗色环境；同一内容核心、两套预构建 HTML 模板、浏览器使用原生 HTML `<template>` 机制选择；同一 URL；正式双主题切换 UI/转场与 404 在 glass 重设计落地后一起设计。
- **默认实施约束 / SHOULD**：继续 Hexo + EJS + 原生 CSS/JS；默认使用 rupture（沿用原 acid 默认位置），无 JS 保留默认主题可读页面；glass 固定为现有暗色外观作为过渡基线，不代表其最终设计。可对非维护者明确决策的实现细节做合理调整，必须记录依据、测试结果及影响。
- **自主实施 / MAY**：具体目录名称、视图数据接口、模板插槽、资源加载与失败回退方法，在满足上述要求的前提下由 Codex 选择。不要为了严格复刻目录示例而增加无意义抽象。

旧任务中关于 glass/acid、亮暗模式的约束被本卡明确取代；其余内容、数据保护、功能及验收要求仍然有效。历史归档原文不改写。

### 1.2 当前阶段不做

- glass 的完整视觉重设计、正式主题切换器及跨主题转场、404 新页面、彩蛋系统。
- 生产 URL/SEO/Sitemap/Robots、GitHub Pages 发布流程、DNS/HTTPS、公网部署及 Solutions 独立网站；不执行 `npm run deploy`，不修改远程仓库。
- 不新增博文、虚构项目、个人资料、未批准的许可证变更；不改文章内容和永久链接。

## 2. 基线审计与保护

已知快照位置（执行时核实）：

| 位置 | 当前职责 / 待处理 |
| --- | --- |
| `hexo-core/_config.yml` | 单一 Hexo theme `nobody-lab`、现有路由/部署配置；本阶段不做生产配置 |
| `hexo-core/themes/nobody-lab/layout/{layout,index,about,archive,projects,post}.ejs` | 共用 DOM，部分 `glass-*` 类被两套主题使用 |
| `.../source/site.js` | 启动、v2/v3 选择、明暗偏好、共享页面交互 |
| `.../source/site.css` | 公共样式与部分现行视觉结构 |
| `.../source/style-v2.css`、`script-v2.js` | 原 glass |
| `.../source/style-v3.css`、`script-v3.js` | 原 acid，过渡基线 |
| `.../scripts/archive.js`、`projects.js` | 共享文章/项目数据逻辑 |
| `hexo-core/source/_data/projects.yml` | InputFlow 的唯一业务数据来源 |
| `hexo-core/source/_posts/`、`source/about/`、`source/projects/` | 真实内容与页面入口 |
| `hexo-core/tests/` | 静态测试、浏览器测试、fixture、背景与技能几何专项 |

`...` 指 `hexo-core/themes/nobody-lab`。基线需盘点全部路由、文章标题/日期/slug/分类/标签/正文锚点、项目分类和链接、导航、归档筛选、技能七边形、现有文章与项目交互、无 JS 降级、资源与本地存储行为。记录 glass 暗色页面截图与必要的交互证据，供迁移对照。

在 `hexo-core/` 执行（缺依赖时按锁文件 `npm ci`；Windows 可用 `npm.cmd`，浏览器按既有 `CHROME_BIN` 等设置）：

```sh
npm run clean
npm run build
npm test
npm run test:browser
```

记录环境、命令、退出码、失败与当前工作树；Task 05 历史记录为静态 8/8、真实六篇文章、15 HTML 页面及旧四外观矩阵，**不是本轮实测结果**。保护 `_design_backup/`、根目录 `archives/`、原图、文章、用户未提交工作；禁止破坏性 Git 操作、擅自提交/推送或覆盖工作。

## 3. 目标架构：Content / Core / Presentation

### 3.1 Content：唯一内容来源

- Markdown 文章、关于页内容及站点配置继续由 Hexo 管理。不得把真实文章文本复制到主题各自的数据源。
- 保留 `projects.yml`、共享校验逻辑、三类项目与真实空状态。将当前 `about.ejs` 中硬编码的七项技能抽为共享数据（例如 `skills.yml`）；技能名称、图标标识等内容与视觉坐标分离，主题可分别维护节点位置。首页原标语、导航名称/逻辑入口如需跨模板使用，提取为共享配置或 view model，避免重复硬编码。
- 保留原首页 `nobody-lab`、`在确定性之外，`、`寻找未被命名的可能。`、`—— nobody，即无限。`；个人简介 `懒得写了喵，反正就是喵`；个人 GitHub `https://github.com/for-nobody`。不得以设计示意文案替代真实内容。
- 技能为 `QT`、`React`、`Node.js`、`Docker`、`数据库`、`NGINX`、`Python`；不得恢复熟练度百分比、补充未经确认的个人信息或伪造关系。
- InputFlow 保持 Task 05 确认的名称、简介（触控板为实验性）、Windows、MIT、v1.0.0、Rust/Win32 API/WinUI 3、正式详情 `https://solutions.for-nobody.com/input-flow`（建设中）、独立 GitHub `https://github.com/for-nobody/input-flow`。C++、算法仍是真实空状态，无「留白」。

### 3.2 Core：共享逻辑与页面上下文

统一维护路由生成（使用 Hexo `url_for` 等）、文章及分类/标签/分页数据、项目校验与链接策略、页面元数据、正文渲染、主题偏好及启动生命周期。相同交互语义（例如筛选、分类切换、目录/锚点、阅读进度、复制功能如已有）可共享逻辑，通过明确的 DOM hooks、适配器或组件初始化函数接入，而非依赖 `glass-*` 样式类。

共享不等于共享视觉结构：导航和 footer 可从同一数据生成不同 HTML；技能节点位置、卡片布局、动效由各主题决定。保留既有归档排序、0/1/13 测试隔离、子路径构建与异常数据验证。对新增数据正常转义；仅对可信的 Hexo 渲染正文使用原始 HTML 输出，外链遵循 Task 05 HTTP(S) 校验与 `rel` 规则。

### 3.3 Presentation：独立模板、CSS、JS、资源

推荐结构（可等价调整，最终以 README/架构记录为准）：

```text
hexo-core/
  source/_posts/                         # 不变
  source/_data/{projects,skills,...}.yml
  themes/nobody-lab/
    layout/
      layout.ejs                         # 共享 document head / bootstrap / 选择容器
      index.ejs, about.ejs, archive.ejs, projects.ejs, post.ejs
      shared/                            # 元数据、可信正文、共同 helper partial
      glass/                             # shell、各页面、组件
      rupture/                           # shell、各页面、组件
    scripts/                             # Hexo 数据适配与构建辅助
    source/
      core/                              # bootstrap、theme manager、必要公共基础样式/逻辑
      glass/{theme.css,theme.js,assets/}
      rupture/{theme.css,theme.js,assets/}
```

每个页面类型均需支持两套独立结构：首页、关于、文章归档（含分类、标签、分页）、文章正文、项目，以及现行其他生成页面的合理降级。只有一套 `<html>/<head>/<body>`，不在模板内嵌第二套完整 document。主题专属选择器、背景、事件和动画不泄漏；公共 CSS 限制为基础重置、无障碍及确有必要的通用语义，不把 glass 卡片强加给 rupture。

## 4. HTML Template 启动方案（必须实现）

Hexo 构建阶段生成两套表现结构。浏览器不是重新执行 EJS，而是从静态 HTML 中选择。建议默认 rupture HTML 直接存在于活动根容器，备用 glass 结构置于 inert 的 `<template>` 中；可用等价实现，但必须保持无 JS 可读、单一活动 DOM 与统一 URL。

```html
<!-- 结构示意，非要求逐字使用 -->
<div id="theme-root" data-active-theme="rupture">
  <!-- 完整默认 shell 与页面，含真实正文 -->
</div>
<template id="glass-template">
  <!-- glass shell / 页面结构 / 内容插槽 -->
</template>
```

### 4.1 选择与加载

1. 尽早读取合法偏好（`glass` / `rupture`），在访问当前路由时确定主题，不生成 `/glass/...` 和 `/rupture/...` 两套路由，不改变 URL、查询参数或 hash。
2. 优先确保首屏正确：在首个可见绘制前确定主题样式和待挂载结构，避免旧问题「刷新瞬间正确背景随后被替换」及错误主题闪烁。若延迟呈现，需有明确的失败回退，不允许无期限隐藏 `body`、空白屏或卡死。禁止用慢速遮罩掩盖错误主题。
3. 选中备用结构时克隆 `template.content`，按需求移动/复用正文 DOM，替换默认根内容，只保留一个活动主导航、主内容、页脚与背景。文章正文等大块内容优先只生成一次，移动到选中视图的插槽，保留所有原有锚点、链接和语义；如有不可避免重复，量化 HTML 体积并说明，不得形成可见/可聚焦重复内容。
4. 只加载选中主题必要的 CSS、JS、背景及艺术资源；不要把备用资源作为活动 `<link>`、预加载或脚本放进 head。注意默认 HTML 中的 `<img src>` 可能被预加载扫描器提前发现：按实际选择策略设计非活动主题美术资源的延迟绑定、CSS 引用或等价机制，并以真实网络记录验证，不以 `display:none` 作为阻止请求的依据。保留无 JS 默认主题的正文/必要图片；非必要装饰可降级。
5. 默认页面可无 JS 使用。偏好读取异常、未知值、模板缺失、加载失败时恢复可读默认主题和基本导航；已知失败不应留下半挂载状态或重复事件。网络失败测试至少覆盖备用主题 CSS/JS 与模板缺失；不得用空白页面作为 fallback。原生链接仍工作。
6. 主题专属脚本在根容器就绪后初始化，保证同次加载不重复初始化；后台动画、监听、定时器有明确生命周期。若本阶段使用整页刷新选择，无需提前开发复杂热卸载动画；仍应避免重复监听、BFCache 返回与隐藏页资源消耗。

### 4.2 偏好迁移与临时测试入口

原快照使用 `nobody-lab-version`（`v2`/`v3`）及 `nobody-lab-theme`（`light`/`dark`）。建议新键 `nobody-lab-ui` 保存 `glass`/`rupture`，仅当新值无效/缺失时迁移已知旧主题选择：`v2` → `glass`，`v3`/旧 `acid` → `rupture`，未知 → 默认。迁移失败不得阻断显示。忽略旧明暗偏好，不清空其他站点存储。实际键名若改变，记录映射及测试方法。

正式主题切换设计延期；本阶段不制作面向用户的最终按钮或转场。保留主题选择服务/API 与可复现的开发/验收入口（例如 DevTools 设置偏好后刷新：`localStorage.setItem('nobody-lab-ui','glass'); location.reload()`；rupture 同理）。既有切换器可移除，若确需保留仅作为明确标记的临时朴素入口，必须记录且不将其视为正式 UI；默认建议不暴露临时控件。不得展示无法操作的假按钮。跨页、刷新、返回/前进、跨标签页的选择一致性按实际策略记录并测试；不强制开发无刷新切换。

## 5. 全站移除亮暗模式与重命名

- 当前公开主题仅 `glass`、`rupture`（小写）。旧名称 acid、v2/v3 仅允许出现在历史记录、迁移兼容代码或受保护备份中，不作为现行主题标识。`Acid Green` 作为色彩术语不等同旧主题名。
- 删除明暗切换按钮、太阳/月亮状态、旧 `T` 快捷键、明暗 localStorage 读写及 `prefers-color-scheme` 动态切换逻辑；清理不再使用的亮色变量、样式及测试。保留 `prefers-reduced-motion`，它不是明暗模式。
- rupture 固定暗色，glass 过渡阶段固定现有暗色外观；可用 `color-scheme: dark` 适配原生控件。无需为系统浅色偏好切换外观。
- 06A 暂可将原 acid 暗色样式迁移为 rupture 过渡视图（标注尚未正式改版），或实现简洁完整的过渡暗色模板。不要在本卡提前追求最终美术效果；不得破坏默认主题可用性。06B 必须替换过渡设计，不把旧 acid CSS 覆盖堆叠当成正式重设计。

## 6. glass 迁移及功能回归

尽量保留 glass 当前暗色布局、玻璃材质、背景（含原旋涡机制）和已有可用交互，将其完整移入独立表现层。允许为解耦、移除亮暗切换、适配共享数据及修复明确问题而改变必要结构，不在此设计最终 glass。

现有功能按基线实测迁移：归档树、分类筛选、分页/标签路由、文章正文/目录锚点及现有交互、阅读进度、项目三分类/恢复行为、真实链接与无 JS 可读性、技能不规则七边形（同源坐标，原 2 CSS px 容差及窄屏降级继续作为 glass 基准）、背景初次加载和刷新、触控/键盘/焦点。新主题可改变交互外观，但不得删除有效功能；存在明确冗余/不适用之处先记录，06B/06C 按语义验收。

## 7. 测试、文档与阶段交接

更新现有测试而非新建一套不被执行的孤立测试；将旧四种外观矩阵改为两套固定主题矩阵。旧 DOM 断言迁移到稳定的语义/hooks；旧 acid 专属视觉、light 切换用例可替换为新目标，记录一一对应关系，不能默默删掉有效回归覆盖。继续使用隔离 fixture、真实构建、浏览器本地 HTTP 运行，保留 0/1/13 和非根路径测试。

更新根 README 与 `tasks/README.md`：Stage 2 已完成，Stage 2.5 插入 06A/B/C；原定 Task 06 生产准备与 07 发布仍未实施（保留旧计划语义，待维护者后续统一编号，不抢占/覆盖历史卡）；glass 重设计后再做正式切换和 404（此前确定文案保留：`这里什么都没有喵。` / `The page you are looking for has been eaten by meow.`）；正式域名 `https://lab.for-nobody.com`、发布仓库 `for-nobody/for-nobody.github.io` 不变。明确候选美术资源不属于 Hexo source，原有许可证范围不变。

## 8. 阻断性验收

以下全部为阻断项，初始 `NOT RUN`。实际执行填证据路径/命令/结果；不得预填 PASS。

| ID | 验收标准 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 06A-01 | 已建立真实基线与改动清单，未破坏用户工作、原稿、六篇文章和设计备份 | PASS | `baseline/` 原测试日志与截图，`final/routes.json`，原图 27 个 SHA-256，保护范围 Git diff 为空 |
| 06A-02 | 单 Hexo 核心、共享数据和两个独立 shell/page 模板，真实数据无双份维护 | PASS | 双模板静态断言，`theme_view` 共享数据，单一正文 |
| 06A-03 | 每个现行页面类型预构建两套视图，浏览器 template 选择，URL/锚点/路由不变，仅一套活动 DOM | PASS | 浏览器 landmark、重复 ID、锚点和查询串检查，真实 15 路由生成比对 |
| 06A-04 | 偏好迁移、未知值/存储拒绝/资源失败回退、无 JS 默认视图、跨页刷新及历史返回可验证 | PASS | 实测 CSS/JS 阻断、模板缺失、存储读写拒绝、默认回退、历史与跨标签页 |
| 06A-05 | 两主题首屏无错误主题闪烁/持续空白，非活动主题资源与脚本不启动，有网络及截图/录屏证据 | PASS | `final/{glass,rupture}-startup.json` 和 `*-hash-cold.png`，首批可见帧主题正确，网络只有当前主题 |
| 06A-06 | 全站无明暗开关、旧 T 热键及系统明暗切换；名称符合 glass/rupture，兼容残留仅限明示范围 | PASS | 静态扫描与浏览器系统配色切换、T 键用例 |
| 06A-07 | glass 暗色迁移前后功能及基本视觉一致；两个过渡主题均可完成主要浏览任务 | PASS | 390 px 项目视觉对照，glass 旋涡像素和技能图回归，双主题五页矩阵 |
| 06A-08 | 真实内容、归档/分类/标签/分页、项目校验、技能、键盘触控与无 JS 降级无语义退化 | PASS | 六篇发布正文比对，项目真实链接和焦点、归档交互、技能、无 JS 断言 |
| 06A-09 | clean/build/静态测试/浏览器测试全部通过；0/1/13、子路径覆盖保留；无站内意外 404/未捕获异常 | PASS | 最终四条命令退出 0，静态 8/8，Chrome 706 个 HTTP 响应，站内 404、未捕获异常和 console.error 均为 0 |
| 06A-10 | README 与阶段说明、实现接口/目录、临时选择方法及延期范围清晰；无意外发布与许可修改 | PASS | README、任务总览、阶段交接与 `git diff --check` |

## 9. 执行记录（由 Codex 回填）

### 基线
- 2026-12-06（Australia/Brisbane）。Windows 10.0.26300，Intel Core Ultra 9 185H（22 逻辑核）和 31 GiB 内存，Node v26.13.1、npm 11.20.0、Hexo 8.1.2、Chrome Headless 158.0.8127.107。HEAD 为 `e901811`，开工时只有三份本阶段任务卡和 `art_resources/` 未跟踪。
- 基线 clean/build 成功，生成 15 个 HTML、6 个资源；静态 8/8。原浏览器回归覆盖 glass/acid 四种外观，1,244 个 HTTP 响应，站内 404 为 0。命令日志、截图存放于 `artifacts/06A/baseline/`。其中 `task04-about-glass-dark-*.png` 和 `task05-projects-glass-dark-*.png` 为 glass 暗色对照。受限运行环境不能启动 Chromium GPU 子进程，因此实测使用获准的本机 Headless Chrome 和回环 HTTP。

### 实施
- Hexo 路由模板交给 `layout/shared/views.ejs`。同一份页面上下文分别生成 `layout/rupture/` 和 `layout/glass/` 的 shell 与页面结构。默认是活动 rupture，glass 置于惰性的原生模板。六篇文章正文只渲染一次，挂载 glass 时将该节点移入其正文插槽。`scripts/view.js` 汇集导航、归档、项目与正文元数据；首页标语和技能数据分别由 `identity.yml` 和 `skills.yml` 提供，各主题维护自己的视觉坐标。
- `layout/shared/theme-loader.ejs` 读取 `nobody-lab-ui`，迁移旧 `v2 → glass`、`v3/acid → rupture`，原明暗键不参与读取。它仅请求选中主题的 CSS 和模块，通过 `nobodyLabTheme.set(theme)` 保存并在同址重载。备用资源或模板失败时使用默认视图。默认结构含真实内容和链接，禁用 JavaScript 时用 `noscript` 加载默认 CSS。跨标签页和 BFCache 返回按保存值重载；入口无对外按钮。
- `source/core/site.js` 用语义属性连接归档树、筛选、项目焦点/显隐和阅读进度。`source/glass/` 接收原暗色旋涡、动效和圆形揭示，技能仍用同源坐标；现有 Font Awesome 只在 glass 激活后请求。移除了明暗按钮、T 键、系统明暗响应、亮色 CSS 与旧页脚控件。rupture 为独立的过渡布局。此前的 Qt、项目数据、历史原型及原图均保持原样。无新增第三方依赖。
- 旧测试的主导航、归档、项目、阅读进度改用语义选择器，保留 0/1/13 夹具、子路径、异常数据、转义、真实键盘和触控、项目命中/焦点、SVG 几何和 glass 像素回归。原四种外观与切换器断言改为两主题、固定暗色、旧值迁移、失败回退、无 JS、跨页和资源隔离断言。

### 验收与交接
- 静态测试 8/8，clean/build 生成 15 个 HTML 和 7 个主题/共享资源。以 Git 基线重新生成后逐篇比对，15 个路由相同，六篇正文 HTML 与分类/标签链接一致。详见 `artifacts/06A/final/{clean.log,build.log,static.log,routes.json}`。
- 完整浏览器结果为 `artifacts/06A/final/browser-final.log`。通过 1440×900、768×1024、390×844 的五页双主题核心矩阵及 1024、320 px 的技能/项目专项。glass 的 SVG 最大偏移为 0.013 CSS px，旋涡四区域像素差异率在入场结束和刷新五秒后均为 100/94/94/100。技能和 InputFlow 卡片对照见 `artifacts/06A/final/glass-*-about.png` 与 `glass-*-inputflow.png`。
- 修复首屏遮罩继承的 visibility 在部分触控项目按钮上残留的问题，改由根容器 opacity、inert 和指针限制管理，重复复测按钮可命中。测试等待玻璃入场过渡结束后再比较颜色，并在同一个带锚点地址复测时用整页重载。rupture 正文锚点增加 20 px 滚动边距，避免标题首行贴住视口顶部。
- 冷缓存、回环节流 120 ms、400 KB/s 下载、150 KB/s 上传下，示例正文首次可见帧只呈现所选主题。帧、路径和资源列表见 `glass-startup.json` 与 `rupture-startup.json`，浏览器截图见 `*-hash-cold.png`。上述时间为 06A 首屏时序证据，性能门槛由 06C 独立测量。
- 06B 可直接修改 `layout/rupture/` 与 `source/rupture/`。交互约定为 `data-article-archive`、`data-archive-*`、`data-project-*`、`data-reading-progress` 与 `data-prose-slot`。装饰图应在选中主题的 CSS 中引用，保留未启用 JavaScript 时的默认正文。生产 URL、SEO、Sitemap、Robots、正式双主题切换、404 文案与彩蛋按后续计划推进。
- 10 项阻断标准均通过，归档至 `tasks/completed_tasks/06A_DUAL_THEME_ARCHITECTURE_REFACTORING.md`。证据位于本仓库 `artifacts/06A/`，该目录在 Hexo 发布范围之外。

### 06C 联合复验补记

后续联合验收提高了 glass 页脚与项目次要文字的对比度，移除了会导致暖缓存缺失 FCP/LCP 的整页透明度动画，并将既有图标样式改为非阻塞加载。旋涡、技能图、归档、圆形揭示和偏好回归继续通过。最终证据见 [06C 联合验收](./06C_RUPTURE_INTEGRATED_ACCEPTANCE.md)。
- 最终状态及归档位置：待填

### 06D 证据位置补记

精选 JSON 保持原路径。原 `artifacts/06A/baseline/` 和 `final/` 中的本地日志与截图移至 `artifacts/runs/06A/legacy/{baseline,final}/`，其中保留原文件名。原图哈希记录中的路径是 06A 当时位置。可用文件与新路径见 [06D 迁移清单](../../artifacts/06D/migration-map.json)。

全部阻断项 `PASS` 后方可标记 `COMPLETED` 并将本文件移动至 `tasks/completed_tasks/`，然后进入 06B；任何阻断 `FAIL` / `NOT RUN` 保持 `IN_PROGRESS` 或 `BLOCKED`，如实记录原因。不得通过虚构证据、减少断言、仅静态构建替代浏览器验收来结项。
