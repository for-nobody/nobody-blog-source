# Task 08 — Rupture Favicon 与浏览器标签页状态交互

- **状态：`COMPLETED`**
- **制定日期：2026-12-09（Australia/Brisbane）**
- **结项日期：2026-12-09（Australia/Brisbane）**
- **任务位置：** `tasks/archived_tasks/08_RUPTURE_FAVICON_AND_TAB_VISIBILITY.md`
- **前置任务：** [06D 资源与证据管理](./06D_RESOURCE_AND_EVIDENCE_MANAGEMENT.md)、[06E Rupture 视觉强化](./06E_RUPTURE_VISUAL_REINFORCEMENT.md)、[07G-A Glass 失败结项与归档迁移](./07G-A_GLASS_EXPERIMENT_FAILED_CLOSEOUT_AND_ARCHIVE_MIGRATION.md)
- **目标：** 使用维护者确认的 SVG 替换 Rupture 正式生产主题的旧 favicon，并实现基于页面可见性的观察者状态标题交互；完整接入已有美术资源、构建、发布及验收机制。

## 0. Codex 执行契约

先阅读 `tasks/README.md`、根 `README.md`、`art_resources/rupture/README.md`、`artifacts/README.md` 与相关前置卡；检查当前工作树、HEAD、分支、未提交文件、锁定依赖、实际模板、主题加载和测试脚本。下文对快照的描述是开工线索，不能覆盖现场事实。维护者提供的新增 SVG 已在本地工作树中，不得因为旧快照没有该文件而删去、重建或覆盖它。

本任务是**实施任务**，不是重新提出设计候选、只编写方案或只做 demo。除明确标注为可选的内容外，以下均为强制要求。不得以技术困难、兼容性、时间、测试环境等理由擅自改变设计、缩短三秒时间、取消状态或放宽验收。无法完成的内容必须如实记录，并保留任务在活动目录等待修复或复验。

Rupture 是唯一正式生产 UI；Glass 为失败归档后保留的 Console 隐藏实验。保护 06E 视觉基线、07G-A 默认/回退行为、历史证据、已有文章、现有资源、用户未提交修改。禁止复活公开主题切换、彩蛋入口、亮暗模式，禁止重新设计 Glass。本卡所谓进入正式生产线指纳入正式主题源代码、Hexo 构建产物及发布检查，**不授权实际部署、修改 DNS、推送 GitHub 或创建 release/tag/commit**。如需这些操作另获维护者授权；本卡不实施自定义 404、站点 SEO 全面改造、域名配置、版本升级或其他页面 UI 改版。

## 1. 开工调查与已知现状

2026-12-09 提供的 `nobody-blog-source-main(6).zip` 快照中：

| 路径 | 已知事实 / 本卡影响 |
| --- | --- |
| `hexo-core/themes/nobody-lab/layout/layout.ejs` | 共享 `<head>` 中为紫色圆角底板、白色小写 n 的内嵌 SVG data URI；`documentTitle` 从页面名与 `config.title` 生成，并用于静态 `<title>`、OG、Twitter 标题 |
| `hexo-core/themes/nobody-lab/layout/shared/theme-loader.ejs` | 默认/回退 `rupture`；按已存偏好加载模块和样式，Glass 成功挂载才把 root 的 `data-active-theme` 设为 `glass`；Console API 通过刷新切换主题；存在 pageshow/storage 偏好处理 |
| `hexo-core/themes/nobody-lab/source/rupture/theme.js` | 导出 `initialize(root)`，初始化共享站点逻辑与 Rupture 动效，后续有文章目录不存在时提前返回的分支 |
| `hexo-core/themes/nobody-lab/source/core/site.js` | 已使用 `visibilitychange` 同步 `data-inactive`；该逻辑服务现有共享界面，不应被本卡覆盖 |
| `art_resources/verify.cjs` | 原图强制 `format: PNG` 并解码尺寸/alpha；校验原图路径、长度、哈希、ID、库存及正式衍生件库存；新增 SVG 需要明确格式支持 |
| `hexo-core/tests/theme-acceptance.cjs` | 发布扩展名白名单仅允许 HTML/CSS/JS/WebP，并将 credits 中的路径、字节与 WebP 库存匹配；需要定向纳入图标 |
| `hexo-core/tests/glass-release.cjs` | 历史阶段发布检查冻结了 Rupture 及资源相关路径，并使用旧扩展名白名单；不能直接沿用旧冻结清单假定本卡合法变更为零 |

开工时：记录 `git status --short`、实际 HEAD、环境及原有变动；检查新增 SVG 文件、哈希、现有 `manifest.yml` 和 credits、实际构建配置与路由。采集旧 favicon、标题、无 JS 默认页面、Glass Console 行为、Rupture 视觉参考及正式发布清单。若新增原图尚未登记导致旧 verifier 基线失败，记录实际退出码及失败原因；禁止移除原图骗过基线或伪造旧版 PASS。建立本任务明确的允许变化清单与其余受保护路径哈希，复验时按本卡范围审计。

## 2. Favicon 设计冻结（维护者已批准）

### 2.1 唯一设计母版

使用维护者已经放入项目的 AI 生成 SVG：

```text
art_resources/rupture/originals/v3-Brand_Identity/rupture-favicon.svg
```

维护者提供的现行目录结构是：

```text
art_resources/rupture/
├── manifest.yml
├── README.md
├── originals/
│   ├── v1-Classical_Corruption/       # 原有 10 张 PNG
│   ├── v2-Digital_Environment/        # 原有 17 张 PNG
│   └── v3-Brand_Identity/
│       └── rupture-favicon.svg
├── v1-Classical_Corruption/
└── v2-Digital_Environment/
```

保留现有目录和资源；不将本批改名为 v4，也不将 SVG 移至与实际目录不符的位置。无需新建空的顶层 v3 目录或凭空补造 PNG 原图。用户本轮上传的 SVG 参考副本为 1244 bytes，SHA-256 为 `00fbb58d90d200d2c13d76c948dc744b84222ddfe0085b79aa8f9429dd38ba06`；实际本地文件由 Codex 现场计算，若不同先确认原因并记录，不得将参考值硬写成实测值，或擅自覆盖维护者的更新。

### 2.2 视觉验收要求

已批准 A（Fractured N，断裂字标）+ B（Structural Rupture，结构破裂），不是从零设计另一个 Logo。

- 以小写 `n` 为原始几何结构，沿用先前 A 方案的粗重绿色字标、斜向切割、断裂与错位；既有字母识别性，也具有独立抽象艺术符号感。
- 黑色刚性几何底板 `#090A0B`，**左下角、右上角切角**，不得改为圆角方块、切错对角或填满切角外的透明区域。
- 主体 `#00FF88`，斜向断裂及红橙金属强调 `#FF4800`；保留源 SVG 中红橙三角标的亮面/暗面（`#FF7650`、`#B52A00`）与金属斜切角结构。
- `n` 左上角有红橙色三角标；右下角有同类三角标，进一步向右下偏移，表达断裂外抛。两者不得省略、合并或变成普通圆点、渐变光晕。
- 保留母版方形 `viewBox="0 0 100 100"`、图形比例、负空间、背景透明外缘及工业几何语言。不得依赖字体、远程图像、滤镜或 CSS 模拟母版。
- 以实际 16×16 和 32×32 显示尺寸为关键审阅目标，同时检查 48×48 及高 DPI；在浅色、深色浏览器标签栏上均可辨认。小尺寸衍生件允许忠实栅格化和必要的像素级抗锯齿处理，但不得自行重画标识、修改母版路径或用旧版图标/通用 n 字作为兼容性替代。发现识别缺陷需提交证据并由维护者决定是否另行调整。

## 3. 美术资源登记与 SVG 支持

### 3.1 原图与正式资源分离

建议正式发布路径如下（以主题 `source/` 为根；若存在明确工程冲突，可使用等价命名并完整登记，不能改变图案或绕过资产制度）：

| 资产 | 正式路径 | 要求 |
| --- | --- | --- |
| SVG 主版本 | `rupture/assets/favicon.svg` | 必须；优先直接复制母版，若安全规范化仅允许不改变渲染的调整，记录差异和哈希 |
| PNG 16 | `rupture/assets/favicon-16.png` | 必须；16×16 RGBA，忠实衍生 |
| PNG 32 | `rupture/assets/favicon-32.png` | 必须；32×32 RGBA，忠实衍生 |
| ICO | `rupture/assets/favicon.ico` | 必须；建议包含 16、32、48 像素三帧，使用相同标识 |
| Apple touch icon | `rupture/assets/apple-touch-icon.png` | 可选；不作为阻断项，不要求额外新增 PWA 或移动端主屏幕设计 |

以上为浏览器资源兼容性安排，不是要求维护者另行制作多份原图。使用可复现的本地栅格化/编码工具；记录工具、版本、命令、尺寸、alpha、ICO 帧及编码方式。不得依赖运行时 CDN、在线转换或未登记的外部请求。优先复用既有工具；新增依赖须说明必要性及锁定版本，禁止无关升级。

保留 `originals/` 原字节。发布件只进入 `hexo-core/themes/nobody-lab/source/rupture/assets/` 并通过 Hexo 生成；不直接编辑 `hexo-core/public/`，不将整个 `art_resources/` 复制到站点。建议不另设根路径 `/favicon.ico` 副本：显式 `<link rel="icon">` 已提供兼容 ICO；如确需额外根路径资源，先证明必要性并取得维护者同意。正常图标请求不得因浏览器隐式探测而产生未处理的本地 404。

### 3.2 Manifest、README、Credits

更新 `art_resources/rupture/manifest.yml`：沿用 `version: 1` 及现有字段语义（若确需 schema 变更，说明兼容策略并同步所有消费者）。建议 ID `v3-rupture-favicon`，batch 为 `v3-Brand_Identity`，path 为 `originals/v3-Brand_Identity/rupture-favicon.svg`，format 为 `SVG`，`adopted: true`。填写实际 bytes、SHA-256、来源及全部正式衍生件路径、格式、长度、SHA-256、用途、真实尺寸/帧信息。

- SVG `viewBox` 记录为 `[0, 0, 100, 100]` 或等价的明确结构；它是矢量坐标范围，不是原图像素尺寸。母版没有固定 width/height 属性，禁止假称它是 100×100 像素的 PNG。原图宽高与 alpha 字段按格式分支定义并在 README 说明；PNG 的既有字段不改变。
- SVG alpha 描述为透明外缘/背景等适合矢量的真实语义，不伪造解码像素计数。PNG 依旧按解码结果登记 alpha；ICO 记录并核对帧大小和透明性。
- 来源记为维护者提供、使用 ChatGPT 生成的 SVG；确知的生成信息可记录，不知道的字段标 `unknown`/`null`。不要复制旧 PNG 的 C2PA 声明到 SVG、声称验证了未验证的签名或臆造许可。保留原有独立再利用许可规则；若有实际提示词档案才登记路径。
- 同步 `art_resources/rupture/README.md`、`hexo-core/themes/nobody-lab/ASSET_CREDITS.md`，说明 v3 品牌资源、SVG 原件与发布件、格式区别、转换流程、采用状态及路径；统计应由实际 manifest 得出。原 27 张 PNG、8 个 WebP 及既有 Glass 资源全部保持不变。若只新增本表四件必需资源，预期 Rupture 为 28 个原图（27 PNG + 1 SVG）、12 个发布件（8 WebP + 4 图标）；采用可选件时据实增计。

### 3.3 强制扩展 verifier，不得降低已有保证

`art_resources/verify.cjs` 当前只接受 PNG 原图。必须增加显式、可测试的 SVG 分支，并对本批 PNG/ICO/SVG 发布件验证；保留现有 PNG、Glass WebP、全部库存、路径边界、重复 ID/哈希、文件长度等检查。不能通过注释断言、排除 v3、扩展名白名单后不解析、降低全部资源哈希要求或把 SVG 假装登记为 PNG 来过关。

- 使用安全 XML 解析检查 SVG 命名空间、根元素、正方形正尺寸 viewBox、实际路径/哈希；检查发布 SVG 与原件的对应关系。对本母版允许必要的 path、g、title、defs、clipPath 和内部 `url(#plate)` 引用；拒绝脚本、事件属性、外部 URL/资源、外部实体/DOCTYPE、foreignObject、危险链接及其他不必要的活动内容。不得仅以正则匹配 `<svg` 作为完整校验。
- PNG 衍生件沿用 PNG 检查器验证尺寸/alpha/长度/哈希；ICO 解析有效头、目录与帧偏移、大小、实际内容及边界，验证预期帧可解码、图形一致。结合浏览器真实加载与像素审阅。对于 SVG 和 ICO 字段明确格式语义，不以虚构的 WebP/PNG 元数据充数。
- 新增正常与反例测试：合法 SVG、错误哈希、非 SVG 内容、非法 viewBox、外部引用/脚本、未登记或缺失文件、错误 PNG 尺寸、无效 ICO/帧目录等。保留原有负例约束。对临时夹具做破坏性试验，不修改真实原图。使用 `node art_resources/verify.cjs` 验证两套资源库全量通过。

## 4. 浏览器 Favicon 接入

1. 在共享 `layout/layout.ejs` 的 `<head>` 中，用 `url_for(...)` 输出真实本地发布路径和对应 MIME/type/sizes，令 SVG 为现代浏览器首选，PNG/ICO 为兼容后备。确保多个声明的排序和选择经真实浏览器验证；避免重复旧链接抢占新图标。首页、深层文章、项目、关于、归档、标签/分类及已有通用路由都必须正确解析。不要硬编码 localhost、Windows 路径或当前尚未配置的生产域名。
2. 默认静态 HTML 就有 Rupture 图标，无 JS、非法/缺失偏好、拒绝存储及 Glass 加载失败回退等场景也能使用新图标，不得依赖 Rupture 动画或 JS 成功加载。链接须随 Hexo root/subpath 正确生成。
3. Glass 隐藏实验不采用本卡设计。确实成功挂载 Glass 时保留旧紫底白 n 图标（可沿用现有 data URI），使生效的 icon 链接集合不混用 Rupture 与旧标识；仅在成功挂载后切换，不按未经确认的 requested 偏好提前将正式回退页变为旧图标。若共享 loader 需要少量变更，保护 07G-A 现有偏好、挂载、故障回退和 Console 行为；正常 Rupture 不加载 Glass 专属代码/资源。Glass 启动时可能先解析默认静态 favicon，应记录但不据此误判 Glass 已被重新设计。
4. 正常、隐藏、返回三个标题状态下 favicon 完全不变，不切换颜色、不闪烁、不变更 href、不附带 ERR 图标；浏览器自然缓存行为不等于动画。检查从旧版升级的 favicon 缓存，采用稳定的新文件路径；验收需使用干净 profile，并检查普通刷新和升级路径。不得要求站点访客手动清空缓存才可正常使用。

## 5. 标签页标题交互（维护者已批准，文案冻结）

### 5.1 文案及状态定义

使用方案 B — 观察者 / 数字异常。字符逐字精确，不翻译、不添加前缀、后缀、站点名、emoji 或额外空格。

| 状态 | 触发 | `document.title` 精确值 | 持续 |
| --- | --- | --- | --- |
| `ACTIVE` | 首次在可见页面初始化；返回阶段结束 | `nobody-lab` | 直到真正进入隐藏状态 |
| `HIDDEN` | `document.visibilityState === 'hidden'`（包含初始后台打开） | `ERR_000 // NO OBSERVER` | 整个隐藏期间保持静止 |
| `RETURNING` | 本文档已经进入 `HIDDEN`，随后真正变为 `visible` | `OBSERVER DETECTED` | 自本次返回开始 **3000 ms**，随后恢复 `ACTIVE` |

本卡将维护者最后一次明确指定的 `nobody-lab` 正常/恢复文案解释为 **所有启用 Rupture 交互的页面统一运行态标题**，包括文章详情；不是 `页面标题 | nobody-lab`，也不是 `ERR_000 // NO OBSERVER | nobody-lab`。这一选择覆盖先前讨论中运行态恢复原页面标题的建议，但不覆盖静态语义和 SEO 保护要求。若维护者后续明确要保留文章运行态标题，再另行修改契约；Codex 不得自行混用。

`ERR_000` 是艺术叙事中的观察者离开状态，不是真实网站错误；不修改 HTTP 状态、错误处理、页面内容、控制台日志或可见错误提示。

### 5.2 触发与状态机

以 Page Visibility API 的 `document.visibilityState` / `visibilitychange` 为唯一可见性依据，不使用 window focus/blur、鼠标进入离开、键盘操作、滚动、窗口失焦或时间轮询来猜测。窗口最小化、移动端切换应用等仅在浏览器实际报告 hidden/visible 时生效。

```text
init visible ─────────────────────► ACTIVE (nobody-lab)
init hidden ──────────────────────► HIDDEN (ERR_000 // NO OBSERVER)
ACTIVE ── visibility: hidden ─────► HIDDEN
HIDDEN ── visibility: visible ────► RETURNING (OBSERVER DETECTED)
RETURNING ── 3000 ms 且仍 visible ► ACTIVE
RETURNING ── visibility: hidden ─► HIDDEN（取消旧计时器）
```

- 首次正常打开、普通刷新或从其他 URL 导航到新的可见文档时直接 `ACTIVE`，不凭空显示 `OBSERVER DETECTED`。后台打开的文档一旦初始化即为 `HIDDEN`，第一次实际选中显示返回态。
- 每次真实 hidden→visible 转移仅创建一个 3000 ms 单次计时器；隐藏或重新初始化前清理旧计时器，回调必须再次核对当前状态、可见性及本轮标识。严禁旧回调在后台或下一次返回期间覆盖新标题。
- 重复同状态事件为幂等操作，不能延长/重启已开始的三秒，不创建多个监听器。各标签页独立，禁止用 localStorage/sessionStorage 或跨标签广播存储观察者状态。
- 后台标题不滚动、不随机切换、不闪烁；不使用 `setInterval`、持续 RAF 或后台轮询。不存在持续计时任务；仅返回态使用一个超时计时器。
- 使用 `pagehide` 清理计时器、处理离开与 BFCache 生命周期，`pageshow`（包括 persisted）重新同步真实可见性；不可见→可见的真实返回应正常触发，普通新文档不得伪造返回。若 BFCache 恢复时前次返回态已过期，按真实状态与剩余时长合理恢复，不保留陈旧标题。不要注册 `unload` 或为本功能禁用 BFCache。保留已有 loader 的 pageshow/storage 行为，不与其争夺控制权。
- 浏览器定时器可能因节流或主线程调度延后：必须配置 3000 ms，不得故意提前/加长，回调仅在有效可见状态下执行。测试记录实际时长并区分实现错误与调度延迟；不使用毫秒级绝对精确的壁钟承诺。
- 仅在有效 Rupture 运行时启用，建议拆分为 `source/rupture/tab-identity.js`（或同等职责的独立模块）并在 `rupture/theme.js` 的 `initialize(root)` 中调用一次，位置在文章目录等条件提前返回之前。若主题加载失败、运行时不可用，静态标题仍正确、页面可读；不要求在 JS 已失败的环境中伪造动态交互。不要把状态机写进共享 `core/site.js` 或 Glass 模块。实际文件名可根据现有架构确定。

### 5.3 静态标题与 SEO / 无 JS 边界

保留现有 EJS `pageName`、`documentTitle` 与静态 `<title>` 输出：主页 `nobody-lab`，有标题内容页 `页面标题 | nobody-lab`。保留 `og:title`、`twitter:title`、description、文章 h1、正文、路由与链接语义。仅 Rupture 初始化后的 `document.title` 运行时值允许变为表中三条文案。不要在生成 HTML 中输出 ERR_000 或 OBSERVER DETECTED 作为默认 `<title>`，不要随状态写入其他 meta，也不要为统一标签页文字修改 `config.title`、文章 front matter 或 SEO 字段。

无 JavaScript / 脚本失败页面与成功挂载的隐藏 Glass 保留原静态 title，Glass 不执行本状态机。该方案有意牺牲 Rupture JS 运行时标签页的文章级标题辨识度；某些浏览器历史记录/书签或执行 JS 的爬虫可能读到运行态标题，不得宣称静态元数据保留即保证所有搜索引擎绝无影响。记录实测及此已知边界，不扩展成 SEO 重构任务。

## 6. 构建、发布边界与测试更新

### 6.1 自动化和白名单

新增针对 favicon 及标题状态机的可重复测试（建议 `hexo-core/tests/rupture-tab-identity.cjs`，提供可发现的 npm script，并接入现有验收流程；实现可使用既有 JSDOM / Node test / Chromium 工具）。同时更新现有静态和发布检查，确保其准确覆盖本卡新增资源。

特别注意 `theme-acceptance.cjs` 的 `publicationAudit()` 目前对发布文件格式及 credits 中 WebP 条目的数量和大小有硬断言。将新增图标按实际 manifest 与明确的相对路径白名单纳入检查，验证其字节/哈希/格式、页面 link 引用和资源库存；保持原八件 Rupture WebP、四件 Glass WebP 及已有页面/隐私检查。不要直接允许任意路径下的 SVG、PNG、ICO 或删除 credits 校验。新增模块通过原 JS 白名单；若正式资产 URL 带查询参数，链接检查应正确解析 pathname。

`glass-release.cjs` 是 Task 07 的历史检查，旧冻结路径和资源后缀规则不代表 Task 08 禁止合法的定向改动。不要改写历史基线或历史证据。若复用其发布/视觉检查，须使用本卡真实开工基线及精确允许变更清单，为新增图标和模块提供兼容检查分支或单独 Task 08 检查；其他冻结路径、文章正文与锚点、旧资源和视觉检查严格保留。不得把前置历史视觉 FAIL 改成 PASS。

对 `hexo-core/public/` 全量盘点：不包含 `art_resources/` 原图目录、`tasks/`、`artifacts/`、测试夹具、开发工具、工作区路径、未登记图标或其他非发布内容。仅允许图标发布件及本卡必要代码的预期变化；HTML 的允许变化限制为 favicon/必要主题加载器接入，不改变页面业务内容和原有静态标题。记录完整新增/变更/删除清单及理由。

### 6.2 执行命令

在真实工作树以锁定版本恢复依赖，按实际 `package.json` 执行。Windows 可用 `npm.cmd`；不要因为路径习惯不符而跳过检查。

```sh
npm --prefix hexo-core run clean
npm --prefix hexo-core run build
npm --prefix hexo-core test
node art_resources/verify.cjs
npm --prefix hexo-core run test:browser
npm --prefix hexo-core run test:rupture-visual
npm --prefix hexo-core run test:acceptance
# 运行本卡新增的专项测试命令（以实际新增 npm script 为准）
git diff --check
```

若修改共享 loader 或共享 head（本卡预期会修改 head），补充实际 Glass Console 双向切换/回退/刷新/跨页/历史及隐藏主题无标题干扰的专项用例，并运行相关现有 `test:glass-continuity`；必要时运行 `test:glass-visual`、`test:glass-optics`，记录执行选择及理由，不重新评价或强化失败实验的艺术表现。若现有测试出现与本任务无关的既存缺陷，记录基线和最终结果、影响与阻塞情况，不准静默跳过。

### 6.3 专项用例矩阵

自动化测试可用可控时钟、可见性事件和独立 fixture 验证完整状态机；真实浏览器验证必须在实际 Hexo 生成页面上运行，不得只伪造 `document.hidden` 或手动执行赋值来宣称标签页交互已实现。优先使用可显示浏览器与两个标签页真实切换，使用 CDP/既有浏览器工具读取状态与时间线；DevTools 截图或 viewport 截图通常不含浏览器标签栏，不能伪称是标签栏实拍。能够获取系统窗口截图时保存标签栏实际画面；否则记录限制，使用真实标签切换、实际 `visibilityState`、title、图标请求和独立小尺寸渲染证据，并保留维护者实际浏览器标签栏审阅项。

| 编号 | 强制验证场景 | 预期 |
| --- | --- | --- |
| T01 | 新 profile 首页与正常刷新 | `nobody-lab`；没有返回态；新图标正确 |
| T02 | 实际切到另一个标签页，等待超过 3 秒 | 原页 `hidden`，始终为 `ERR_000 // NO OBSERVER`；图标稳定 |
| T03 | 切回原页 | 立即 `OBSERVER DETECTED`；3000 ms 前不提前恢复，时间到且仍可见后恢复 `nobody-lab` |
| T04 | 返回后不足 3 秒再次隐藏，停留跨越旧回调到期时间 | 保持隐藏文案；无旧计时器覆盖 |
| T05 | 快速反复隐藏/返回（含小于 1 秒间隔）、重复事件 | 每次真实返回独立三秒；没有多重计时器、重复监听或串扰 |
| T06 | 后台打开新标签页、两个独立 Rupture 标签 | 初始隐藏页使用 ERR 文案；首次实际可见触发返回；彼此状态独立 |
| T07 | 鼠标离开、页面内点击/键盘、窗口失焦但 visibility 仍 visible | 不触发异常文案；不影响已有页面交互 |
| T08 | 窗口最小化/恢复、切换移动端应用（在可测试平台） | 与浏览器实际报告的 visibility 状态一致，不以 focus 代替 |
| T09 | 文章、归档、项目、关于、标签/分类及深路径，跨页、刷新、前进/后退、BFCache | 所有实际 Rupture 路由均正确；新文档无虚假返回；历史恢复无过期标题 |
| T10 | 禁用 JS、阻断 Rupture 模块、存储拒绝、无效偏好 | 原静态 title、正确默认 favicon、内容仍可读；动态行为不伪造 |
| T11 | Console 进入 Glass、刷新、跨页，再切回 Rupture；Glass CSS/JS 或模板故障回退 | 实际 Glass 保留旧图标与静态 title；无新状态机；回退及切回使用 Rupture 新图标；运行态仅在成功初始化时启用 |
| T12 | 各生成路由的 `<title>`、`og:title`、`twitter:title` 与基线对比；切换后再次读取 meta | 仅允许运行态 document.title 变化；静态 HTML 和 meta 不变 |
| T13 | favicon 直接 HTTP 请求、MIME、16/32 PNG、ICO 帧、SVG 渲染、无 JS、子路径构建 | 资源可解码、无 404、正确路径与图案、兼容格式有效 |
| T14 | 旧图标升级缓存、常规刷新、干净 profile、浅/深色标签栏、16/32/48 像素及高 DPI | 正式图标非旧紫色 n；切角、三角标和断裂字标正确；不闪烁 |
| T15 | 拒绝非法 SVG、坏哈希、漏登记、错误 PNG/ICO 等夹具 | verifier 应失败；正常真实库全量通过 |

三秒测试需记录时间起点为实际 hidden→visible 转移、状态采样点及恢复时刻。可控时钟用例严格检查 2999/3000 ms 边界；真实浏览器前台采用合理调度容差并报告实测值。不能为测试方便把正式常量替换为较短时间、使用手工 title 赋值替代功能、将隐藏态强制改为 visible，或伪造通过。未获得某平台/浏览器环境时明确列出 `NOT RUN`，不可伪称所有平台通过。桌面维护者常用 Chromium/Chrome 或 Edge 至少应有真实验证；其他浏览器兼容性验证尽可能补充并注明覆盖范围。

## 7. 阻断验收与证据要求

每次运行使用独立 `artifacts/runs/08/<run-id>/`，例如分别设定 `STAGE1_SCREENSHOTS`、`RUPTURE_EVIDENCE`、`THEME_EVIDENCE` 指向各测试要求的独立子目录（以实际脚本为准）。不覆盖原 run；完整日志、自动化时序、网络记录等保留在运行目录。精选报告及必要截图写入 `artifacts/08/`（例如 `README.md`、`asset-verification.json`、`tab-states.json`、`publication.json`、`favicon-preview.png`），索引使用实际生成的相对路径，不建立空证据冒充完成。

建议图标证据包括 SVG 源哈希、正式发布件哈希与格式/尺寸、透明区域、ICO 帧、实际 16/32/48 px 预览、浅/深色背景预览、页面 head 中链接与网络响应。标题证据包括各状态的真实 visibility/title/time、返回三秒时间线、快速切换、后台打开、不同路由和 BFCache；保存真实标签栏画面（若环境支持）。保存原始日志而非仅输出结论。所有证据不得包含秘密、私人路径或无关浏览器内容。

下表记录实际验收结果。所有阻断项 PASS 且适用的维护者审阅完成，才能标记 `COMPLETED`。

| 验收编号 | 阻断验收要求 | 状态 | 证据与结果 |
| --- | --- | --- | --- |
| 08-01 | 本地 SVG 唯一母版、原字节保护、v3 批次与真实哈希，A+B 及双切角/双三角标忠实 | PASS | 原图与正式 SVG 均为 1244 bytes，SHA-256 同开工。三档像素均核对双切角、绿色字标和双三角。[图标报告](../../artifacts/08/asset-verification.json) |
| 08-02 | SVG/PNG16/PNG32/ICO 发布资源完整、可解码、登记一致；16/32 像素预览及透明外缘通过 | PASS | 四种资源在真实浏览器解码。两个独立 PNG 与三个 ICO 帧逐像素匹配同尺寸 SVG，DPR 2 复验通过。[真实网络与像素结果](../../artifacts/08/tab-states.json) · [尺寸预览](../../artifacts/08/favicon-preview.png) |
| 08-03 | Manifest、README、credits、verifier 显式支持新增格式，正反例通过，原资源库存完整 | PASS | Rupture 28 原件和 12 发布件，Glass 29 原件和 4 发布件。坏 XML、哈希、引用、尺寸、ICO 目录等独立夹具通过。[资产日志](../../artifacts/runs/08/final-20261209T015440733Z/assets.log) · [用例日志](../../artifacts/runs/08/final-20261209T015440733Z/unit.log) |
| 08-04 | 正式所有路由、无 JS、子路径和回退场景使用新 favicon，缓存/网络检查通过；图标稳定（T01、T10、T13–14） | PASS | Chrome 首选请求 SVG。15 个路由、无 JS、主题故障、子路径和同 profile 旧图标升级通过。真实标签状态中的 href 一致。[标签及网络](../../artifacts/08/tab-states.json) |
| 08-05 | 三条精确标题、真实 visibility 状态机和三秒时间线通过（T01–03） | PASS | 同一 Chrome 的原生切页和桌面窗口还原等 11 次计量为 3001.7–3016.4 ms。可控时钟在 2999 ms 保留返回态、3000 ms 恢复。[时序](../../artifacts/08/tab-states.json) · [验收汇总](../../artifacts/08/verification.json) |
| 08-06 | 快速切换、旧计时器取消、重复事件、后台打开、独立标签、焦点边界（T04–08） | PASS | 后台跨旧期限、快速切换及重复事件、失焦仍可见、Windows 最小化为 hidden 和窗口恢复均实测。移动系统切后台 NOT RUN。[桌面窗口原始记录](../../artifacts/runs/08/browser-20261209T020318182Z/tab/tab-states.json) |
| 08-07 | 跨路由、刷新、历史/BFCache、静态标题及 SEO 元数据/无 JS 保护（T09–10、T12） | PASS | 两个方向的 Chrome BFCache 回归实测 `persisted: true`。逐页静态标题、所有 meta、正文、锚点及页面 HTML 语义对照通过。[发布对照](../../artifacts/08/publication.json) · [前进/后退记录](../../artifacts/08/tab-states.json) |
| 08-08 | Glass 无新交互、旧图标保留；Console 与故障回退正常，正式 Rupture 无 Glass 专属请求（T11） | PASS | Chrome 实测切换、刷新、跨页、后台、返回及 CSS/JS/模板故障。Glass 与基线旧图标相同，Rupture 请求隔离。原连续性 12 个转场通过。[专项记录](../../artifacts/08/tab-states.json) · [连续性](../../artifacts/runs/08/final-20261209T015440733Z/continuity/continuity.json) |
| 08-09 | 构建、自动化、真实浏览器、Rupture 视觉与联合回归通过；文章、导航、动效及受保护文件无意外变化 | PASS | 36 项 Node 测试、双主题 130 布局、725 个站内引用、2,747 个响应均通过。20 张 Rupture 冻结图逐张 SHA-256 相同，12 组启动序列通过。[视觉/命令证据](../../artifacts/08/verification.json) |
| 08-10 | 正式发布清单、路径白名单、资源及隐私隔离完整；无原图/证据/任务泄漏、无私自部署 | PASS | 57 个构建文件，新增四个图标和一个模块，现有产物只改 15 份 HTML 与 Rupture 入口。联验本地 404 为 0。[发布清单和哈希](../../artifacts/08/publication.json) |
| 08-11 | 维护者对实际浏览器图标视觉及标签页交互进行最终确认（见下） | PASS | 2026-12-09 维护者确认已完成审阅并接受本任务卡结项。[审阅与验收证据](../../artifacts/08/README.md) |
| 08-12 | 同卡回写实际实现、修改路径、命令、缺陷及证据；README/索引一致、diff 检查通过 | PASS | 本卡、根 README、任务和证据索引已更新，`git diff --check` 退出 0。[证据索引](../../artifacts/08/README.md) |

08-11 是实际集成结果审阅，不是重新讨论设计。维护者已经批准 SVG 设计和三条文案，不需要再征询设计方案；但源图获批不能替代真实 16px 标签栏和交互验收。提供可供审阅的本地构建、图标对照、返回时序及复测步骤。若维护者尚未确认，保持 `IN_PROGRESS`，标明等待审阅的具体项目，不提前归档。若浏览器或关键验收缺失，记录 `NOT RUN`，按任务规则保留活动卡；补测通过后再结项。

## 8. 文档收尾与归档

- 在 `tasks/README.md` 增补本阶段活动卡与当前正式主题状态；结项后更新为实际归档链接。更新根 `README.md`、`artifacts/README.md` 及必要的现行索引，记录 favicon 与观察者状态行为和证据；不得改写历史结项事实，不能把仍待实施的 404/Pages 部署标为完成。
- 每一项强制要求均要有真实验收；如有 `FAIL`、阻断性 `NOT RUN`、待维护者审阅、风险或缺陷，写入以下记录，保持 `IN_PROGRESS` 或 `BLOCKED`。不得为过关降低要求、改写旧快照、删除测试或把本卡按失败实验随意归档。
- 全部阻断项通过、维护者确认且回写完成后，将本卡状态改为 `COMPLETED`，移动同一文件到 `tasks/archived_tasks/08_RUPTURE_FAVICON_AND_TAB_VISIBILITY.md`；校正文件内及现行索引的相对链接，复查 `git diff --check`。不复制成多份 final 版本。
- 最终向维护者报告实际改动、文件路径、测试及证据、遗留问题、审阅和归档状态。只报告真实 Git 工作树状态；本卡未授权 commit/push/deploy。

## 9. 执行记录（Codex 在本文件持续回写）

### 9.1 开工环境与基线

- 开工日期为 2026-12-09（Australia/Brisbane），Windows 11 Home China、Chrome 158.0.8127.108、Node 26.13.1、npm 11.20.0、Hexo 8.1.2。
- 源分支 `main` 的 HEAD 为 `afdac5d00e5575ac74d927e5aad3efdfb69231c6`。开工时只有维护者 SVG 和本活动卡未跟踪。[开工路径与哈希](../../artifacts/runs/08/opening-20261209T014456837Z/opening.json)
- `art_resources/rupture/originals/v3-Brand_Identity/rupture-favicon.svg` 实测 1244 bytes，SHA-256 为 `00fbb58d90d200d2c13d76c948dc744b84222ddfe0085b79aa8f9429dd38ba06`，与参考完全一致。
- 基线 clean/build 退出 0。旧 verifier 验证 Glass 后因新增 SVG 尚未登记而退出 1，报 Rupture 原图库存不符。真实正文在 Rupture、无 JS 和 Console Glass 中均使用紫底图标和原文章标题。[命令退出码](../../artifacts/runs/08/opening-20261209T014456837Z/results.txt) · [浏览器基线](../../artifacts/runs/08/opening-20261209T014456837Z/browser-opening.json)
- 允许变更为四件正式图标、Rupture 主题入口和专用模块、共享 head 和主题挂载器、资产清单/校验工具、验证脚本及相关索引。旧 Rupture 30 张页面实拍和 12 组启动时序使用独立目录保存。[开工发布目录](../../artifacts/runs/08/opening-20261209T014456837Z/public/) · [Rupture 基线实拍](../../artifacts/runs/08/opening-20261209T014456837Z/rupture/rupture-visual/visual.json)

### 9.2 实施记录

| 事项 | 实际修改文件 / 实现方式 | 结果 / 证据 |
| --- | --- | --- |
| 母版登记、衍生件生成 | 保留 V3 原件。Chrome Canvas 栅格化 16/32/48 像素，ICO 写入三帧 PNG。正式 SVG 按字节复制。Git 属性保留母版及正式 SVG 的原始字节，发布目录纳入四个必需件 | [生成器](../../art_resources/rupture/render-favicon.cjs) · [生成报告](../../artifacts/runs/08/assets-20261209T014921038Z/asset-verification.json) |
| SVG/PNG/ICO verifier 及反例 | 继续使用版本 1 清单。复用锁定的 Saxes 6.0.0 解析 XML、PNG 解码器核对 RGBA，解析 ICO 头、帧偏移和 PNG 帧及哈希 | [格式校验](../../art_resources/favicon-formats.cjs) · [隔离夹具](../../hexo-core/tests/rupture-favicon.test.cjs) |
| Head、favicon 与主题回退 | 用 `url_for` 输出 ICO、16/32 PNG、最后声明 SVG。Glass 挂载成功时，活动链接集合换为开工旧图标。加载失败走默认 Rupture 图标 | [Head](../../hexo-core/themes/nobody-lab/layout/layout.ejs) · [主题加载器](../../hexo-core/themes/nobody-lab/layout/shared/theme-loader.ejs) |
| 标题状态机与生命周期 | Rupture 入口在目录提前返回前启用专用模块。仅原生 visibilityState 控制状态，单次 3000 ms 计时，使用代际标识、pagehide/pageshow 与 BFCache 时间恢复 | [标题模块](../../hexo-core/themes/nobody-lab/source/rupture/tab-identity.js) · [边界用例](../../hexo-core/tests/rupture-tab-state.test.cjs) |
| 发布、业务、视觉、SEO 回归 | 发布白名单准确纳入四条图标路径、核对清单与 credits。Glass 启动期间允许浏览器解析这四条静态默认图标。实际运行不加载非活动主题的脚本、样式与场景 | [联合测试](../../hexo-core/tests/theme-acceptance.cjs) · [真实标签专项](../../hexo-core/tests/rupture-tab-identity.cjs) |
| 文档与索引更新 | 更新校验状态、资源来源及复验命令，保留 06E 与 07G-A 原事实 | [资源索引](../../art_resources/rupture/README.md) · [审阅入口](../../artifacts/08/README.md) |

### 9.3 测试命令和真实结果

| 执行时间 | 命令 / 测试用例 | 退出码 / PASS、FAIL 或 NOT RUN | 证据路径 / 说明 |
| --- | --- | --- | --- |
| 2026-12-09 | `npm.cmd --prefix hexo-core run clean`、`run build`、`test`、`node art_resources/verify.cjs` | 0 / 0 / 0 / 0 | [退出码](../../artifacts/runs/08/final-20261209T015440733Z/results.txt) |
| 2026-12-09 | `npm.cmd --prefix hexo-core run test:browser`、`run test:rupture-visual`、`run test:glass-continuity` | 0 / 0 / 0 | [基础及视觉回归](../../artifacts/runs/08/final-20261209T015440733Z/browser-results.txt) |
| 2026-12-09 | `npm.cmd --prefix hexo-core run test:acceptance` | 0，首轮 1 后复跑 | [联合验收](../../artifacts/runs/08/joint-20261209T015952529Z/acceptance.log) |
| 2026-12-09 | `npm.cmd --prefix hexo-core run test:rupture-tab-identity -- <证据目录> <开工 public> --headless` | 0 | 原生标签页 API，T01–T14 完整页类及功能，桌面窗口动作另用可见 Chrome。[退出码](../../artifacts/runs/08/browser-20261209T020525807Z/results.txt) · [可见窗口记录](../../artifacts/runs/08/browser-20261209T020318182Z/tab/tab-states.json) |
| 2026-12-09 | `node artifacts/tmp/outline-06e.cjs <目录报告>` | 0 | 联合组合脚本计时 264 ms，独立目录键鼠复验五次最高 16 ms。[复测](../../artifacts/runs/08/joint-20261209T015952529Z/outline.json) |
| 2026-12-09 | `git -c core.safecrlf=false diff --check` | 0 | 履约文件及完整发布清单见 [保护报告](../../artifacts/08/publication.json) |

将实际结果同时回写第 7 节各阻断项；记录时间线实测值、平台覆盖范围和无法验证的场景。

### 9.4 未完成事项 / 缺陷 / 偏差 / 维护者确认

- 原 SVG、颜色、几何和文案均按冻结要求实施。16 像素未切角处最外角为抗锯齿半透明，alpha 实测 24，两个实际切角 alpha 为 0。ICO 包含建议的三帧。四件图标均通过 Hexo 发布。
- 首轮联合验收因隐藏 Glass 启动前读取默认静态 favicon 触发旧资源隔离断言。将兼容范围限定为四条静态图标 URL 后复跑通过。可见 Chrome 受桌面窗口遮挡时偶发首屏启动为后台，已保留完整日志。可见窗口成功实测真实失焦、最小化、BFCache 和返回时序。完整流程采用 Chrome 无窗口模式的原生多标签选择复测。重复事件测量使用原生事件时间戳，存储拒绝用例后更换文档以清理夹具。
- 当前环境无独立移动设备应用切换和原生标签栏截图能力，两项记录 NOT RUN。提供 1:1 及放大像素报告、DPR 2 解码和可见 Chrome 实测。Rupture 运行态统一标题可能被执行 JS 的爬虫、历史记录或书签读取。真实公网 INP 留待发布。
- 2026-12-09（Australia/Brisbane），维护者确认「维护者已审阅，接受此任务卡完成」，08-11 通过，并授权将结项归档提交到 GitHub 源码仓库。[本地审阅步骤与预览](../../artifacts/08/README.md)
- 最终发布构建为 57 个文件，新增 5 个、修改 16 个、删除 0 个。正式部署仍属后续阶段。[完整发布清单](../../artifacts/08/publication.json)
- 08-01 至 08-12 全部通过。本卡由活动目录移入 `tasks/archived_tasks/`，现行索引同步更新。原始运行和发布审计保留实施时记录。

**结项结论：`COMPLETED`。维护者已接受实际集成结果，本卡已归档。**
