# 05 · 项目展示与内容收尾

状态：`COMPLETED`  
阶段：Stage 2 — 内容建设收尾  
前置：[Task 04 验收记录](./04_BRANDING_AND_UI_FINALIZATION.md)  
后续：独立 UI 重设计任务（待维护者制定）、Task 06 生产环境与 SEO、Task 07 首次正式发布

## 1. 目标与边界

先读取 `tasks/README.md`、Task 04、根目录 `README.md`，检查 `git status` 并标记 `IN_PROGRESS`。本任务基于 `nobody-blog-source-main.zip` 快照，执行以真实工作树为准。

Task 04 与本任务可在同一轮执行：先完成 Task 04 的品牌、技能布局及三分类结构，再添加本任务的真实项目内容。分别回填两份任务卡的验收结果，不要合并删除任务文档。保持现有 Hexo + EJS + 原生 CSS/JS 架构，避免为了项目卡片进行全站 UI 改版；维护者将在本轮之后单独重新设计 UI。

本次只负责项目展示、真实内容核查、README 与 Stage 2 交接。不得部署网站、修改远程仓库、配置 DNS、建立 Solutions 独立网站、实现彩蛋系统或擅自增加项目和博文。

## 2. 项目数据结构

现有 `hexo-core/themes/nobody-lab/layout/projects.ejs` 的 `panel-solution` 是空状态。将项目实际内容从模板中的硬编码占位文案分离为站点数据，建议采用 Hexo 原生 `hexo-core/source/_data/projects.yml`，通过 EJS 的 `site.data.projects` 读取。若当前版本的实际数据读取方式不同，使用与 Hexo 现行架构兼容的等价方案，记录原因，不引入额外前端框架或数据库。

推荐数据结构（可按实际 EJS 使用方式小幅调整字段名）：

```yaml
- id: input-flow
  name: InputFlow
  category: solution
  description: 一款面向 Windows 的开源输入重映射工具，支持键盘、鼠标及实验性触控板输入扩展，为用户提供个性化的输入交互方式。
  platform: Windows
  license: MIT
  version: '1.0.0'
  technologies:
    - Rust
    - Win32 API
    - WinUI 3
  website: https://solutions.for-nobody.com/input-flow
  repository: https://github.com/for-nobody/input-flow
  website_status: planned
```

约定：

- `id` 唯一且稳定；分类与现有三项 `cpp`、`algorithm`、`solution` 对应，不建立第四个分类。
- 仅添加 InputFlow 一项。C++ 和算法继续显示「暂无项目」真实空状态；建议将其具体“即将上线”的承诺改为中性描述，不编造发布时间。
- 模板按分类渲染项目、按数据是否为空选择空状态；未来新增项目主要修改数据文件即可。不把 InputFlow 的业务描述、链接、版本、许可证同时硬编码到多个模板或脚本。
- 对数据字段进行正常的 HTML 转义；若实现通用链接渲染，限制外部链接为合法 HTTP(S)，不得将任意数据插入未转义 HTML。确保空列表或缺失可选字段不会使全站构建失败；必要字段无效应产生明确诊断，不静默生成危险或错误链接。
- 数据文件属于 Hexo 的 `_data`，不是博客文章；禁止将原始任务记录或内部数据文件直接发布为网页。

## 3. InputFlow 项目卡片

### 3.1 已确认内容

| 字段 | 要求 |
| --- | --- |
| 项目名称 | `InputFlow`（准确大小写） |
| 所属分类 | 项目 → 解决方案 |
| 平台 | Windows |
| 许可证 | **MIT**；最终决定，不得沿用早期 GPL-3.0 或其他许可证 |
| 当前版本 | `v1.0.0`（维护者确认的本轮版本基线；不是动态最新版本查询） |
| 简介 | 使用第 2 节简洁描述；必须明确触控板支持为实验性，不宣传尚未稳定的能力 |
| 技术栈 | Rust、Win32 API、WinUI 3 |
| 正式详情页 | `https://solutions.for-nobody.com/input-flow` |
| GitHub 仓库 | `https://github.com/for-nobody/input-flow` |

博客中的项目卡片不是软件官网，不复制完整使用手册、下载说明、技术路线或长篇宣传文案，不承诺未验证的兼容性与性能。不得宣称触控板实验功能已全面稳定。若能核验项目公开 README / LICENSE / Release，可记录核验结果；本任务的维护者明确提供的 MIT 与 v1.0.0 是内容基线，网络不可访问时应如实记录，不能假称核验成功。发现与维护者决定有冲突的证据时报告并保留待核验状态，不自行改回旧许可或其他版本。

### 3.2 正式链接与独立站尚未上线的处理

主要「了解更多」入口必须指向维护者指定的 `https://solutions.for-nobody.com/input-flow`，不得偷偷替换成 GitHub、博客内页或旧域名。独立 Solutions 站点将另行设计，当前按 `website_status: planned` 处理：

- 显示简洁的「详情页建设中」提示，避免访问者误以为官网已上线。
- 保留一个独立的 GitHub 仓库链接作为当前可用的了解入口；它是辅助链接，不能覆盖正式目标地址。
- 使用真实 `<a href>`，不使用无效占位 `#`、仅 JavaScript 跳转或伪链接；若新标签页打开，补充 `rel="noopener noreferrer"`。
- 禁止实现假官网、自动跳转或用未证实的 HTTP 200 表示官网已经可用。日后 Solutions 网站正式上线，只需更新状态字段与提示，不更改项目正式地址。
- 本地验收可确认目标 href、提示及 GitHub 备用链接正确，不将计划中的外部站点 HTTP 可用性作为当前开发阻断项；仍需将未上线风险显式列入 Task 06/07 的发布检查。正式发布前应由维护者确认官网已可用或接受保留建设中提示及备用链接的方案。

### 3.3 卡片 UI 与交互

在 `panel-solution` 中渲染一个与现有主题兼容的项目单元格/卡片，包含项目名、简短介绍、平台/技术、MIT、版本及链接。保留现有 glass/acid 样式体系和项目分类切换逻辑；复用公共 `glass-card` 等可用样式，新增最少必要的共享样式，必要时针对两种主题做局部适配。

不指定新的项目 logo；如需图标，使用现有通用键盘/工具图标作为非品牌装饰，不虚构 InputFlow 官方标志。不要引入外部图标依赖，不要把第三方品牌作为主题标志。

布局要求：四种主题外观下可读，桌面与窄屏无横向溢出，长链接文案合理换行；鼠标、触控、键盘操作均可用，焦点清晰。不得用外层可点击卡片嵌套内部交互链接造成冲突。切换分类时，非活动面板不能留下可误触或可聚焦的链接；可采用 `hidden`/`inert` 等与现有动画兼容的手段，并同步 `aria-hidden`，保留原有圆形揭示和默认面板恢复行为。项目内容由 Hexo 静态生成，不依赖网络请求获取；若现有无 JS 项目导航不可用，提供简洁的无 JS 项目访问降级方式，不改写整个交互架构。

## 4. 真实内容与公开发布范围检查

本阶段不要求创作更多文章。当前已导入的六篇 Qt 教程必须完整保留，继续使用原来的标题、日期、分类、标签、slug 及文章内容，除非发现必须修复的明确缺陷并记录原因。

检查范围：`hexo-core/source/_posts/`、`source/about/`、`source/projects/`、`source/_data/`、现行主题及 `hexo-core/public/` 构建产物。核对首页、关于我、文章归档及详情、项目页中的公开信息。个人简介继续为 `懒得写了喵，反正就是喵`，GitHub 个人链接继续为 `https://github.com/for-nobody`。不得擅自扩写个人介绍、添加学校、成绩、真实姓名、住址或其他个人资料。

- 检查六篇文章均能从归档与适当分类/标签入口进入，文章中的内部链接、图片/代码块等现有内容正常；保留现有 0/1/13 测试隔离能力。
- 检查真实网站是否残留 `My First Post`、测试 fixture、示例项目、假用户信息、技能熟练度、已移除的留白栏目等演示内容。合法空状态不是缺陷。
- 检查公开 HTML、JS、CSS、文章及资源是否误含凭据、私密资料、本机用户路径、测试日志或内部任务记录；普通代码教程的路径示例须区分真实个人信息，禁止自动批量删除教程内容。发现敏感信息时只记录类型与位置，不把完整敏感值复制到任务记录；未经维护者确认不擅自删改有实质意义的内容。确认的公开敏感信息未解决时不得结项。
- 确认 `_design_backup/`、`archives/`（根目录的原始文章档案）、`tasks/`、测试 fixture、`node_modules/`、源码数据文件不被误发布。注意 Hexo 正式 `/archives/` 路由必须正常保留，不能因排除原始档案而删除文章归档。
- 根目录 README 当前声明博客源码 MIT、文章及文字/图片内容 CC BY-NC-SA 4.0；检查 `LICENSE`、README 和公开内容声明一致，保留第三方版权与必要声明。InputFlow 的 MIT 是独立项目许可证，不能用于重新授权博客文章或第三方素材。不要擅自更改许可证文本、作者或许可范围；若发现来源不明/授权冲突，记录并交维护者确认。

## 5. README 与下一阶段交接

更新根 `README.md` 与 `tasks/README.md` 的现行说明，避免把阶段内尚未执行的事项写成已经上线：

- 网站正式计划地址为 **`https://lab.for-nobody.com`**，不再采用此前讨论的 `blog.for-nobody.com`。
- 发布目标仓库：`for-nobody/for-nobody.github.io`（现有 Git 部署配置为 `main`，后续确认实际 Pages 设置）；Solutions 站点使用 `https://solutions.for-nobody.com/input-flow`，当前独立建设待办。
- 两套主题对外名称为 `glass` 与 `acid`；默认 acid；若 Task 04 保留内部 `v2`/`v3`，README 应解释其兼容映射及独立亮暗偏好。
- 项目三分类、InputFlow 实际展示、项目数据文件位置及新增项目方法；本地开发/构建/测试命令与实际 `package.json` 保持一致。
- 保留博客代码与内容的许可证区别；历史验收文档不重写。
- 更新阶段状态：Task 04/05 全部通过后才称 Stage 2 的本轮内容收尾完成；若有阻断则如实保留进行中状态。维护者计划在正式部署前或其后续安排中重新设计 UI，本轮不把整体视觉设计标为最终定稿。整体 UI 重设计和彩蛋系统均为独立后续工作。

### 后续 Task 06 / 07 的已确定要求（仅记录，不在本轮实现）

| 后续项目 | 约束 |
| --- | --- |
| 生产 URL | `https://lab.for-nobody.com`，根路径 `/`；当前 `_config.yml` 为 `http://example.com`，明确待 Task 06 替换，不要误称已修改。 |
| SEO | 页面独立 title/description、canonical、Open Graph、Twitter Card 等基础元数据由静态构建生成；正式域名一致，不虚构分享图或作者信息。 |
| Sitemap / Robots | 随生成流程维护，使用新域名，排除 404 与测试内容。 |
| 自定义 404 | 继承届时网站公共 UI，保留 glass/acid 与亮暗模式，提供回首页链接；正文精确为「这里什么都没有喵。」和 `The page you are looking for has been eaten by meow.`；根级 `404.html`、深层不存在路径资源、noindex 在生产阶段验收。 |
| 发布 | 目标 GitHub Pages 仓库 `for-nobody/for-nobody.github.io`；后续确认 CNAME（`lab.for-nobody.com`）、`.nojekyll`、自动构建/测试/发布、权限与回滚方式。 |
| 公网验收 | Task 07 确认 DNS、HTTPS、实际发布内容、404 HTTP 状态、搜索索引配置及 Solutions 链接上线情况；当前不得部署。 |

如有必要，README 中明确区分当前本地开发地址、尚未替换的配置与未来生产地址。不要在本轮偷偷推进 Task 06 的 URL、SEO、404 或发布配置。后续任务文件由维护者另行制定，暂不自动生成空任务卡。

## 6. 测试与联合验收

在 `hexo-core/` 记录基线与修改后执行结果（依赖缺失时先 `npm ci`，沿用锁文件）：

```sh
npm run clean
npm run build
npm test
npm run test:browser
```

人工可用 `npm run server` 验证 `/projects/`、`/about/`、`/archives/` 与六篇文章。Windows 可使用 `npm.cmd`；`CHROME_BIN` 按既有测试说明设置。新增项目数据和静态 HTML 验收、空列表/必要字段处理、分类切换与键盘/触控测试；接入现有测试命令，保持临时 fixture 与生产源隔离。保留之前的子路径测试，外部站点 href 不受根路径拼接影响。不要以减少断言或跳过浏览器测试换取通过。

| ID | 验收标准 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 05-A01 | 项目数据文件存在，InputFlow 唯一归属 solution，模板读取数据并静态生成；空列表/异常数据处理有验证 | PASS | 隔离构建验证空列表、空数据、重复 ID、非法分类和缺失必填字段。异常条目和非法链接各有诊断，普通字段通过转义断言。 |
| 05-A02 | 项目 → 解决方案中恰有一张 InputFlow 卡片；名称、描述、实验性触控板、MIT、v1.0.0 及技术信息符合确认内容 | PASS | 对生成 HTML 逐字段断言。公开仓库与 `v1.0.0` 发布页核对 MIT、版本及实验性触控板。 |
| 05-A03 | 主链接精确指向 `https://solutions.for-nobody.com/input-flow`；建设中提示与独立 GitHub 备用链接正确，无虚假上线声明 | PASS | 非根路径构建核对两个原生 href、建设中提示与 `rel`。Chrome 捕获鼠标、键盘及触控激活的实际链接目标。公网核验另记。 |
| 05-A04 | C++、算法仍有真实空状态；无留白；三分类切换、动画、键盘、触控、焦点及无 JS 降级正常 | PASS | 保留双版三分类切换与恢复，验证圆形揭示、非活动面板 `inert` 及其链接无法聚焦。关闭 JS 时三个分类可读，两个链接可按 Tab 访问。 |
| 05-A05 | glass/acid × light/dark 四种外观，1440/1024/768/390/320 px 宽度布局可用，无裁切、链接覆盖、横向滚动或新增阻断性脚本错误 | PASS | Chrome 实测全部 20 个组合。卡片元素无重叠或水平溢出，链接中心可命中，宽高均不少于 44 CSS px。 |
| 05-A06 | 真实六篇 Qt 文章、原有路由/分类/标签及个人简介保留，现有测试文章未进入正式内容 | PASS | 核查六篇正式详情、归档、教程分类、Qt 标签、关于页简介及 GitHub 链接，正式构建仅含六篇教程。 |
| 05-A07 | 公开内容、产物范围、个人信息与许可检查完成；无未处理的确认敏感信息或授权冲突 | PASS | 扫描覆盖正式源码和 21 个生成文件。通用教学路径已辨认，未发现确认的敏感内容。博客 MIT 与 CC BY-NC-SA 4.0 声明一致。 |
| 05-A08 | README、任务说明、项目新增方式及后续 lab 域名/404/SEO 交接一致，无虚假上线声明 | PASS | 两份 README 更新项目数据维护方式、阶段状态与后续发布边界。Task 06/07 的指定 404 文案及公网检查在本文件第 5 节。 |
| 05-A09 | clean/build/静态测试/浏览器测试全部通过；Task 04 的品牌、技能几何、背景、主题偏好等回归无退化 | PASS | 四条命令退出 0，静态 8/8。Chrome 通过 Task 04 既有矩阵及项目用例，共 1244 个 HTTP 响应，0 站内 404。 |

建议保存四种主题外观下的项目卡片截图及窄屏操作证据，记录浏览器版本、尺寸、测试命令和退出码。外部站点实际可用性属于独立的非阻断交接检查，不得与链接 href 验收混淆；若网络不可用，记录 `NOT RUN` 原因与后续核验安排。

### 联合结项条件

Task 04 和 Task 05 的全部阻断性验收均 `PASS`，且任务记录完整，才可以宣布本轮 Stage 2 内容收尾完成。可在同一次执行中先实施两份任务，再跑一次完整联合回归并在两份文档中分别引用真实测试证据；各任务自身的针对性验收仍不能省略。

## 7. 执行记录（由 Codex 回填）

### 基线

2026-12-05（Australia/Brisbane），Windows PowerShell（Windows 10.0.26300），Node v26.13.1、npm 11.20.0、Hexo 8.1.2、Chrome headless 158.0.8127.107。`main` 的 `HEAD` 为 `514be09`。开工时工作树已有未提交的 Task 04 实施、已归档的 Task 04 验收记录及 Task 05 文档。Task 04 的 8 项阻断验收均为 `PASS`。沿用锁文件对应的已安装依赖。

基线 `npm.cmd run clean`、`npm.cmd run build`、`npm.cmd test` 和 `npm.cmd run test:browser` 均退出 0，静态 5/5，通过的 Chrome 回归记录 1165 个 HTTP 响应和 0 个站内 404。Chrome 以获准的执行方式使用回环地址与独立临时配置。

### 实施与项目来源

- `hexo-core/source/_data/projects.yml` 保存唯一的 InputFlow 数据。`themes/nobody-lab/scripts/projects.js` 注册 Hexo 助手，校验小写唯一 ID、分类、名称、简介及外部链接，并生成三个分类的展示数据。必填字段无效的条目会被跳过，诊断指出文件、条目和字段。非法链接会被省略，诊断只列字段。可选字段为空时省略对应元数据或链接。
- `layout/projects.ejs` 读取 `site.data.projects`，用同一分类数据生成分类按钮和可访问的面板。解决方案静态生成一张卡片，C++ 和算法各展示「暂无项目」。卡片字段用 EJS 转义，链接使用完整 HTTP(S) 地址和 `noopener noreferrer`。
- `source/site.css` 复用两版的玻璃材质并限定卡片布局。两套版本脚本保留分类标签引力，将内含链接的卡片排除在鼠标吸附变换之外。`source/site.js` 同步 `inert` 和 `aria-hidden`，在面板收起时将面板内的焦点还给分类按钮。关闭 JavaScript 时三个分类按文档顺序展示，原生链接可用。
- InputFlow 的公开仓库主页与 `v1.0.0` 发布页均确认软件采用 MIT，发布页记录触控板 Touch Click 仍处于实验状态。独立 `LICENSE` 文件页无法在本次浏览中单独打开。采用维护者指定的 Windows、技术栈、MIT、`v1.0.0` 和简介，本地页面仅展示项目摘要。 [InputFlow 仓库](https://github.com/for-nobody/input-flow) · [v1.0.0 发布页](https://github.com/for-nobody/input-flow/releases/tag/v1.0.0)
- 正式详情 href 精确为 `https://solutions.for-nobody.com/input-flow`，并显示「详情页建设中」。备用 href 精确为 `https://github.com/for-nobody/input-flow`，公开仓库页面可打开。独立详情页的公网可用性 `NOT RUN`，浏览工具无法访问该地址，站点状态仍按维护者提供的 `planned` 处理。本地链接验收与公网状态分别记录。

### 公开内容核对

- 正式干净构建生成 15 个 HTML 页面及 6 个主题资源，共 21 个文件。构建目录清单保留正式 `/archives/` 路由，排除了历史原型、根目录原稿档案、任务文档、依赖、测试夹具与 `_data` 文件。
- 用生成 HTML 核查六篇 Qt 文章的标题、日期、永久链接和「教程」「Qt」入口。归档、教程分类和 Qt 标签页均为 `6 → 5 → 3 → 4 → 1 → 2`。文章共渲染 27 个代码块，73 个站内正文锚点或链接，当前六篇教程正文无嵌入图片。整站 285 个本地链接与资源目标通过存在性检查，站内锚点通过目标元素检查。
- 对正式源码、主题和产物按类型扫描凭据、令牌、邮箱、用户目录、旧示例内容、技能熟练度和已移除项目控件。凭据、邮箱、用户目录及演示标记命中均为 0。盘符路径有 11 处，来自第 4、6 篇的通用教学路径和生成页对应正文或摘要。关于页实际生成的简介为 `懒得写了喵，反正就是喵`，关于页和页脚的个人 GitHub 链接为 `https://github.com/for-nobody`，文章计数为 6。
- 核对仓库 `LICENSE` 的 MIT 与 README 声明一致，博客内容保留 CC BY-NC-SA 4.0。项目卡片的 MIT 指向 InputFlow 软件许可。主题继续使用既有 Font Awesome 图标，新卡片使用文字及既有样式。文章、简介、原稿、设计备份、发布配置、锁文件和许可文件相对开工基线的 Git 差异为空。

### 测试与交接

| 命令 | 最终结果 |
| --- | --- |
| `npm.cmd run clean`、`npm.cmd run build` | 均退出 0，生成 15 个页面和 6 个主题资源。 |
| `npm.cmd test` | 退出 0，8/8。包含项目数据、缺失字段和非法链接诊断，原 0/1/13 篇文章及子路径测试继续通过。 |
| `npm.cmd run test:browser` | 退出 0。Chrome 158.0.8127.107 通过 20 个 InputFlow 组合、三类面板操作和 390×844 无 JS 降级。主题偏好跨页与跨标签页、技能七边形、旋涡像素与文章交互继续通过。共 1244 个 HTTP 响应，0 站内 404，0 未捕获异常，0 `console.error`。 |
| `git diff --check` | 退出 0。 |

浏览器布局尺寸为 1440×900、1024×768、768×1024、390×844 和 320×800，glass 与 acid 各测亮暗两种外观。外链点击用例捕获实际 href，公网可用性单独核验。截图位于 `$env:TEMP/nobody-task05-f5770172197147b5b461c7c909678a1f/`，包括四种外观各 1440×900、390×844 和 320×800 的卡片，以及一张关闭 JavaScript 的 390×844 键盘焦点截图，共 13 张 `task05-projects-*.png`。

新增静态用例第一次从标准输出查找写往标准错误的 Hexo 警告，合并两个输出流后通过。浏览器首次测量发生在面板位移过渡期间，等待 CSS 过渡稳定后复测，链接尺寸与命中检查均通过。关闭 JavaScript 的用例改用同步滚动，专项测得两个链接为 64×44 和 91.3125×44 CSS px，均可命中且 Tab 顺序正确，完整复验通过。

Task 04 与 Task 05 的全部阻断项均为 `PASS`，Stage 2 本轮内容收尾完成。维护者后续另行安排 UI 重设计及彩蛋系统。Task 06 处理生产 `lab.for-nobody.com`、SEO、Sitemap、Robots 和 404，Task 07 核验 GitHub Pages、DNS、HTTPS、生产发布内容与 Solutions 详情页。正式发布前由维护者确认详情页可用，或确认保留建设中提示及 GitHub 入口的方案。

全部阻断项通过后，本文件标记 `COMPLETED` 并移至 `tasks/completed_tasks/`。若 Task 04 尚有失败，必须在联合结项说明中标明，不能宣称 Stage 2 完成；本任务自身有任何阻断 `FAIL` / `NOT RUN` 时，保留在 `tasks/` 并标记 `IN_PROGRESS` 或 `BLOCKED`。不得虚构证据、先归档再验收或实际发布网站。
