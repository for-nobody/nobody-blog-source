# 07G-A · glass 实验失败结项、隐藏保留与任务归档制度迁移

- 状态：`COMPLETED`
- 阶段：Stage 2.6 / Task 07G 补充结项子卡（不是 Task 08）
- 上级任务：[07G 母卡](./07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md)
- 维护者决定（2026-12-09）：拒绝 glass 当前版本的最终视觉验收，停止本轮视觉重设计，将完整 Task 07 实验以 **`CLOSED — EXPERIMENT FAILED - ARCHIVED`** 结项归档；保留现有 glass 为隐藏的实验 UI，正式生产主题仅为 rupture。
- 本卡成功条件：失败结项与归档迁移实际完成、隐藏 UI 与 rupture 回归通过、真实证据写回并形成一次独立 Git commit。本卡自身的治理工作可以 `COMPLETED`，但绝不等于 Task 07 实验成功。

## 0. 执行契约与范围

1. 开工先读根 `README.md`、`tasks/README.md`、`art_resources/README.md`、`artifacts/README.md`、实际 07A–07G 任务卡、06A–06E 及子卡归档记录、07G 最终审阅与验收记录。核对当前工作树、分支、HEAD、remote、已有未提交及未跟踪文件。先前提供的 2026-12-07 源码快照并非当前工作树；以现场代码和报告为准。
2. 本卡是维护者对原 07G 阻断项作出的明确**失败终止决策**，只覆盖原先“失败不得归档、继续强化”的流程限制，不撤销 07A 的设计基线、不降低原 MUST、不豁免原验收标准。不得通过修改原要求来制造成功结项。
3. 必须保留现有 glass 代码、全部原始设计文档、29 张候选原图及已有衍生件、历史测试结果、截图、动图、性能与技术证据；不得删除、重做或以新视觉替代它们。保护 rupture 06E 基线、真实文章、项目数据、路由、许可、锁文件以及用户工作。只允许为隐藏主题和归档迁移确有必要的最小代码/文档修改。
4. 工作顺序严格为：记录失败与冻结实验 → 确认隐藏 UI/正式主题边界 → 迁移归档制度和全部路径引用 → 完成 07 归档与本卡验收、回写 → **一次独立 Git commit**（按第 7 节处理源仓库同步）。不提前实施后续标签页设计，不创建后续任务卡。
5. 本卡所有新验收初始为 `NOT RUN`。实际测试 `PASS` 才能记通过；不能测试就记录 `NOT RUN` 与原因。保留失败结论，不把治理工作通过冒充 glass 视觉通过。不得私自部署、修改生产 Pages 仓库、强推、改写历史、清除用户修改或提交无关文件。

## 1. Task 07 失败结项（第一步）

### 1.1 已知审阅依据

维护者审阅包 `07G.zip` 的 `README.md` 记载：使用 2026-12-08 真实 Chromium 页面，`07G-12` 需要维护者明确确认视觉，母卡当时仍留在任务根目录；主验收运行标识为 `final-20261208T093012166Z`。审阅内容包含五区域正常/Art-off 桌面手机对照、强化前后、旧 glass 与 06E rupture 基线、光学细节及入场和转场 GIF。

现场须核对 `artifacts/07G/README.md`、`requirements-trace.md`、`visual-review.md`、`acceptance.json`、`performance-summary.json`、`publication-and-protection.json`（以真实存在的路径为准）及关联 `artifacts/runs/07G/` 证据。参考截图 `desktop.png`、`art-off-desktop.png`、`art-off-mobile.png`、`optical-details.png`、`baselines.png`、`before-after.png`；不要凭本卡描述创建虚假的原始证据。未保存或不可复现的证据必须记录缺失范围。

### 1.2 必须写回原 07G 母卡的失败原因

以下是本轮维护者决定的失败结项依据。必须逐项写回原 07G 的执行/维护者审阅/未满足 MUST 记录，并在最终报告给出实际证据路径、涉及 G01–G20 编号、具体观察、影响、已知技术原因与未证实假设。以下为视觉评审，不自动推定每一个底层算法都未实现。

| ID | 失败原因与实际观感 | 涉及原目标（参考映射） |
| --- | --- | --- |
| F01 | 刚性光学玻璃质感未建立。多数程序化几何与 UI 呈低多边形塑料、青灰色实体或描边面片的观感，厚度、透射、表面反射、加工精度及不同材质的视觉差异不够可信。 | G01/G02/G06/G07/G12 |
| F02 | 光学现象没有达到设计需要的可感真实性与复杂性。大量重复的平行彩虹带主导画面，容易被理解为独立叠加装饰，而不是光源、玻璃形状、材质及接收面共同形成的折射、色散、焦散、菲涅耳反射、聚焦/散射。色谱鲜艳不能代替光学因果。 | G02/G04/G05/G08/G11 |
| F03 | 无限光场和超现实空间表达不足。远中近、上下、巨构离屏、悬浮、透视、遮挡、深度和多器件联系未形成统一且有说服力的三维空间；整体更接近二维网页上的玻璃装饰。 | G03/G04/G05/G15 |
| F04 | 大卫原始艺术素材与运行时光效割裂。原素材本身具有较好光学艺术表现，但运行画面的彩虹光带等叠加削弱了雕塑的材质统一性，未达到其与巨型光学装置共同重组光场的目标。 | G05/G14/G15 |
| F05 | 蚀刻技能矩阵偏离标志性设计。基座视觉接近青灰色低多边形板，刻痕、沟槽、精密抛光、局部聚光与透明厚玻璃的特征不足，技能标记与基座未形成有说服力的完整光学器件。 | G07/G10/G12/G13 |
| F06 | 光学组件、复合导航及功能 UI 的视觉语言不成熟。虽然形状不全是圆角矩形，但几何切面本身不等于精密光学艺术；导航与功能组件带有早期游戏界面般的观感，与高质量美术素材及预期光学装置风格不统一。 | G01/G06/G07/G12/G15 |
| F07 | 首页仍有传统左文右图、背景装饰的构图倾向；不同区域虽有结构差异，但独立空间构图、极端尺度、光学排版、视觉重心和实验艺术张力未达到预期。 | G03/G14/G15/G16/G17 |
| F08 | Art-off 对照未证明 UI 自身具备足够可信的玻璃材质、工艺及光学表达。移除美术后，装饰与程序化组件之间的质量落差更明显。 | G01/G02/G07/G12/G20 |
| F09 | 实施过程中的验证没有充分约束最终艺术质量。参数变化、交互轨迹、构建成功、需求覆盖或自动化测试通过，不等于真实浏览器画面达到艺术基线。技术层和最终视觉层之间存在验证缺口；维护者最终视觉验收明确未通过。 | G01–G20 总体验收 / 07G-12 |
| F10 | 当前技术实现路线的视觉能力与目标之间存在落差。原目标要求真实三维几何、复杂曲面、光学链、多次光线传输和局部交互耦合；当前结果无法令人信服地体现这些现象。后续若重新研究，宜先建立独立光学渲染原型并验证玻璃球、棱镜、焦散、多器件链，再考虑网页整合。具体使用何种近似、算法缺陷和性能瓶颈必须核对源码及报告后记录，不可仅凭截图断言。 | G02/G05/G09/G10/G11/G18/G19 |

明确写入：本轮失败主要是**最终视觉效果未达到已确认的设计目标，维护者拒绝视觉验收**，而不是声称所有技术功能均失败。对 07G-12 将旧的等待/`NOT RUN` 状态以追加决策记录更新为 `FAIL`（维护者未通过；保留原测试时间与旧记录）。若机器可读验收文件需要新结项状态，保留真实历史报告并增加最终决策字段或独立结项记录，不篡改原始运行数据。其他条目继续使用真实 `PASS` / `FAIL` / `NOT RUN`，不批量重写。逐项检查原 G01–G20 追踪，区别技术通过与视觉缺口；未核验项如实说明。

### 1.3 最终状态及后续边界

- Task 07 整体（07A–07G 设计实验）与 07G 母卡最终结项标签均为 **`CLOSED — EXPERIMENT FAILED - ARCHIVED`**（精确保留大写、长破折号 `—` 和后续普通连字符 `-`）。这是终止并归档，非成功验收、非 `COMPLETED`、非仍在排队的 `BLOCKED`。
- 07A–07F 如已各自真实通过阶段验收，保留各自原 `COMPLETED` 及技术验收记录；在其归档索引/必要结项附记中明确所属 Task 07 的整体失败标签。若实际存在未完成的 07 子卡，不造成功记录，按维护者本轮终止决策归档为失败终止并写清原因。清点实际所有 07A–07G 与子卡，不漏不重复。
- 禁止继续修补视觉、引入真实物理/光学渲染引擎或发起新的研究项目。本轮保留未来可能独立研究三维光学的记录，但不把它承诺为下一阶段任务，不创建实施文件，不将其作为结项前置条件。
- 原设计基线与美术候选库必须保持可复用。保存当前 HEAD 和实验源代码定位，记录已有 07G 运行与构建版本；不强制新建 tag 或额外分支。

## 2. glass 隐藏 UI 保留（第二步）

### 2.1 正式与隐藏主题的边界

| 项目 | 本轮要求 |
| --- | --- |
| rupture | 唯一正式生产 UI；新访问、无偏好、无 JS、无效偏好及故障回退均以 rupture 为默认；不改变 06E 视觉。 |
| glass | 现有实验 UI 完整保留为隐藏版本，不作为正式可选主题宣传；维持共享 Hexo 内容、同址模板及现有交互。 |
| 进入方式 | 保留浏览器开发者工具 **Console（控制台）** 中 `nobodyLabTheme.set('glass')` 的既有接口；禁止新增正式彩蛋触发方式。 |
| 退出方式 | `nobodyLabTheme.set('rupture')`，恢复正式 UI。保留既有 `get()`（如存在）与显式偏好持久化、同 URL 刷新及返回行为。 |
| 入口 | 不新增公开主题选择器、按钮、菜单、键盘暗号、连续点击字标、隐藏 URL/query、404 彩蛋、入口提示或营销文案；如现场存在正式入口，移除/禁用该入口并做最小回归。 |
| 资源 | 正常 rupture 浏览不请求/预加载或初始化 glass 专属 CSS、JS、光学计算、字体、纹理、图片等；保留隐藏 UI 可使用的正式衍生资源与构建模板。不要把原图、任务及证据发布到站点。 |

开发者工具选择是隐藏入口，不是鉴权或保密机制；静态站点包含的模板与资源可被查看。无需引入访问控制。保留显式选择 glass 的既有有效偏好（刷新/跨页不强制回 rupture），但全新浏览上下文必须默认 rupture。检查旧版本偏好迁移（旧键 `nobody-lab-version`，v2/v3/acid 等，以实际代码为准）：旧迁移机制可能自动进入 glass，必须核对并避免未明确选择隐藏 UI 的旧偏好导致普通访问被导向 glass；记录真实迁移策略及兼容影响。若当前有效 glass 偏好无法区分历史迁移与用户显式选择，不得静默清除所有用户偏好；记录边界。无须新增偏好版本或复杂切换框架。

### 2.2 回归要求

- 对全新存储、刷新、首页与任意内容路由、无 JS、非法偏好、存储受限及主题加载故障验证默认/回退 rupture。
- 真实浏览器 Console 执行 `nobodyLabTheme.set('glass')`，检查当前 URL 保持、glass 实际挂载、首页/关于/归档/正文/项目可用；刷新和跨页保持现有显式选择。再执行 `nobodyLabTheme.set('rupture')`，检查恢复、刷新及继续导航。不可通过删除 glass 资源或禁用接口实现隐藏。
- 验证 rupture 正常活动 DOM 中无公开 glass 切换入口；正常访问记录网络与初始化隔离，保护原来已完成的站点功能。对 06E 保护清单/模板、样式、采用资源哈希以及真实代表页截图检查，不得借本轮修改 rupture 视觉。
- 如果已有实现满足要求，保持代码原样，仅记录实际核验结果；禁止为了制造改动而重构。

## 3. 归档制度迁移（第三步）

### 3.1 目录重命名

将 `tasks/completed_tasks/`（Windows 表达 `tasks\completed_tasks`）统一迁移为 `tasks/archived_tasks/`。新目录用于所有正式终止的历史任务，包括通过验收及维护者批准的失败实验，不是成功的同义词。

- 迁移前记录两目录存在状态、文件路径、数量、相关 Git 跟踪状态；若目标已存在，逐文件核对冲突，不覆盖不同内容，不删除重复历史来掩盖冲突。
- 优先使用可追踪的 `git mv tasks/completed_tasks tasks/archived_tasks`（适用于目标不存在且当前状态允许的情况），否则安全逐文件移动；保留文件名、证据和原始任务要求。最终不保留旧目录、兼容软链接或两份活动卡。空目录 `.gitkeep` 如需要沿用现有规范。
- 所有旧成功任务继续 `COMPLETED`，不能因目录改名变成失败任务；已有 06E 子卡同样保留。新制度不允许任意失败/未执行任务自动归档，只有维护者明确批准结束的实验可走失败归档。

### 3.2 `tasks/README.md` 强制修订

必须更新目录树、目录约定、任务状态表、执行流程、归档条件、命令示例、路径链接、当前阶段边界、证据规则，以及本次制度迁移记录。保留未被本轮改变的原规范。采用以下状态语义：

| 状态 | 含义 | 位置 |
| --- | --- | --- |
| `TODO` | 已制定、未开始 | `tasks/` |
| `IN_PROGRESS` | 实施、复验或等待维护者审阅 | `tasks/` |
| `BLOCKED` | 仍计划继续但存在阻塞 | `tasks/` |
| `COMPLETED` | 全部阻断项通过并有真实记录，维护者确认项已通过（如适用） | `tasks/archived_tasks/` |
| `CLOSED — EXPERIMENT FAILED - ARCHIVED` | 实验未达到原验收目标，由维护者明确决定结束；保留失败、未执行项、证据和复盘，不代表成功，不再自动推进 | `tasks/archived_tasks/` |

成功归档仍要求所有阻断验收通过；普通 `FAIL` 或 `NOT RUN` 不能自动触发失败归档。失败归档必须记录维护者决策、日期、原目标、实际缺口、技术/视觉结果、证据位置、保留资产与后续边界。不要新增多套相近的失败标签；如果现有工具需要机器字段，可使用稳定键（如 `experiment_failed_archived`），但须与上述人类可读精确标签一一映射，禁止替代或误判为成功。没有实际机器需求不必新增状态工具。

README 阶段索引必须将 07A–07G 的新归档路径列齐，明确 07 整体失败、07G 最终视觉 `FAIL`，原阶段成功记录与结项子卡的含义；记录 rupture 为正式生产主题、glass 为开发者控制台隐藏 UI、正式主题切换与彩蛋入口取消当前规划，原其他尚未执行事项仍按真实状态保留。写入本次目录改名与新增状态的日期、理由、旧→新路径、引用迁移范围、历史证据例外和本卡链接。

### 3.3 全仓路径引用和旧规则审计

必须检查**整个当前仓库**，而非仅 `tasks/README.md`。范围至少包括根 README、各活动卡与历史卡、`art_resources/`、`artifacts/` 精选报告/索引及机器可读状态、脚本/测试/构建配置/发布白名单/ignore、CI 配置和 Markdown 链接；检查正斜杠、反斜杠、JSON 转义、相对路径 `./completed_tasks/`、仅目录名 `completed_tasks`、大小写及 URL 编码等表达形式。不要盲目对二进制、第三方依赖、Git 对象库或构建产物替换。

示例（按现场环境调整）：

```sh
git grep -n -i -I completed_tasks -- .
# 如需检查未跟踪的有效项目文件，再使用 rg，或 PowerShell 等价搜索。
rg -n -i --hidden 'completed_tasks' -g '!.git/**' -g '!**/node_modules/**' -g '!**/public/**' .
```

所有**现行依赖、可点击链接、脚本扫描路径、归档操作示例、规则引用**必须改为 `archived_tasks`，并按文件所在位置重新解析相对链接和锚点。历史卡中作为今后执行指令的旧路径须更新；已发生的命令、原始测试记录、旧路径快照/哈希/清单等不可伪造为当时就使用新路径。对不可改写的历史事实保留原文，并在索引、迁移说明或相邻附记提供新路径对应关系。搜索结果若还有 `completed_tasks`，逐条分类：历史事实/迁移说明/本卡旧路径要求，或仍需修复的有效依赖；最终**有效旧依赖为零**。不要求历史词面出现次数为零。若原证据哈希受文档链接更新影响，保留旧快照、另记新哈希，不覆盖原值。

早期快照中已知引用位置（非完整清单，以现场搜索为准）：根 README、`tasks/README.md`、01–06E 历史任务、`artifacts/06D/{ignore-audit,inventory-before}.json`、`artifacts/06E-A/README.md`、`06E-B/README.md`、`06E-B/home-revision/README.md`、`06E-C/README.md`、`06E/README.md`、`06E/closeout.json`。特别检查新近 07A–07G 中的归档前置、执行契约和成功归档限制。对原限制增加新制度的追溯说明，不把原实验要求改成已经满足。修复现行路径解析，不随意改写过去事实。

## 4. 结项落盘与文档一致性（第四步）

1. 原 07G 母卡增加维护者决策、F01–F10 复盘、实际测试与视觉验收分别记录、最终失败标签、证据链接、冻结版本定位、隐藏入口和未来边界；归档至新目录。若历史报告为不可变运行证据，另新增最终结项说明或更新其可变索引，明确报告是何时何种结论。
2. 更新根 `README.md` 的主题介绍、开发者 Console 使用方式、当前阶段/部署状态及开发记录链接：正式主题仅 rupture；glass 是保留的失败实验，不继续正式主题切换；不得声称已上线或已完成部署（除非有现场独立事实）。公开站点页面不得新增实验宣传或入口。更新 `artifacts/07G/README.md` 等审阅入口，避免继续写“等待维护者确认”。
3. 将实际 07 系列所有结束卡移到 `tasks/archived_tasks/`，无活动 07 残留；本补充卡在自身阻断验收通过后标 `COMPLETED` 并移动原文件。若本补充卡有实际阻塞，留在 `tasks/` 记录 `BLOCKED`/`IN_PROGRESS`，不撤回已明确的失败决策；不得宣称整个治理迁移完成或提交一个假结项。
4. 在任务 README 记录本次改动与对应任务链接，根 README 与证据索引保持一致。选用 `artifacts/07G/` 下独立结项说明（如 `experiment-closeout.md`）及新 run 路径 `artifacts/runs/07G-A/<run-id>/` 记录执行证据；不覆盖旧 07G 运行目录。沿用既有 Git 证据保留规则，仅提交必要精选证据，不提交本机路径、秘密或无关大日志。

## 5. 下一阶段交接（仅记录，本轮不实施）

维护者指出当前浏览器标签页仍显示旧紫色底、白色小写 n 图标（见提供的标签页截图）。后续计划先由维护者按 rupture 艺术语言设计新的 favicon，并把候选原图放入 `art_resources/`（沿用现有主题资源规范）；随后另立 MD 引导 Codex 将选定图标与标签页标题切换接入 rupture 正式生产 UI。

未来标题切换的需求仅为：根据当前标签页是否处于用户浏览状态切换标签页文字（可在后续任务评估 `document.visibilityState` / `visibilitychange` 与焦点语义）；保留原页面标题的恢复及站点/文章标题语义。具体文案、频率、触发条件、图标格式、路径、设计稿与 SEO/无 JS 回归均由后续任务确认。本轮不生成图标、不设计标题文案、不新增代码、不替换 favicon、不创建对应 MD、不修改 404、不部署 Pages。旧 favicon 与原 title 行为必须保持现状，归档路径迁移不得附带改变它们。

## 6. 验收与记录（本卡治理验收，不是原 glass 视觉验收）

在真实工作树确认可用命令，记录时间/环境/HEAD、基线及新 run 目录。优先执行以下既有检查（命令以当前 `package.json` 为准；Windows 可使用 `npm.cmd`），依赖缺失时按锁文件恢复而非擅自升级：

```sh
npm --prefix hexo-core run clean
npm --prefix hexo-core run build
npm --prefix hexo-core test
npm --prefix hexo-core run test:browser
npm --prefix hexo-core run test:rupture-visual
npm --prefix hexo-core run test:acceptance
node art_resources/verify.cjs
git diff --check
```

使用各测试要求的独立证据目录和环境变量（`RUPTURE_EVIDENCE`、`THEME_EVIDENCE`、`STAGE1_SCREENSHOTS` 等，以实际脚本为准）。若共享主题加载器或偏好迁移有变动，补充针对性自动化/真实浏览器用例并运行相关 glass 连续性/功能、发布隔离检查；本轮不重新开展 glass 艺术质量强化，不把既有 07G 失败项当作本卡新通过条件。正常功能、资源隔离及 rupture 回归仍是阻断要求。禁止删除测试、放宽原阈值或用构建成功代替浏览器检查；无法测试如实标记，必要时阻断本卡。

| 验收编号 | 阻断验收要求 | 状态 | 证据 |
| --- | --- | --- | --- |
| 07G-A-01 | 07G-12 维护者视觉 FAIL 已写回；F01–F10 与真实证据、原要求对应；07 总体及母卡精确失败标签，技术历史结果保留 | PASS | [F01–F10、最终视觉结果及技术历史](./07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md#2026-12-09-维护者验收及失败复盘) |
| 07G-A-02 | 现有 glass 实验代码、原设计与 29 张原图/衍生资源、历史证据完整保留；原 07A–F 阶段状态不被伪造 | PASS | 复核开工 451 个路径、10 个关键原始运行文件及原报告。29 张原图与父 HEAD 旧路径逐张同 SHA-256。[保留审计](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/preservation-and-paths.json) · [原图迁移哈希](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/original-moves.json) |
| 07G-A-03 | 新访问、无 JS、非法偏好、故障等默认/回退 rupture；无公开 glass 入口；普通 rupture 无 glass 专属请求/初始化 | PASS | 核验新首页及内容路由、无 JS、旧键和无效键、拒绝存储、阻断 CSS/JS 和模板缺失。正常 Rupture 实拍零 Glass 专属请求及活动光学节点。[夹具浏览器](../../artifacts/runs/07G-A/verified-20261209T001536740Z/browser.log) · [实际页面](../../artifacts/runs/07G-A/verified-20261209T001536740Z/supplement/console-routes.json) |
| 07G-A-04 | 真实 Console 双向 `set()`、同 URL、刷新/跨页偏好及隐藏 glass 关键路由功能正常 | PASS | Chromium Console 表达式检查双向同址选择、文章查询参数、五类实际页面、刷新、跨页、历史和跨标签。[实际页面](../../artifacts/runs/07G-A/verified-20261209T001536740Z/supplement/console-routes.json) · [连续性](../../artifacts/runs/07G-A/verified-20261209T001536740Z/continuity/continuity.json) |
| 07G-A-05 | 全部历史卡安全迁移，文件清单可追踪；旧目录不存在；任务状态及 README 归档制度完整且一致 | PASS | 新目录共 22 份文件，包括原 20 份历史卡、07G 母卡和本卡。07A–07F 原状态保持，维护者批准的失败状态已进入制度。[任务索引](../README.md) · [迁移清单](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/preservation-and-paths.json) |
| 07G-A-06 | 全仓旧路径审计，所有现行引用可解析且无旧依赖；剩余历史出现均分类说明，原证据未伪造 | PASS | 新归档链接、锚点和发布测试路径均已核查，有效旧依赖为零。历史执行、快照及迁移约定保留旧路径。[引用审计](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/preservation-and-paths.json) · [历史例外](../../artifacts/07G/experiment-closeout.md) |
| 07G-A-07 | rupture 06E 基线保护、真实构建与业务/浏览器/视觉回归、资源校验及发布边界通过 | PASS | 20 张 Rupture 对照哈希匹配、12 组入场通过。52 个发布文件、15 条路由、130 项布局、665 个站内引用、2,408 个响应，无联合本地 404。[复验汇总](../../artifacts/07G-A/verification.json) · [发布与基线](../../artifacts/runs/07G-A/verified-20261209T001536740Z/publication-and-protection.json) |
| 07G-A-08 | 根 README、任务 README、07G 证据索引结论一致；本轮不实施 favicon/title/正式彩蛋入口/新引擎、不创建后续任务 | PASS | 审计确认 15 份 HTML 仅改变旧偏好启动逻辑，37 个发布资源及布局、文章、生产配置字节匹配。标签页标题和 favicon 也在真实浏览器比对。[保留审计](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/preservation-and-paths.json) · [根 README](../../README.md) · [结项索引](../../artifacts/07G/README.md) |
| 07G-A-09 | 阶段内所有验收记录/结项路径/精选证据已回写，预提交 diff 审核通过；本卡可按新制度归档 | PASS | 工作树与暂存区 diff 检查退出 0，核对已暂存路径、冻结范围、归档移动及忽略边界。本卡结项归档。[暂存范围预检](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/stage-scope-preflight.json) |

每项附命令、退出码、日志或截图路径、具体观察；不得以本卡 `PASS` 改写原 07G 视觉 `FAIL`。新归档目录路径与文件链接应实际存在；对迁移前后文件数量及内容变动（仅引用、状态、结项附记等合理修改）做审计。所有实际阻断项通过后才进入提交步骤。

## 7. 单次 Git commit 与源仓库同步（最后一步）

维护者要求本轮完成失败结项后再提交一次 GitHub commit。必须在前述工作及回写完成、归档路径最终确定后，进行一次独立的源仓库提交。

1. 核对 `git status --short`、`git branch --show-current`、`git remote -v`、当前 HEAD/上游及 `git diff`。只 stage 本卡授权范围的修改、移动、精选证据，不用 `git add .` 混入用户无关工作。审阅 `git diff --cached --stat`、`git diff --cached --name-status`、`git diff --cached --check` 及内容，确认无敏感文件和旧目录残留。
2. 把预提交验收结果与本卡最终状态回写入文件并随同归档；本次提交建议 message：`chore: archive failed glass experiment and migrate task archives`。执行一次 `git commit -m "chore: archive failed glass experiment and migrate task archives"`（可使用等义消息）。不拆多个提交，不 amend/rebase/reset/force push。不提前填造本次 commit hash；在提交后用 `git rev-parse HEAD`、`git show --stat --oneline HEAD`、`git status --short` 核验并在执行汇报中提供真实 SHA、分支、文件统计及遗留修改。若需仓内定位，预提交记录实际父 HEAD/运行 ID 即可，避免为写入本提交自身 SHA 产生第二次 commit。
3. GitHub 同步边界：本轮提交目标是源码仓库 `for-nobody/nobody-blog-source`，绝不是 `for-nobody/for-nobody.github.io`。若当前源仓库 remote、上游分支及维护者的推送授权均明确，且不会触发本轮禁止的正式发布，使用普通非强制 push 同步这一次提交并核验远端结果。若只确认本地 commit 授权、remote/上游不明确、存在无关待推送提交、远端分叉或自动部署风险，停在已完成的本地 commit，报告实际原因与待同步状态；不得自行选择陌生分支、追加提交、强推或部署。远端同步失败不许虚报成功。
4. Git 操作结果在最终执行回复报告，不要求为写入提交后的 SHA 再次改动已归档卡。若 commit 本身失败，说明失败原因、实际文件状态及待处理工作，不能宣称本轮已提交；保留失败结项标签，不自动恢复原视觉开发。

## 8. 执行记录

### 开工与保留

2026-12-09（Australia/Brisbane），Windows 11 Home China、Core Ultra 9 185H、Node 26.13.1、npm 11.20.0、Hexo 8.1.2、Chrome 158.0.8127.108。分支 `main` 跟踪 `origin/main`，父 HEAD 为 `2ffa89cdbd37ac2d38d65ccb41e62bfb184e1881`，源码远端为 `for-nobody/nobody-blog-source`。开工时暂存区为空，工作树已有 25 项修改、30 个旧路径移除及 163 个未跟踪文件，均以实际开工清单为准。既有变动包含 07A–07G 的完整实验、29 张原图迁移、测试和精选证据。核验后延续该工作树。[开工证据](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/opening.json)

07G 原为 `IN_PROGRESS`。原主运行 `final-20261208T093012166Z` 与关键原始文件均可读取。07G-01 至 07G-11 原技术结果和当日 07G-12 `NOT RUN` 机器报告保留。维护者审阅后的 **07G-12 FAIL**、F01–F10 和最终状态追加到母卡与结项报告。[07G 原审阅与结果](../../artifacts/07G/README.md) · [最终结项](../../artifacts/07G/experiment-closeout.md)

### 隐藏界面、归档和路径审计

仅在当前偏好缺失或无效且存在已识别旧值时，将旧 `v2`、`v3`、`acid` 迁到 Rupture。当前 `nobody-lab-ui` 中的有效值保留，其中已记录的 Glass 无法区分手动选择与早期迁移。正式页面继续以 Rupture 为默认及回退，控制台的 `get()` 与双向 `set()` 继续可用。测试保持原视觉约束，新增旧值、显式值优先、同址刷新及资源隔离检查。

原目录 20 份文件中 14 份已跟踪、6 份 07A–07F 未跟踪。目标归档目录原先不存在。用 PowerShell 核对绝对路径、验证文件清单后移动原目录，再移入已失败终止的 07G 母卡。原文件名和技术标准保留。预提交审计通过后将本卡作为已完成的治理任务归入同一目录。根 README、任务索引、06E 和 07E 精选索引、07G 审阅文档和发布测试已切换现行路径。

全仓文本检查包含路径分隔符、目录名、大小写、URL 编码、Markdown 目的路径及章节锚点。旧字面路径仅涉及原执行记录、原始机器报告、迁移契约和归档附记。Git 忽略的旧辅助脚本仍对应原运行文件。审计保留合法改动文件的新旧哈希，原运行与原报告哈希不回写。[路径清单和差异](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/preservation-and-paths.json) · [历史例外](../../artifacts/07G/experiment-closeout.md)

### 命令及复验

| 实际命令 | 退出码 | 记录 |
| --- | ---: | --- |
| `npm.cmd --prefix hexo-core run clean`、`run build`、`test` | 0 / 0 / 0 | 沿用锁定依赖，干净构建和 9 个静态用例通过。[命令退出码](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/results.txt) |
| `node art_resources/verify.cjs` | 0 | 29 张 Glass 与 27 张 Rupture 原图、4 与 8 件衍生图通过。[素材日志](../../artifacts/runs/07G-A/closeout-20261209T000817821Z/assets.log) |
| `npm.cmd --prefix hexo-core run test:browser`、`run test:rupture-visual`、`run test:acceptance` | 0 / 0 / 0 | 独立证据路径分别为 `stage1`、`rupture`、`joint`。[主复验退出码](../../artifacts/runs/07G-A/verified-20261209T001536740Z/results.txt) |
| `npm.cmd --prefix hexo-core run test:glass-continuity`、`run test:glass-visual`、`run test:glass-optics` | 0 / 0 / 0 | 12 个连续性转场、72 张实拍及 90 个 Glass 布局、首页两条光链和回退通过。[主复验退出码](../../artifacts/runs/07G-A/verified-20261209T001536740Z/results.txt) |
| `node hexo-core/tests/glass-release.cjs <迁移后基线> <复验目录> <发布报告>` | 0 | 253 个保护路径、52 个发布件、六篇正文及锚点、20 张对照图。[发布报告](../../artifacts/runs/07G-A/verified-20261209T001536740Z/publication-and-protection.json) |
| `node artifacts/tmp/outline-06e.cjs <目录报告>`、`node <开工记录>/hidden-theme.cjs <实际页面报告>` | 0 / 0 | 目录键鼠五次全部命中，最长 16 ms。五类实际页面完成 16 项主题与网络观测。[补验退出码](../../artifacts/runs/07G-A/verified-20261209T001536740Z/supplement/results.txt) |

受限执行环境首轮 Chrome GPU 子进程无法启动，失败日志保留。复跑在本机浏览器可启动的执行环境中沿用原启动参数、数据和验收阈值。Glass 页面与光学测试仅增加 07G-A 独立证据目录支持。联合桌面目录组合测得历史已知的 248 ms Event Timing，独立键鼠复测最高 16 ms，分别保留两次测量。公网 field INP 留待发布阶段。[实际验收汇总](../../artifacts/07G-A/verification.json)

### 结项与后续

Task 07 整体和母卡均为 `CLOSED — EXPERIMENT FAILED - ARCHIVED`，07G-12 为 FAIL。07G-A 的结论仅涉及失败结项、隐藏保留和归档治理。favicon 和标题行为按原交接另立任务。已核对现有产物的图标、标题、路由和正式发布配置。

`git -c core.safecrlf=false diff --check` 及 `git diff --cached --check` 退出 0。预提交审计确认 29 张 PNG 为 R100、14 份已跟踪任务为重命名，提交范围包含现有 07 实验与治理交付，排除忽略的运行目录、依赖、构建输出与临时处理日志。提交消息为 `chore: archive failed glass experiment and migrate task archives`，最终 SHA 与同步状态由提交后的实查汇报。
