# Nobody-Blog · 任务管理目录

本目录用于管理 `Nobody-Blog` 的开发任务、验收标准与执行记录。它不是网站文章目录；**博客文章存放在 `hexo-core/source/_posts/`，此处的 Markdown 不应参与 Hexo 站点内容生成。**

## 1. 目录约定

```text
tasks/
├── README.md                                   # 本说明：任务管理规则
├── ...                                         # 后续未完成任务
└── archived_tasks/                             # 正式结项的历史任务
    └── 01_HEXO_MIGRATION_REPAIR_AND_VALIDATION.md
```

- **`tasks/` 根目录**：只放 `TODO`、`IN_PROGRESS`、`BLOCKED` 或待复验的任务文档，以及本 README。
- **`tasks/archived_tasks/`** 存放验收完成的任务及经维护者批准失败终止的实验。保留原任务要求、最终记录和测试证据。
- **`_design_backup/`**：原静态网页设计备份，是视觉/交互参考，不是任务归档目录。
- **`hexo-core/`**：Hexo 的实际构建、模板和内容所在目录。执行 Hexo 命令前通常需要先 `cd hexo-core`。

如果 `archived_tasks/` 为空，可创建目录并用 `.gitkeep` 保持在 Git 中；**不要求为它额外建立一份 Markdown README**。

## 2. 命名与状态

任务文件建议采用以下格式：

```text
NN_SHORT_TASK_NAME.md
```

例如：`01_HEXO_MIGRATION_REPAIR_AND_VALIDATION.md`。同一任务的记录尽量持续更新在该文件内，避免出现 `task-final.md`、`task-final2.md` 等难以追踪的副本。后续如需划分更细的任务，可以使用 `02_...md`、`03_...md`；编号表示任务顺序，**不等于已经完成**。

状态定义：

| 状态 | 含义 | 存放位置 |
|---|---|---|
| `TODO` | 已制定要求，尚未开始实施 | `tasks/` |
| `IN_PROGRESS` | 正在修改、测试或等待维护者完成任务明定的审阅 | `tasks/` |
| `BLOCKED` | 存在未解决的阻塞问题或缺少关键验收能力 | `tasks/` |
| `COMPLETED` | 实施完成，全部阻断性验收通过并有真实记录，适用的维护者确认项已通过 | `tasks/archived_tasks/` |
| `CLOSED — EXPERIMENT FAILED - ARCHIVED` | 实验未达到原验收目标，维护者明确决定终止。保留失败、未运行项、证据和复盘，停止推进 | `tasks/archived_tasks/` |

**“代码看起来写完了”“能够成功编译”“Codex 声称已修复”均不自动等于完成。**只有达到该任务文件自身的验收标准才可归档。

## 3. Codex 执行流程

1. **读取任务**：先读本 README，再读指定任务文件，查看当前仓库真实代码与 `git status`。不要用文档中的旧快照描述覆盖现有事实。
2. **建立基线**：确认环境、相关源代码和已有功能，运行可执行的基线测试，记录复现情况。保护现有未提交修改、文章及设计备份。
3. **实施修复**：按任务步骤逐项修改；优先做局部、可审查的改动，保留既有架构及用户指定的设计约束。
4. **执行测试**：运行构建、自动化检查和必要的浏览器验证。每项验收用 `PASS` / `FAIL` / `NOT RUN` 记录，并附上命令、结果、测试环境与必要的复测步骤。
5. **回写记录**：在**同一份任务文件**的执行记录区写入修复清单、涉及文件、测试结果、未解决的问题；不要只在聊天回复里汇报。
6. **归档或保留**。全部阻断项 `PASS` 后标为 `COMPLETED`，移至 `archived_tasks/`。普通 `FAIL` / `NOT RUN` 保留原位置，标为 `IN_PROGRESS` 或 `BLOCKED`。维护者明确批准失败终止实验时，记录决定与日期、原目标、实际缺口、技术和视觉结果、证据、保留资产及后续边界，然后使用精确失败标签归档。
7. **向用户汇报**：用简明的“做了什么、如何验证、还有什么未完成、是否归档”结束本轮执行。

### 归档操作示例

从仓库根目录操作。确认验收和归档条件已满足后，将下例中的文件名换成当前活动卡的原名。已跟踪的文件使用 Git 移动。新卡用文件系统移动后再暂存。遇到同名归档时应先核对，保留两份原始记录。

```powershell
$name = 'NN_TASK_NAME.md'
$source = Join-Path 'tasks' $name
$target = Join-Path 'tasks/archived_tasks' $name
if (!(Test-Path -LiteralPath $source -PathType Leaf)) { throw 'Active task missing' }
if (Test-Path -LiteralPath $target) { throw 'Archive already exists' }
git ls-files --error-unmatch -- "$source" 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) {
    git mv -- "$source" "$target"
} elseif ($LASTEXITCODE -eq 1) {
    Move-Item -LiteralPath $source -Destination $target -ErrorAction Stop
    git add -- "$target"
} else { throw 'Cannot inspect Git index' }
if ($LASTEXITCODE) { throw 'Archiving failed' }
```

移动后修正文档相对路径、状态和索引，将修订一起暂存。证据链接使用已入库的报告。仅本机保留的路径写成代码，历史记录可查[本机原始证据索引](../artifacts/local-runs.md)。

## 4. 当前阶段边界

**Stage 1 — 修复与验收（已归档）** 已完成 Hexo EJS 模板迁移、动态文章展示与分类、双 UI、公共交互和响应式验收。 [任务与验收记录](./archived_tasks/01_HEXO_MIGRATION_REPAIR_AND_VALIDATION.md)

**Stage 2 — 内容建设（已归档）** 已导入六篇 Qt 教程并完成技能星图和三类项目的收尾。InputFlow 由 `hexo-core/source/_data/projects.yml` 生成并展示在解决方案下。glass 与 acid 的旧外观记录保留于历史验收。 [Task 04 验收记录](./archived_tasks/04_BRANDING_AND_UI_FINALIZATION.md) · [Task 05 验收记录](./archived_tasks/05_PROJECT_SHOWCASE_AND_CONTENT.md)

**Stage 2.5 — 双主题架构与 rupture** 已归档 06A 架构迁移、06B rupture 第一版、06C 联合验收、06D 资源和证据管理及 06E rupture 视觉强化。维护者于 2026-12-06 确认 06E 结项，入场动效、首页结构与标题字距三张子卡随母卡归档。[06A](./archived_tasks/06A_DUAL_THEME_ARCHITECTURE_REFACTORING.md) · [06B](./archived_tasks/06B_RUPTURE_VISUAL_DESIGN_AND_IMPLEMENTATION.md) · [06C](./archived_tasks/06C_RUPTURE_INTEGRATED_ACCEPTANCE.md) · [06D](./archived_tasks/06D_RESOURCE_AND_EVIDENCE_MANAGEMENT.md) · [06E](./archived_tasks/06E_RUPTURE_VISUAL_REINFORCEMENT.md) · [结项证据](../artifacts/06E/README.md)

**Stage 2.6 — Glass 实验已失败归档**。2026-12-09 维护者拒绝 07G-12 最终视觉验收。Task 07 整体及 07G 母卡状态为 **`CLOSED — EXPERIMENT FAILED - ARCHIVED`**，07A–07F 保留各自的 `COMPLETED` 和技术记录。07G-A 负责失败结项及归档制度迁移，其治理验收与原视觉结果分别记录。[07A 基线](../artifacts/07A/README.md) · [失败结项](../artifacts/07G/experiment-closeout.md)

| 顺序 | 任务交付 |
| --- | --- |
| [07A（已归档）](./archived_tasks/07A_GLASS_DESIGN_BASELINE.md) | 冻结设计规范，采集双主题基线，建立保护清单和验收映射 |
| [07B（已归档）](./archived_tasks/07B_GLASS_OPTICAL_PHYSICS_PROTOTYPE.md) | 用浏览器原型验证共享光场、光学链、刚体引力和指针透镜。[实测证据](../artifacts/07B/README.md) |
| [07C（已归档）](./archived_tasks/07C_GLASS_MATERIAL_COLOR_COMPONENT_SYSTEM.md) | 建立几何、材质、加工、色彩和组件体系。[实测证据](../artifacts/07C/README.md) |
| [07D（已归档）](./archived_tasks/07D_GLASS_ART_RESOURCES_AND_SPATIAL_ENVIRONMENT.md) | 归档 29 张原图，发布响应式衍生件，完成首页光场、巨构和玻璃大卫。[实测证据](../artifacts/07D/README.md) |
| [07E（已归档）](./archived_tasks/07E_GLASS_PAGE_UI_AND_OPTICAL_TYPOGRAPHY.md) | 在实际 Hexo 路由中完成五区域构图、导航和光学排版。[实测证据](../artifacts/07E/README.md) |
| [07F（已归档）](./archived_tasks/07F_GLASS_OPTICAL_EVENTS_AND_WORLD_CONTINUITY.md) | 完成入场、离场、双向转场和跨文档世界连续性。[实测证据](../artifacts/07F/README.md) |
| [07G（失败归档）](./archived_tasks/07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md) | 保留技术联验，维护者最终视觉验收 FAIL |
| [07G-A（已归档）](./archived_tasks/07G-A_GLASS_EXPERIMENT_FAILED_CLOSEOUT_AND_ARCHIVE_MIGRATION.md) | 失败结项、隐藏 UI 回归、归档治理验收通过 |

Rupture 是唯一正式生产界面。Glass 保留为浏览器开发者控制台可进入的实验界面。原正式双主题切换及彩蛋入口从当前计划移除。

**Task 08 — Rupture favicon 与标签页状态（已归档）**。维护者于 2026-12-09 确认 08-11 通过。图标采用 V3 SVG，正式主题按浏览器可见性更新运行态标题。[归档任务](archived_tasks/08_RUPTURE_FAVICON_AND_TAB_VISIBILITY.md) · [验收证据](../artifacts/08/README.md)

**Stage 3 — 生产准备与正式发布（已归档）**。09A 与 09B 均已获维护者接受。正式站点于 2026-12-09 完成 DNS、HTTPS 与公网验收。 [正式站点](https://lab.for-nobody.com/) · [09A 归档](archived_tasks/09A_PRODUCTION_READINESS_AND_RELEASE_VALIDATION.md) · [09B 归档](archived_tasks/09B_GITHUB_PAGES_CLOUDFLARE_DEPLOYMENT_AND_PUBLIC_ACCEPTANCE.md) · [公网验收证据](../artifacts/09B/README.md)

### Stage 10 · IHATEIT

10A–10G 均已归档。[IHATEIT 正式入口](https://ihateit.for-nobody.com/) 已通过 Cloudflare Worker 接入 [GitHub Pages 源页](https://lab.for-nobody.com/ihateit/)，双站公网验收通过。

| 任务 | 状态 | 前置与范围 |
| --- | --- | --- |
| [10A 三维原型与本地构建](archived_tasks/10A_IHATEIT_BASELINE_AND_IMPORT.md) | COMPLETED | 已归档，[旧站回归、日落及操作基线](../artifacts/10A/README.md) |
| [10B 中英双语与旋律记忆](archived_tasks/10B_IHATEIT_ENGLISH_AND_MEMORY.md) | COMPLETED | 已归档，[IHATEIT 双语与旋律记忆](../artifacts/10B/README.md) |
| [10C 北境积雪](archived_tasks/10C_IHATEIT_NORTHERN_SNOW.md) | COMPLETED | 已归档，[IHATEIT 北境积雪、轨迹与对照](../artifacts/10C/README.md) |
| [10D 楼间污巷](archived_tasks/10D_IHATEIT_RAIN_ALLEY.md) | COMPLETED | 已归档，[IHATEIT 雨巷、三景切换与日落回归](../artifacts/10D/README.md) |
| [10E Hexo 挂载与验收](archived_tasks/10E_IHATEIT_HEXO_AND_ACCEPTANCE.md) | COMPLETED | 已归档，[候选清单与整站回归](../artifacts/10E/README.md) |
| [10F GitHub Pages 增量发布](archived_tasks/10F_IHATEIT_GITHUB_PAGES_RELEASE.md) | COMPLETED | 已归档，[GitHub Pages 发布、验源及回滚](../artifacts/10F/README.md) |
| [10G 独立子域与公网验收](archived_tasks/10G_IHATEIT_CLOUDFLARE_AND_LIVE_QA.md) | COMPLETED | 已归档，[独立域名、版本映射、公网验收与回滚](../artifacts/10G/README.md) |

## 5. 执行与证据原则

- **事实优先**：任务文件的“现存问题”是待复现线索，实际执行要以当前源代码和测试结果为准。
- **不虚报通过**：无法启动浏览器、访问外网或运行某种测试时应注明原因，保留 `NOT RUN`；不得用静态构建成功代替 UI 交互验收。
- **不破坏用户数据**：不得擅自删除原始设计、现有文章、未提交工作；不得使用破坏性 Git 命令或私自部署。
- **可追溯**：任务的约束、修复方式、测试证据和延期事项应在文档中闭环。任务完成后移动原文件而非删掉历史。
- 每次验收建立独立的 `artifacts/runs/<任务号>/<run-id>/`。在任务文件中记录实际路径和运行结果，持久化的精选报告写到 `artifacts/<任务号>/`。等待维护者审阅的任务留在本目录。[证据规范](../artifacts/README.md)
- **范围清晰**：不在当前阶段偷偷展开新需求。新增问题按严重程度纳入本任务缺陷记录，或拆成新的独立任务。

## 6. 归档制度迁移记录

2026-12-09 将 `tasks/completed_tasks/` 迁移为 `tasks/archived_tasks/`，使通过验收的任务和经维护者批准失败终止的实验均可保留完整历史。同名文件在新目录中查阅。迁移覆盖任务、仓库 README、精选证据索引与发布测试路径；历史快照、历史执行记录、历史机器报告及迁移契约保留当时路径。每次验收继续使用独立 run，证据留在原目录。[路径与历史证据说明](../artifacts/07G/experiment-closeout.md)
