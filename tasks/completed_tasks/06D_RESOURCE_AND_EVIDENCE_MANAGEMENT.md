# 06D · Resource and Evidence Management

- 状态为 `COMPLETED`
- 阶段为 Stage 2.5 — 独立 UI 重设计 / D：仓库、资源与证据管理
- 前置任务 `06A_DUAL_THEME_ARCHITECTURE_REFACTORING.md`、`06B_RUPTURE_VISUAL_DESIGN_AND_IMPLEMENTATION.md`、`06C_RUPTURE_INTEGRATED_ACCEPTANCE.md` 已归档

后续：[已归档的 06E](06E_RUPTURE_VISUAL_REINFORCEMENT.md)

## 1. 目标、边界与执行原则

本任务统一项目的候选资源、正式资源、任务实施记录、精选证据、完整运行产物及 Git 跟踪策略；对现有文件实际迁移整理，完成整理正确性和网站行为一致性的双重验收。本任务是一次工程治理，不是视觉改版。06A–06C 作为第一版架构、实现及验收历史保留，不重新宣布其过去的测试结果，不提前实施 06E。

先读根 README、`tasks/README.md`、06A–06C 及 Task 01–05 中相关约束，检查实际工作树、HEAD、未提交/未跟踪文件、现有 Git 索引、根及嵌套 ignore、测试脚本和本地资源。本文以 Task 06C 后的快照为参考，实际执行以当前仓库为准；不得覆盖维护者新增工作。`MUST` 为阻断要求；`SHOULD` 为默认方向，偏离须说明；`MAY` 为自主实现。不得擅自提交、push、部署、改写 Git 历史、清除未跟踪文件或使用破坏性命令；维护者确认候选原图应提交 GitHub，意味着其应作为正常 Git 跟踪内容准备好，不意味着授权本任务自行向远端推送。

**必须保持：** 同一 Hexo 核心、同址双模板、默认 rupture、现有 glass 暗色迁移版、取消亮暗模式、`nobody-lab-ui` 及旧偏好迁移、现有开发切换入口、真实文章/技能/项目/路由、现有发布资源及视觉行为。不要调整生产 URL、SEO、部署配置、404、正式主题切换、glass 设计或彩蛋。

## 2. 当前基线与问题线索

Task 06C 后快照可见：

- 根 `.gitignore` 整体忽略 `/art_resources/rupture/`，对 `artifacts/` 使用逐任务、逐文件否定规则；根文件还全局忽略压缩包、锁文件（对 Hexo npm 锁文件例外）、若干与博客无关的安装包类型。`hexo-core/.gitignore` 单独忽略 `db.json`、`node_modules/`、`public/`、`.deploy*/`、`_multiconfig.yml` 等。
- `artifacts/06A/final/` 有 `glass-startup.json`、`original-assets.json`、`routes.json`、`rupture-startup.json`；`artifacts/06B/asset-optimization.json`；`artifacts/06C/` 有 `functional.json`、`outline-interactions.json`、`performance.json`、`protection.json`、`publication.json`，以及 `pages/rupture-home-1440.png`、`pages/rupture-home-390.png`。
- `hexo-core/tests/theme-acceptance.cjs` 默认写入 `artifacts/runs/06C`，支持 `THEME_EVIDENCE`；根 README 仍描述原图为维护者本地保存，部分历史记录引用未跟踪的完整截图或本机证据。
- `hexo-core/themes/nobody-lab/ASSET_CREDITS.md` 记录 6 张原图生成 8 个 WebP 发布件，另 21 张未采用；当前源码快照未包含候选原图。两批维护者提供的 ZIP 共 27 张，须在实际工作区核对来源，不能依据文件名或历史记录假装原图已经存在。
- 06C 已有真实构建和全量验收入口。仓库源码 MIT，文章及内容根 README 声明 CC BY-NC-SA 4.0；候选原图的独立许可、权利及再授权范围在现有 ASSET_CREDITS 中未另行声明。公开 Git 跟踪不自动意味着采用代码许可证。

## 3. 整理前基线（必须在移动文件前完成）

1. 记录日期/时区、系统、Node/npm/Hexo、Chrome/Edge、实际命令、HEAD、工作树、锁文件、原有缺陷。记录 `git status --short --untracked-files=all`、`git ls-files`、`git check-ignore -v`（必要时 `--no-index`）、现有目录及文件清单。检查忽略文件，不输出敏感内容。
2. 为原始文章、历史设计备份、共享数据、候选原图（能访问时）、已发布资源、已归档任务及已有证据生成 SHA-256、字节数和相对路径清单。保留可核对的迁移前记录。对已有本地未归档证据先清点，再决定分类；不能直接删除。
3. 在 `hexo-core/` 用锁文件安装所需依赖（缺依赖时 `npm ci`），运行 `npm run clean`、`npm run build`、`npm test`、`npm run test:browser`、`npm run test:acceptance`，运行 `git diff --check`。Windows 可使用 `npm.cmd`，`CHROME_BIN` 按原测试约定。记录退出码和环境。用 `THEME_EVIDENCE` 将此次完整报告写入独立的基线 run，避免覆盖 06C 历史证据。
4. 保存真实 `public/` 文件清单、路径与内容哈希、实际 HTML 路由、站内链接/锚点、两主题实际活动 DOM 的语义数据和关键样式、真实网络请求、代表页面截图与性能结果。基线至少覆盖五类页面 × 两主题 × 1440×900 与 390×844；全路由和视口覆盖依 06C。禁用 JS、reduced motion、主题偏好、空分类与子路径等沿用现有测试。截图记录浏览器、DPR、视口、滚动、状态、字体及动画采样条件，供可重复对比。
5. 基线失败必须保留证据并明确是已有缺陷还是环境问题；不把旧 PASS 当成本次 PASS，不擅自降低要求。若关键基线不能获取，标记阻塞，不继续宣称整理前后等价。缺失原图可先整理其他部分，但原图跟踪验收仍不可通过。

## 4. 统一目标目录与职责

推荐目标结构（不存在的主题/批次可暂用 README 说明，无需制造空文件或虚构资料）：

```text
nobody-blog-source/
├── README.md / LICENSE / .gitignore
├── archives/QT/                         # 原始文章，跟踪
├── _design_backup/                      # 历史设计，跟踪
├── art_resources/                       # 开发用美术候选库，非发布目录
│   ├── README.md
│   ├── rupture/
│   │   ├── README.md
│   │   ├── manifest.yml
│   │   ├── prompts/
│   │   └── originals/
│   │       ├── v1-Classical_Corruption/
│   │       └── v2-Digital_Environment/
│   └── glass/                           # 同样规范，等待以后实际资源
├── artifacts/
│   ├── README.md
│   ├── 06A/ ... 06E/                    # 持久化精选证据，跟踪
│   ├── runs/<task-id>/<run-id>/         # 完整运行产物，忽略
│   └── tmp/                             # 临时加工，忽略
├── tasks/
│   ├── README.md
│   └── completed_tasks/
└── hexo-core/
    ├── source/                          # 唯一真实内容源
    ├── tests/                           # 可重复测试代码，跟踪
    └── themes/nobody-lab/
        ├── ASSET_CREDITS.md              # 发布资源权属及转换关系
        ├── layout/{shared,glass,rupture}/
        └── source/{core,glass,rupture}/  # 主题运行时；正式 assets 在各主题内
```

### 4.1 Git 跟踪矩阵（MUST）

| 对象 | Git | Hexo 网站发布 |
| --- | --- | --- |
| 候选原始图片（全部真实批次） | 跟踪 | 否 |
| 提示词、资源 README、manifest | 跟踪 | 否 |
| 正式使用的优化美术、必要运行时资源 | 跟踪 | 是，按主题隔离加载 |
| 原始文章、历史设计、任务文件、测试代码 | 跟踪 | 否（正式文章源按原有规则生成） |
| 精选证据、可公开的复现说明、验收摘要 | 跟踪 | 否 |
| 完整运行日志/截图/trace/临时加工件 | 忽略 | 否 |
| 依赖锁文件 | 跟踪 | 否 |
| node_modules、public、数据库、部署缓存 | 忽略 | 仅 public 是构建发布产物，不提交源仓库 |
| 密钥、私人日志、环境本地配置 | 忽略且不得公开 | 否 |

源仓库公开与站点发布是两个不同边界。原图可以随源码仓库公开，但不能因此被复制进 `public/` 或浏览器请求。不要误删正式 `/archives/` 路由。

## 5. 美术资源整理与不可变规则

- MUST 将现有 V1（10 张）和 V2（17 张）原始图片及以后新增的候选原图纳入 Git；原始文件按批次移入 `originals/`，保留原始文件名和字节内容，不强制重命名。若维护者实际已增删候选，记录差异和授权，不能机械强制总数。两批原图约 50.7 MiB，仅为已知基线。ZIP 本身不是原图的第二份必要跟踪副本；按实际情况保留于本地导入工作区，避免重复提交。
- **原图只增删，不覆盖编辑。** 优化、裁切、抠图、变色、缩放、修复 Alpha 等必须生成独立衍生文件，不得就地改写原图。新生成版本用新名称或批次；删除原图须有维护者确认、引用检查与记录，不能因为没有采用就删。Git 删除并不能移除历史对象，不用改写历史规避这一原则。
- 从现有本地路径或维护者提供的 `blog-nobody_lab-art_resources-v1.zip`、`v2-Digital_Environment.zip` 导入；检查压缩包路径安全、文件数量、解码、哈希与重复冲突。若资源找不到，请列明缺失文件/批次和需要的输入，阻断相关验收；不从网络找相似图片冒充、不让 AI 重生成同名文件。
- 为候选库建立 `manifest.yml`，至少记录稳定 ID、批次、相对路径、SHA-256、字节、格式、尺寸、Alpha（必要时区分真实透明像素与仅存在通道）、来源、生成/导入信息、权属/许可状态、提示词路径（若已知）、采用状态及衍生资源引用。未知字段明确写 unknown/未提供，禁止编造原始提示词或生成时间。统一路径基准并记录。历史候选删除可保留 tombstone/变更记录。提供可重复的索引生成或校验方式，检查重复 ID、路径越界、哈希不一致和悬空引用。
- `prompts/` 存放能获取且允许公开的实际提示词，按批次记录，保留其原始文本；只能找回部分就标明部分，不把从图片反推的描述当作实际提示词。新增生成需求按同一规范保存。README 说明导入/新增/授权删除/加工流程及 Git 体积成本。
- `ASSET_CREDITS.md` 继续作为实际发布资源清单；关联 manifest ID/原图新路径、发布路径、处理方式、尺寸、格式、字节、Alpha、用途及权属。06D 不改变 8 个现有 WebP 的内容或运行时 URL；核对现有引用全部有效。若整理确实需要改内部路径，必须有理由、映射和行为等价证明，优先不改运行时目录。
- 公开前检查图像及提示词是否含隐私、EXIF/文本元数据、未经授权第三方材料或敏感信息。已确认需清理的原图不能直接覆盖，应阻断公开并由维护者决定另存安全版本/移除原件。记录维护者已同意本项目公开候选图，但不自动授予第三方再利用权限；现有许可声明保持，明确原图独立许可未声明或待确认，不将 AI 生成等同独占版权或自动 MIT。确有公开授权疑问须报告。不得擅自修改根许可证。
- 检查单文件大小、总增量、重复数据和未来 Git 历史膨胀；本任务默认正常 Git 跟踪 PNG，不擅自采用 Git LFS 或重写历史。遇平台限制/超大文件，记录并请求维护者决定。

## 6. 实施记录与证据制度

### 6.1 权威记录

同一任务 Markdown 是任务要求、实施步骤、修改文件、实际命令/环境、缺陷、测试结果、维护者决定与延期事项的权威来源，不能只在聊天汇报。任务完成后移动原文件至 `tasks/completed_tasks/`，证据不随任务归档而移动；文档使用仓库根相对路径或实际可解析的相对链接。避免多份重复工作总结。更新根 README、`tasks/README.md`、`art_resources/README.md`、各主题资源说明、`artifacts/README.md`；统一阶段状态、命名、路径和测试命令。

### 6.2 精选与完整证据

```text
artifacts/06D/
├── README.md                   # run ID、证据索引、环境、结论、复现及可用性
├── migration-map.json          # 旧/新路径、哈希、是否实际存在、处理方式
├── inventory-before.json
├── inventory-after.json
├── ignore-audit.json
├── acceptance.json
├── publication-diff.json
└── screenshots/               # 代表性前后对照，或指向可用精选证据
artifacts/runs/06D/<run-id>/
├── logs/
├── screenshots/
├── filmstrip/
├── network/
└── reports/
```

这是建议文件名，可按现有测试产物合理调整，但两类目录职责不可混淆。每次 run 有唯一 ID、时间、版本/工作树标识、阶段 baseline/final、命令与退出码，不覆盖旧 run。精选证据须有真实、可审阅、体积合理的摘要及必要截图；不提交全部录屏、trace、原始日志和调试产物。完整证据即使被忽略也应记录具体位置、复现命令、是否能随仓库交付；不得以不存在的路径宣称已交付。精选证据不得包含 secrets、机器个人路径或不必要的个人信息；脱敏版本标明处理，不篡改测量。

### 6.3 历史证据二次整理（MUST）

- 清点现有 06A/06B/06C 精选 JSON、截图、本地存在的历史运行产物及历史任务引用。按职责归类。已有 `artifacts/<task-id>/final/`、`pages/` 可以保留以减少断链，不强制机械重命名；如决定迁移，记录逐文件旧新路径和前后哈希，修复仓库内可解析的引用，历史记录追加迁移说明，不覆写原始结论。
- 历史任务已归档，不修改其原始验收状态、测量数值、时间和证据内容。只允许最小的路径修复/追加可用性说明，记录改动。对原来仅在临时目录、已遗失或无法获取的证据标明“历史记录引用，当前不可用”；不重新生成冒充旧证据，不把本轮测试结果混入历史 run。
- `THEME_EVIDENCE` 及当前测试工具保持向后可用。默认完整输出改为符合 `artifacts/runs/<task-id>/<run-id>/` 的非覆盖式路径，若仍保留既有默认入口，应有兼容且不会覆盖历史的实现。显式路径参数不能意外写到正式发布目录/覆盖精选证据；检查并记录实际输出位置。必要时增加轻量管理工具/说明，不引入无关依赖。

## 7. .gitignore 整理与实际 Git 验证

按职责而非逐任务文件名定义规则。根规则负责跨项目的本地/临时/隐私项，`hexo-core/.gitignore` 负责 Hexo 工作产物，避免重复和冲突。候选示例（根据现有有效配置完善，不机械覆盖）：

```gitignore
# Root: generated runs, not selected evidence
/artifacts/runs/
/artifacts/tmp/
# Local environment and editor / OS metadata
.env
.env.*
!.env.example
.vscode/
.history/
.ai/
.ai-assistant/
.DS_Store
Thumbs.db
Desktop.ini
*.swp
*.tmp
*.temp
```

Hexo 子目录保留有依据的 `node_modules/`、`public/`、`db.json`、`.deploy*/`、`_multiconfig.yml` 等。日志优先按完整运行目录隔离，若保留全局 `*.log`，必须确保合法精选证据可跟踪（例如选择脱敏 `.txt` 或有明确窄范围例外）。检查其他忽略规则是否仍有实际用途。移除 `/art_resources/rupture/`、任何忽略候选原图的规则、`/artifacts/*` 大量逐文件白名单、全局忽略 `package-lock.json`/`yarn.lock` 等不必要的规则；不因扩展名一概忽略合法 ZIP、图片或文档。`*.zip` 等是否保留窄路径规则，以实际导入缓存用途决定。环境模板不得含真实密钥。不要把 Git ignore 当作权限控制或清理机制。

实际验证：用 `git check-ignore -v --no-index` 与 `git ls-files` 区分规则命中和已有跟踪状态；使用实际文件或安全临时探针验证至少候选 PNG、prompt、manifest、新任务精选 PNG/JSON、依赖锁、运行时 WebP、已归档任务均不忽略；`artifacts/runs`、`tmp`、依赖、public、db、密钥本地文件均忽略。模拟未来 glass 与新任务 ID，不添加逐任务白名单即可工作。检查现有跟踪但应忽略的文件，ignore 不会自动停止跟踪；如需调整索引，先列清单、保护工作区并明确范围，不批量 `git rm --cached .`。确认原图和应公开证据全部可正常加入索引；如果不允许改变索引，则用临时隔离索引/仓库验证并提供精确待跟踪清单，不声称已经提交。最终审查 `git status`、`git diff --check`、staged/unstaged 边界和待添加文件，不擅自提交或推送。

## 8. 整理后二次验收：整理正确性与站点等价性

### 8.1 文件与仓库

逐文件核对迁移映射、清点总数及哈希：原图、文章、设计备份、历史证据、原运行时 WebP 原则上字节不变；对有理由变更的文档/索引区分标记，不能将缺失文件或重复副本掩盖成整理完成。无悬空资源索引、失效本地引用、意外忽略或根目录混入运行产物。校验所有原图候选都纳入应跟踪清单且无重复无关 ZIP。精选证据在干净检出场景可读；历史不可获取证据如实标记。检查公开源仓库与 `public/` 两个范围的隐私及许可，不发布原图、任务、证据或历史原稿。

### 8.2 构建及网站前后等价

整理结束后按第 3 节相同环境和命令重新 `clean/build/test/test:browser/test:acceptance`、`git diff --check`，使用独立 final run。通过真实 HTTP 访问站点；不以静态构建成功代替浏览器回归。对 `public/` 文件清单、路由、哈希做前后差异。理想情况下发布产物完全一致；若存在时间戳/非确定性构建等差异，必须定位具体字段及原因，并验证语义与实际表现完全等价，不忽略整类 HTML/JS/CSS 差异。06D 不允许借整理修改视觉或功能，意外差异先修复。

- 两主题所有真实路由、真实活动 DOM 内容、同址选择、单一活动 root、偏好/旧值迁移、故障回退、首屏无闪烁、非活动主题资源隔离、无 JS rupture、系统明暗不改变外观、原有交互与 responsive 矩阵保持。覆盖六篇 Qt、技能拓扑、InputFlow 三分类与链接、0/1/13 fixture、子路径等原有测试；新真实内容以维护者确认基线为准。
- 对比相同条件五类代表页面 × 两主题 × 1440/390 的实际截图；冻结或匹配动态采样、字体及滚动状态，使用图像差异和人工核对；动态噪点差异须有具体解释，不武断要求随机动画逐像素相同，不用主观“差不多”代替核对。补测断点、320/1920、锚点、代码块、鼠标/触控/键盘、焦点命中、reduced motion。无意外几何/色彩/背景/交互变化。
- 对比请求与传输体积、浏览器异常、站内 404、构建内容边界；性能沿用 06C 协议和阈值（移动 LCP 中位数 ≤2.5s、CLS ≤0.1、首屏艺术实际传输 ≤1,000,000 B），分析测量波动及回归，保留每次样本。真实用户 INP 仍延期，不捏造。不得通过删除功能/降低验收标准取得 PASS。
- 在隔离干净工作区（临时仓库/文件清单，不干扰主工作树）用拟跟踪的项目内容和锁文件构建验证；额外模拟不带候选原图/历史证据/完整运行产物的构建，证明正式资源自包含且正常。候选库跟踪是源仓库政策，不是运行时依赖。说明隔离环境及依赖可用性，不能把未执行写为成功。

## 9. 阻断性验收表

`PASS` 必须有实际命令、结果和可定位证据；`FAIL` 为已测未达标；`NOT RUN` 为未测/证据不足。所有项初始 NOT RUN。P0（泄露、数据损失、构建失败）/P1（关键回归、归类/跟踪不正确）必须修复并复验；不以 P2 标记规避任何阻断项。

| ID | 验收标准 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 06D-01 | 整理前真实基线、文件哈希、Git 状态、构建及浏览器测试完整 | PASS | `inventory-before.json`、基线 run 的全部命令和输出 |
| 06D-02 | 现有文件按职责完成实际迁移，映射完整，无丢失、无未授权覆盖/删除 | PASS | `migration-map.json` 的 584 项全部逐文件核对 |
| 06D-03 | V1/V2 原图完整（或经确认的增删），哈希一致、正常可跟踪，未来只增删规则明确 | PASS | 按历史 SHA-256 匹配 27/27，实际 Git 索引普通 PNG 27/27 |
| 06D-04 | 资源 manifest、提示词可用性、原图与发布件映射、权属和公开检查完整 | PASS | WPF 解码 27 张并读 Alpha，候选索引、公开检查与验证命令 |
| 06D-05 | 任务/精选/完整证据目录规范落地，历史引用与不可用证据标识真实，运行目录不覆盖 | PASS | 12 份历史精选保留，480 份本地证据移入 legacy，65 张旧截图复制归档，输出路径探针通过 |
| 06D-06 | 根及 Hexo ignore 实际命中/非命中验证通过，未来任务无需逐文件例外；索引审查通过 | PASS | `ignore-audit.json` 的 20 个规则探针、默认路径及显式路径实测 |
| 06D-07 | README 与任务流程更新，路径/命令/阶段一致，历史验收记录保持真实 | PASS | 根、任务、资源和证据说明及 06A–06C 的位置补记 |
| 06D-08 | 整理后 clean/build、全部原有测试入口与 diff check 通过；发布清单及差异有证据 | PASS | 五条 npm 命令和 `git diff --check` 均退出 0，30 件产物字节相同 |
| 06D-09 | 双主题全路由、内容、功能、偏好、资源隔离及响应式无回归 | PASS | 15 路由、120 组布局、591 个站内引用，夹具回归及联合验收均通过 |
| 06D-10 | 两主题代表页面前后截图对照，视觉及交互保持原有基线 | PASS | 五类页面各覆盖桌面、手机和双主题。受控 20 组像素差均为零 |
| 06D-11 | 性能及可访问性沿用 06C 要求，差异/波动有解释，无新增异常 | PASS | 手机 LCP P50 1172–1752 ms，最大 CLS 0.00948。两次首屏美术传输相同。对比度、命中和独立目录操作复验通过 |
| 06D-12 | 拟跟踪干净工作区及无候选/证据构建验证，公开源码及网站边界正确 | PASS | 隔离 Git 跟踪验证，锁文件离线 `npm ci`，两种隔离构建均与真实基线 30 件逐字节一致 |

## 10. 执行记录（Codex 回填，不得预填 PASS）

- 2026-12-06（Australia/Brisbane），以 `59ca186` 为版本基线，原工作树另有 06D、06E 两份未跟踪任务卡。使用 Windows、Node 26.13.1、npm 11.20.0、Hexo 8.1.2、无头 Chrome 158.0.8127.107。基线 run 为 `baseline-20261205T214718638Z`，最终为 `final-20261205T215356988Z`。UTC 标识与本地日历使用各自时区。[命令、环境和证据索引](../../artifacts/06D/README.md)
- V1 10 张与 V2 17 张原图按原文件名移入 `art_resources/rupture/originals/`。合计 53,111,081 B，最大单图 2,772,559 B，重复哈希 0。WPF 解码 27/27，13 张存在非不透明像素。27 个原图 SHA-256 和历史清单一致，8 个 WebP 字节与 URL 保持。`node art_resources/verify.cjs` 通过。所有原图进入实际本地 Git 索引，索引只暂存候选库及其说明和校验脚本。保留历史证据原字节及引用说明，01 与 03 的已知临时目录当时为无文件。[迁移映射](../../artifacts/06D/migration-map.json)
- 原图可见内容经盘点。PNG 中未检出 EXIF 和普通文本块，27 张带 C2PA 声明。可疑邮箱格式匹配定位为服务签名证书的主体字段及一处二进制误匹配，未检出本机用户路径。维护者已授权候选库随源仓库公开，独立许可及再授权范围保留未声明，原提示词和生成日期未提供。没有修改许可证和出版资源。[候选清单](../../art_resources/rupture/manifest.yml)
- 统一 `.gitignore`、资源说明、证据与任务目录说明。`theme-acceptance.cjs` 通过证据目录助手创建独立 run。路径探针证实可显式选择新目录，不能覆盖既有报告或指向正式发布目录。历史精选保留原路径，完整运行记录移入 `artifacts/runs/<任务号>/legacy/`。[Git 审计](../../artifacts/06D/ignore-audit.json)
- 整理前后的 `npm.cmd run clean`、`npm.cmd run build`、`npm.cmd test`、`npm.cmd run test:browser`、`npm.cmd run test:acceptance` 和 `git diff --check` 均退出 0。受限环境中的首次 Chrome 在 `Page.enable` 超时，本机浏览器复跑后两次均通过。静态均 8/8，浏览器均 783 个响应，联合验收均 1,552 个响应和 0 站内 404。隔离拟跟踪内容运行 `npm.cmd ci --offline --no-audit --no-fund --logs-max=0`、`npm.cmd run build` 成功；仅 Hexo 工程复用同一锁定安装后同样成功。两套隔离输出与真实前后产物均为 15 个 HTML 和 15 个资源，30 件逐字节一致。[发布差异](../../artifacts/06D/publication-diff.json)
- 正常浏览器采样中的 glass 首页字标处于既有入场过渡，宽度取样曾相差 3.06 CSS px。初次静态对照检测到移动浏览器临时滚动条像素和个别控件尚在过渡。保留首次结果，统一滚动条可见性并等待短过渡结束后复验。五类页面双主题桌面和手机的 20 组最终对照像素差为 0，活动 DOM 语义、样式与几何一致。正常回归继续覆盖既有动效和皮肤加载。[验收对照](../../artifacts/06D/acceptance.json) · [首屏截图](../../artifacts/06D/screenshots/home-equivalence.png)
- 移动首屏美术在两次均为 100,448 B，桌面均为 303,768 B。移动 LCP 中位数在四个代表场景均低于 2.5 秒。正文移动样本的 P50 从 784 ms 到 1172 ms，单次冷载及暖缓存读数存在波动，产物、请求和 CLS 一致，目录交互仍为 24 ms。桌面组合目录/滚动脚本的 248 ms 异常值发生在整理前后；拆除自动滚动后，各五次真实鼠标与键盘样本全部命中并关闭目录，Event Timing 可见上限为 32 ms，无长任务。真实用户 INP 延期至上线后。[实验室性能及专项复测](../../artifacts/06D/acceptance.json)
- 12 项阻断全部实测通过，归档 06D，按已验证基线进入 06E。发布与远端工作留在后续阶段。

全部阻断项 PASS 后才能标记 `COMPLETED`，将本文件移动至 `tasks/completed_tasks/`，更新阶段与下一任务引用，交付可审阅的变更及 Git 待跟踪清单。未通过保留在 `tasks/`，使用 `IN_PROGRESS`/`BLOCKED`，不得开始 06E 的视觉修改来掩盖 06D 回归。
