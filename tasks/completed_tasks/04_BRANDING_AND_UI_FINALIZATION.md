# 04 · 品牌独立化与现有 UI 收尾

状态：`COMPLETED`  
阶段：Stage 2 — 内容建设收尾  
前置：`tasks/completed_tasks/01_HEXO_MIGRATION_REPAIR_AND_VALIDATION.md`、`02_BACKGROUND_FIX_TEST_ISOLATION_AND_QT_IMPORT.md`、`03_UPDATE_ABOUT_SKILLS.md`  
后续：`05_PROJECT_SHOWCASE_AND_CONTENT.md`

## 1. 任务目标与执行约束

先阅读 `tasks/README.md`、根目录 `README.md` 和现有实现，检查 `git status`，将本任务标记为 `IN_PROGRESS`。以下路径均相对于仓库根目录。任务基于当前 `nobody-blog-source-main.zip` 快照制定；执行时以实际工作树为准。

本任务与 Task 05 可在同一轮 Codex 会话内顺序实施，但须分别回写验收证据。先完成本任务的 UI 和分类结构修改，再实现 Task 05 的项目内容。不得覆盖维护者未提交的修改。

本次仅完成现有界面的品牌、技能星图、项目分类收尾。维护者计划在 Task 04/05 后重新审视整体视觉设计，因此本次不得另起新主题、重写布局架构、迁移框架或进行全站视觉改版。保留现有背景、主题切换、亮暗模式、文章路由和主要交互；不实现彩蛋系统。

### 已确定的后续生产约束（本任务不实施）

- 网站名继续使用 `nobody-lab`，正式 URL 为 `https://lab.for-nobody.com`（替代此前讨论的 `blog.for-nobody.com`）。
- GitHub Pages 发布仓库为 `for-nobody/for-nobody.github.io`，当前部署配置的分支为 `main`；最终发布流程在生产阶段核验。
- SEO 基础元数据、Sitemap、Robots.txt、自定义 404、生产 URL 实际配置均属于后续 Task 06；实际部署、DNS/HTTPS 属于 Task 07。不得在本任务触发部署。
- 404 页面后续先继承现有站点 UI（导航、页脚、glass/acid、亮暗模式及背景），显示下列原文，并提供返回首页入口：
  - `这里什么都没有喵。`
  - `The page you are looking for has been eaten by meow.`
- 后续独立 UI 重设计应另立任务；若在生产阶段之前实施，需重新验证本任务的行为约束。

## 2. 品牌独立化：glass 与 acid

### 2.1 修改要求

现行的 `Apple v2`、`Acid v3` 对外名称分别改为 **`glass`**、**`acid`**（全小写，不带版本号）。去除一切现行网站中对 Apple 公司的名称、品牌暗示及以 Apple 为命名依据的技术标识，不新增仿冒标志、品牌宣传或相似的对外命名。保留原主题设计的基本风格和效果。

重点检查：

| 文件/位置 | 实施要求 |
| --- | --- |
| `hexo-core/themes/nobody-lab/layout/layout.ejs` | 页脚主题标签、切换器无障碍名称、注释、`data-apple-style` / `data-apple-script` 等启动属性统一为中性的 glass 命名；acid 对外名称也改为小写。 |
| `hexo-core/themes/nobody-lab/source/site.js` | 将 `apple` 等品牌相关变量与数据属性访问改为 `glass` 或等价的中性名称，与模板保持一致；检查首次加载、切换、刷新、跨页、跨标签页与存储受限场景。 |
| `style-v2.css`、`style-v3.css`（同一主题的 `source/` 下） | 两套 CSS 的 `--font-sans` 当前含 `-apple-system`、`BlinkMacSystemFont`、`SF Pro Text`，按维护者要求统一清理 Apple 相关字体标识，改用通用系统字体栈，例如 `system-ui, "Segoe UI", Roboto, Arial, sans-serif`。不得借此更改排版风格。 |
| `script-v2.js`、`script-v3.js`、`site.css`、其余现行资源 | 检查文字、注释、标识符、资源名、无障碍属性和图标/品牌引用；清理确属 Apple 品牌关联的残余。 |
| `hexo-core/tests/` | 更新原有测试中的品牌称呼（如 `appleLight`），新增对外名称与品牌残余检查。 |
| `README.md`、`tasks/README.md` | 当前主题描述及开发指引使用 glass/acid；历史任务链接保留。 |

兼容性策略：建议保留既有中性内部技术标识 `v2` / `v3`、`data-ui-version`、`style-v2.css` / `style-v3.css`、`script-v2.js` / `script-v3.js` 和现有 `nobody-lab-version` 存储键及值（`v2` = glass，`v3` = acid）。这些不是对外名称，也不含 Apple 品牌。不得将现有用户偏好重置为默认值；若选择内部一并改名，必须提供旧值迁移、同步更新测试与文档，并证明兼容性。本次优先采用保留内部 ID 的小改动方案。

首次访问默认 acid，亮暗模式仍由独立的 `nobody-lab-theme` 控制，初次跟随系统；原有 T 键及主题按钮行为不变。无障碍名称应与当前模式及切换行为一致，不得保留 `Apple v2` / `Acid v3`。

### 2.2 清理边界

扫描当前可执行源码、现行文档与生成后的 `public/`（大小写不敏感地搜索 `apple`、`sf pro`、`cupertino`、`macos` 等，人工判断语境，并检查相关图标/资源）。不得盲目替换正常技术文章中与主题品牌无关的事实性产品名、第三方版权、依赖元数据等。

`_design_backup/` 和 `tasks/completed_tasks/` 是历史资料，原则上原样保留，不伪造历史验收；必须确保不会进入生成的网站。本任务的历史说明、旧任务引用及扫描规则中的品牌字样不属于对外品牌残留。记录所有合理排除项。不要修改第三方依赖或删减合法版权声明来追求全仓库字符串为零。

## 3. 「关于我」技能星图重构

### 3.1 问题与目标

现有 `layout/about.ejs` 的 `.skills-constellation` 使用七个 `.skill-node` 的独立 CSS 百分比坐标，SVG `.constellation-lines` 又使用另一套手写坐标；截图中可见虚线与节点错位，部分节点落在多边形内部或另接支线。React 等五个节点仍带 `.node-glow-bar` 与 `--fill` 数值。

保留区块标题「技能」及两侧 ◆、现有七项技能与对应图标（`QT` 字标 `Qt`、React、Node.js、Python、数据库、Docker、NGINX 字标 `N`），不得自行新增技能、重新评估熟练度或更改个人简介。

### 3.2 几何与实现要求

1. 桌面和足够宽的屏幕上，将七个技能放置在一个闭合、非自交、不规则七边形的七个顶点；每个顶点恰有一个节点，线段端点与图标圆心对齐。不得使用规则等角布局、中心节点、额外分支、交叉线或利用随意偏移掩盖错位。
2. 建立统一的节点数据源（例如 EJS 内有序节点数组，包含 ID、标签、图标和归一化 x/y 坐标）。HTML 节点与 SVG 闭合路径由同一数据计算生成；使用同一布局容器、坐标空间及缩放规则。建议 SVG `viewBox="0 0 100 100"` 搭配一致的比例映射；具体坐标由实现者调试，不将其视为技能评分。处理图标圆心与下方标签导致的盒模型偏移，不能只对齐整个节点盒子的中心。
3. 参考顺时针布局：QT（左上）→ React（上方）→ Node.js（右上）→ Docker（右侧）→ 数据库（右下）→ NGINX（左下）→ Python（左侧）→ QT。可微调坐标以适应现有页面，维持原有图标和柔和虚线视觉，不要求精确复刻概念图。
4. 删除所有 `.node-glow-bar` HTML、仅用于熟练度的 `--fill`、进度条样式及相关动画/脚本（若存在）。不得以百分比、等级、星级、条形长度或节点大小暗示能力高低；节点保持等权重视觉表达。
5. 保留原有悬停效果；静止时严格对齐，悬停时不得遮挡邻近节点或造成永久错位。检查两套主题脚本中技能节点动画与 CSS transform 的冲突，避免破坏圆心定位。
6. 适配 1440、1024、768、390、320 CSS px 等宽度。足够空间时保留完整多边形；若极窄屏无法同时保证七个顶点、标签及触达空间，可沿用现有可读的换行布局，并隐藏虚线，禁止显示错位连线。记录具体断点和选择理由。不得造成横向滚动、节点裁切或文字重叠。
7. SVG 装饰设为 `aria-hidden="true"`；可读标签不依赖图标 CDN 或 JavaScript；保留 reduced-motion 支持。

重点文件：`layout/about.ejs`、`source/style-v2.css`、`source/style-v3.css`、`source/site.css`、`source/script-v2.js`、`source/script-v3.js`（均位于 `hexo-core/themes/nobody-lab/`）。优先把共享几何布局提炼到公共样式中，避免维护两套不一致坐标。

## 4. 项目页面：删除「留白」

当前 `layout/projects.ejs` 的分类数组包含 `cpp`、`algorithm`、`solution`、`liubai`，存在 `panel-liubai`、`liubai-space` 等元素及相关两套 CSS。将项目页面收敛为三个现有分类：`C++`、`算法`、`解决方案`，顺序不变。

- 删除留白按钮、第四个索引、对应面板、装饰元素及仅服务于该面板的样式/脚本/动画/无障碍关联；修改副标题，建议 `从 C++ 底层到算法设计，从技术探索到解决方案`（可作等义微调）。
- 检查两套主题脚本的 `ProjectTagGravitySystem`、侧边栏尺寸、索引位置、按钮动画及 `site.js` 的 `initializeProjects()`；不得留下固定四项假设、第四项空位、失效 `aria-controls` 或幽灵动画。保留其他面板的切换、圆形揭示、再次点击回到默认面板、触控及键盘交互。
- C++ 和算法暂时保留现有真实空状态，不编造项目。解决方案面板的实际 InputFlow 卡片由 Task 05 添加，本任务不重复实现。
- 不用留白面板替代成新的彩蛋入口；彩蛋系统另行设计。

## 5. 实施顺序和验收

先记录环境（OS、Node/npm、浏览器版本）、`git status` 与基线测试结果。按根 README 的 Node.js 要求安装锁定依赖（仅缺少依赖或需要干净复现时运行 `npm ci`）；在 `hexo-core/` 执行：

```sh
npm run clean
npm run build
npm test
npm run test:browser
```

本地人工验收可另开终端运行 `npm run server`，访问 `http://localhost:4000/`。Windows PowerShell 可按环境使用 `npm.cmd`；浏览器路径可通过 `CHROME_BIN` 指定。测试必须继续利用 `tests/site-fixture.cjs` 的隔离站点，不得改写真正的文章文件或将测试文章混入生产产物。保留现有 0/1/13 篇文章测试、非根路径测试及背景像素回归；不要为获得 PASS 而降低已有断言。

新增适当的静态与浏览器断言，接入已有 `npm test` / `npm run test:browser`。对技能顶点使用实际渲染几何验证（例如 `getBoundingClientRect` 取得 `.node-core` 圆心，SVG `getScreenCTM()` 将顶点映射到同一屏幕坐标），检查七个顶点一一对应且无交叉；在动画稳定后允许合理亚像素容差（建议不超过 2 CSS px），记录测量值。对极窄屏按已选布局验证。不得只验证源码中数字相等来代替实际对齐。

以下为阻断性验收，逐项记录：

| ID | 验收标准 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 04-A01 | 现行网站页脚及无障碍主题命名为 glass / acid；无 Apple 主题品牌残留；扫描范围和排除项明确 | PASS | 生成页与 Chrome 验证小写标签、当前界面和切换按钮名称。源码、资源和产物扫描见执行记录。 |
| 04-A02 | 默认 acid、旧 v2/v3 用户偏好保留；两套 UI 独立亮暗模式、刷新/跨页/跨标签页、T 键、存储受限及无 JS 既有行为不退化 | PASS | Chrome 通过默认与系统明暗偏好、旧存储值、两标签页同步、刷新、导航与历史、T 键、拒绝存储及禁用 JS 的归档与关于页用例。 |
| 04-A03 | 恰有七个技能，标题、标签与图标正确；无熟练度条、等级或数值残余 | PASS | 静态断言核对「◆ 技能 ◆」、七个标签和图标。两版资源与生成页面通过熟练度残余扫描。 |
| 04-A04 | 七边形闭合、不规则、无自交；七个顶点与七个图标圆心对应，四种外观及桌面/平板布局实测通过 | PASS | Chrome 在 12 个桌面和平板组合测量，静止最大偏差为 0.013 CSS px。闭合、无自交、连线避开标签及逐节点悬停检查通过。 |
| 04-A05 | 窄屏 390/320 px 的节点、文字与虚线符合所选布局，无裁切、重叠或横向溢出；悬停/触控/reduced-motion 不退化 | PASS | 8 个窄屏外观组合验证换行、虚线隐藏和触控。检查 28 次桌面悬停及移出恢复、窄屏减少动效和禁用 JS 的技能标签。 |
| 04-A06 | 项目页恰有三个分类；留白文案、面板、相关逻辑已删除；三项切换和默认面板恢复正常 | PASS | 生成页核对分类、顺序和 ARIA 关联。Chrome 在两版 UI 的桌面、平板和手机尺寸验证 18 次选择及重置，含键盘、触控与桌面圆形揭示。 |
| 04-A07 | 首页、关于我、文章归档/详情、项目页面在 glass/acid × light/dark 下无新增阻断错误，背景不消失，真实六篇 Qt 文章仍在 | PASS | 四种外观的 20 个页面组合通过背景像素检查，原背景回归继续通过。六篇真实 Qt 详情、归档、分类和标签产物核对通过。 |
| 04-A08 | `npm run clean`、`npm run build`、`npm test`、`npm run test:browser` 全部通过，现行 README 与任务说明更新 | PASS | 四条命令退出 0，静态测试 5/5，浏览器记录 1165 个 HTTP 响应、0 站内 404、0 未捕获异常、0 `console.error`。两份现行说明已更新。 |

建议保存关于我与项目页面四种外观的桌面截图及 390/320 px 窄屏截图；记录 viewport、主题、截图路径及几何测试结果。截图应写入临时目录或项目既有忽略的证据目录，勿发布到博客。实际验证不能被截图或代码阅读替代。

## 6. 执行记录（由 Codex 回填）

### 基线

2026-12-05（Australia/Brisbane），Windows PowerShell（Windows 10.0.26300），Node v26.13.1、npm 11.20.0、Hexo 8.1.2、Chrome headless 158.0.8127.107。`main` 基线为 `514be09`，`git status --short --branch` 仅列出未跟踪的 Task 04 和 Task 05 文档。沿用锁文件对应的本地依赖。

在 `hexo-core/` 运行基线 `npm.cmd run clean`、`npm.cmd run build`、`npm.cmd test` 和 `npm.cmd run test:browser`，均退出 0。构建生成 15 个 HTML 页面和 6 个主题资源，静态测试 4/4 通过，Chrome 回归记录 612 个 HTTP 响应和 0 个站内 404。Chrome 以获准的执行方式访问临时站点的回环地址，使用独立临时配置。

### 实施

- `layout/layout.ejs`、`source/site.js` 和两套版本样式把对外名称统一为 glass 和 acid，页脚标注当前界面，按钮读出将切换到的界面。滑块与当前界面标签对齐。保留 `nobody-lab-version` 的存储键和 `v2` / `v3` 值，以及独立的明暗偏好。清理品牌化的启动属性、变量、注释与无衬线、等宽字体标识。
- `layout/about.ejs` 中的有序技能数组同时提供节点位置和 SVG `polygon` 顶点。`source/site.css` 以相同容器和百分比坐标定位，纵向只偏移图标尺寸的一半，两版脚本仍对图标本身做悬停变换。七个图标均为 64×64 CSS px。600 px 及以下用换行保证图标与标签空间，并隐藏连线。两套版本样式删除熟练度条及其变量、重复定位和旧断点规则。
- `layout/projects.ejs` 保留 C++、算法、解决方案三个可切换面板和各自空状态。两套版本样式清理留白面板、动效和第四项延迟规则。现有标签引力脚本根据实际按钮集合计算顺序，圆形揭示与默认面板由共用脚本驱动。
- 更新根 `README.md` 和 `tasks/README.md`。测试继续使用 0/1/13 篇隔离夹具，新增品牌、跨标签页同步、三项面板切换和星图渲染几何断言。

### 品牌与产物核对

从仓库根目录执行以下扫描，检查现行模板、脚本、样式、文章、测试、说明和生成产物。图标引用随模板检查，保留了技能字标及原有的 GitHub 和 Font Awesome 图标。

```powershell
rg -niu 'apple|苹果|blinkmacsystemfont|sf\s+(pro|mono)|cupertino|macos|acid v3|node-glow-bar|glow-bar-bg|liubai|留白|orbfloat|fa-feather' README.md tasks/README.md hexo-core/_config.yml hexo-core/themes/nobody-lab hexo-core/source hexo-core/tests hexo-core/public
```

清理后命中的是 Qt 第 2 篇的布局术语「留白」、Qt 第 5 篇的系统名称 `macOS` 及其生成正文，测试驱动的 `Contents/MacOS` 路径，以及品牌和旧控件的断言规则。历史原型、归档任务、原稿、依赖及许可文件保存原样。构建产物只有正式站点的 15 个 HTML 页面和 6 个主题资源，无任务、原型或夹具输出。

按构建后的 HTML 核对六篇 Qt 的详情标题与代码块，以及归档、教程分类和 Qt 标签中的链接及顺序 `6 → 5 → 3 → 4 → 1 → 2`。关于页文章计数为 6。原稿、发布源、部署配置和锁文件的 Git 差异检查均为空。

### 测试与测量

| 命令 | 最终结果 |
| --- | --- |
| `npm.cmd run clean`、`npm.cmd run build` | 均退出 0，生成 21 个文件。 |
| `npm.cmd test` | 退出 0，5/5 通过，保留 0/1/13 篇隔离场景及非根路径断言。 |
| `npm.cmd run test:browser` | 退出 0，Chrome 158.0.8127.107。四种外观的首页在入场后与刷新 5 秒后，四个边缘采样区的背景像素变化率均为 `100/94/94/100`。保留原两版的 30 个布局组合、树状归档、筛选、分页、详情和阅读进度回归。 |
| `git diff --check` | 退出 0。 |

在 Chrome 用 `getBoundingClientRect()` 取得各图标中心，经 `getScreenCTM()` 把 SVG 顶点转换为 CSS 屏幕坐标。表列各组七个中心的最大偏差，单位为 CSS px。浏览器断言容差为 2 CSS px。

| 外观 | 1440×900 | 1024×768 | 768×1024 |
| --- | ---: | ---: | ---: |
| glass 暗 | 0.012 | 0.009 | 0.013 |
| glass 亮 | 0.012 | 0.009 | 0.013 |
| acid 暗 | 0.012 | 0.009 | 0.013 |
| acid 亮 | 0.012 | 0.009 | 0.013 |

390×844 和 320×800 切换为换行，图标和标签均在容器内，连线隐藏。截图覆盖四种外观下 1440×900、390×844、320×800 的关于页和项目页，共 24 张，保存在 `$env:TEMP/nobody-task04-87864fa7f17c4c149cdb75cb360d0f8f/`。文件名为 `task04-about-<界面>-<明暗>-<宽度>.png` 和 `task04-projects-<界面>-<明暗>-<宽度>.png`。

新增跨标签页用例首次执行时在第二标签页按钮启用前尝试切换，随后等待超时。诊断确认两个实际标签页接收 `StorageEvent` 并同步偏好，改为等待文档加载完且按钮可用后复验通过。截图复核发现 QT 与 Python 的原连线穿过 QT 标签，微调顶点后新增连线与标签矩形的碰撞断言。最终截图在入场和项目面板过渡稳定后保存。

八项阻断性验收全部通过，Task 04 可归档。项目页的解决方案面板可供 Task 05 接入 InputFlow。生产配置和上线验收按 Task 06/07 推进。

全部阻断项真实 `PASS` 后标记 `COMPLETED`，移动本文件至 `tasks/completed_tasks/`；任何 `FAIL` / `NOT RUN` 保留在 `tasks/` 并标记 `IN_PROGRESS` 或 `BLOCKED`，不得虚报或提前归档。Task 05 可以在无依赖阻塞时继续实施，但不得掩盖 Task 04 的失败；联合结项必须两份任务均满足完成条件。
