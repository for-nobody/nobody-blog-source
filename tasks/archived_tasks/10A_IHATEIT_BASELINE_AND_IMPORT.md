# Task 10A · 接管三维原型和本地构建

| 项目 | 内容 |
|---|---|
| 阶段 | IHATEIT / 本地开发 |
| 状态 | `COMPLETED` |
| 前置 | 现有博客与交接包 |
| 工作目录 | `D:\documents\ProjectGithub\Blog\Nobody-Blog` |
| 证据 | `artifacts/runs/10A/<run-id>/`，精选结论放 `artifacts/10A/` |
| 边界 | 只做本地工作。允许既有远端的只读核对，不推送、不绑定域名、不触发正式发布。 |

让源码库拥有一套能独立运行、可回退的网页源码。在首轮接入期间保持博客和正式网站原样。

先读适用的 AGENTS.md、仓库和 tasks 的 README、前置卡最新回填，核对工作树。以下路径均相对仓库根。若本地结构有变化，记录映射并沿用能满足目标的现有工具。保护原有未提交工作，不在任务卡、截图、命令日志里记录身份凭据或个人旋律数据。

## 输入与基线

1. 交接包默认解到 `..\IHATEIT-10\`。原型在 `..\IHATEIT-10\kit\reference\ihateit-city.html`，核对 SHA-256 和 reference/README.md。原型须包含三维场景、漫游、播放器和记忆。不要用旧的 ihateit-walk 或最早房间覆盖。阅读同目录新旧对照图与检查记录。
2. 阅读已归档的 08、09A、09B 或本机最新发布卡、artifacts/README.md、hexo-core/package.json、_config.yml、.gitignore、发布脚本及 workflow。先确认 `git rev-parse --show-toplevel`、`git status --short --branch`、当前分支与 upstream。检查源仓库归属为 for-nobody/nobody-blog-source，发布目标为 for-nobody/for-nobody.github.io。记录脱敏后的 owner/repo、分支、HEAD。不要将带令牌的 remote URL 写进报告。
3. 用已有 Git 权限只读核对远端 HEAD、Pages 实际来源、根 CNAME 和旧发布方式。12 月 9 日方案中的 main/root 与 lab.for-nobody.com 只作线索。查清源分支 push 是否自动发布。查 `ihateit` 路由、Hexo 页面、生成器、Worker 及 DNS 是否已有占用。远端不可见时将线上核实列为 10F/10G 前置，先做本地工作。
4. 用本机现有支持的 Node/npm 版本建立博客基线。先看 public 是否包含非生成文件，保护后再使用项目 clean/build/test。记录首页、404、主要文章、归档、CNAME、.nojekyll、robots、sitemap、favicon 和当前发布清单。避免从损坏的基线猜测通过。

## 源码接入

- 先在交接包的 kit 中运行 `node checks/verify.mjs`，对照产物 SHA。再有选择地将 src、checks、edge、adapters、build.mjs、render.cjs、README.md、.gitignore、.gitattributes 放至新目录 `ihateit/`。若目标已存在，先比对再合并，禁止强制覆盖。不要拷贝 kit/dist、reference、交接脚本、ZIP 或外部缓存进博客发布目录。
- 在仓库运行 `node .\ihateit\checks\verify.mjs`，双击 `ihateit/dist/ihateit/index.html`。本次先不挂入默认 Hexo 构建，10E 再接。维护 `tasks/README.md` 中 10A–10G 的状态与依赖。任务目录只保存任务卡。
- 保护日落专属几何、dusk.webp、相机、色调、雾、镜面和天空。保护手写入场与合成音乐。日落做正向、转身、近岸、切回四个对照，不因英文界面改变景别。原动画、随机留白、播放、喜欢、取消喜欢与本地存储必须可用。
- 如检测到已有同名实现或未经批准的部署钩子，先在隔离目录验证，说明冲突，禁止把后续发布当作导入的一部分。

## 阻断验收

| 编号 | 可观察结果 | 状态 | 实际命令、数据、证据路径 |
|---|---|---|---|
| 10A-01 | 仓库身份、工作树、归档规则与本地博客基线明确，线上待核项已列出 | PASS | 两库 `git ls-remote --symref`、`gh api`、HTTPS 与 DNS 只读检查。开工 62 件全部与 09B 匹配，备份后 clean、build、36 项测试、浏览器及发布契约通过。详见下文。 |
| 10A-02 | 原型及资产可追溯，候选可离线打开，连续构建哈希一致 | PASS | 原件及三张 WebP 同源。两处共四次构建一致，`node ihateit/checks/offline.cjs --canvas` 断网打开原件和本地构建，均解码三图，外部请求为零。 |
| 10A-03 | 源目录与站点产物隔离，未触发部署，导入前后已有博客功能无回归 | PASS | `after-20261226T231850438Z/` 完成 clean、build、test、test:browser、test:release、test:acceptance。两次浏览器回归各 1391 个响应，无意外 404。联合验收 130 项布局，761 个静态链接，2789 个响应。 |
| 10A-04 | 日落对照、音乐与操作基线已保存，七张卡被本机索引收录 | PASS | `node ihateit/checks/dusk.cjs` 和增加 `--canvas` 的运行各四机位，两代场景与叠加层一致。离线实测入场、键盘、声音、暂停、留白、刷新及收藏。10A–G 已索引。 |

## 执行记录与归档

- 2026-12-27 09:13（Australia/Brisbane）开工。Windows，Node v26.13.1，npm 11.20.0。开工时 `main` 工作树干净，HEAD 与本机 `origin/main` 同为 `1281706b740ff83cf65a6e4c3753fe9407b418a6`。源码为 `for-nobody/nobody-blog-source`，09B 发布目标为 `for-nobody/for-nobody.github.io`。未发现适用的 AGENTS.md。
- 核实工作区、安装脚本和任务编号后运行 `node ..\IHATEIT-10\install-tasks.cjs`，独占新增七张卡。本轮范围为 10A。旧站与 10B–G 的实施暂不改动。
- 09:13–09:16 核对 08、09A、09B、工作流和源码。远端源码与本地 HEAD 相同，无 Pages、Actions 工作流或仓库 webhook。发布库 `main` 为 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`，Pages 的 `main:/` 最新构建对应此提交。根 CNAME 为 `lab.for-nobody.com`，HTTPS 强制开启。首页 200，`/ihateit/` 404，目标子域 A 与 CNAME 均 NXDOMAIN。10F 重查线上基线，10G 用账户权限核对 Worker 及路由占用。没有外部写入。
- 开工文件及备份在 `artifacts/runs/10A/opening-20261226T231302Z/`。在 `hexo-core` 执行 clean、build、test，证据在 `before-20261226T231436174Z/`。沙箱 Chrome 的 GPU 进程退出，未改断言，切换本机临时 Chrome 配置复验 `test:browser`、`test:release` 都通过，见 `before-browser-20261226T231520326Z/`。其余 run 同属 `artifacts/runs/10A/`。
- 09:16 先在交接包 kit 执行 `node checks/verify.mjs`，再向新建的 `ihateit/` 选择性导入 35 件并逐个核对 SHA-256，执行 `node ihateit/checks/verify.mjs`。四次生成均为 2,062,535 字节，同一 SHA-256。详见 `import-20261226T231636722Z/`。Hexo 和 Worker 仅模拟执行。
- 09:18–09:24 本机在 Git 忽略的 `ihateit/reference/` 保留八份对照原件，另将 review 的图像及候选相对路径指向本机副本。真实 `file:` 测试先后遇到开场过渡未结束、刷新时 DOM 未就绪、两文件共用临时存储。三次记录分别为 `offline-20261226T232058194Z`、`offline-20261226T232127177Z`、`offline-20261226T232157099Z`。测试改为等命中区域与新文档再操作，每版独立临时配置，不改产品行为。`offline-20261226T232247119Z/` 通过，候选以音频时钟计的间奏显示区间为 68.421–91.512 秒。全程未保存曲目、录音或个人存档。
- WebGL2（SwiftShader）见 `dusk-20261226T232334757Z/`，Canvas 2D 见 `dusk-20261226T232407094Z/`。只在 run 内的临时副本注入定机位测试，正式单文件未加调试入口。Windows 物理显卡、真机触控与长程性能留到 10E。博客联合测试的桌面正文 Event Timing 样本最高 264 ms，09A/09B 也记录过同值。
- 09:26–09:30 在 `offline-20261226T232608912Z/` 再以 WebGL 参数运行 `node ihateit/checks/offline.cjs`。候选自然留白后自动续播，刷新保留收藏，取消后再次刷新计数正确。初始页及审阅页均未发出外部请求。两套日落记录和两套离线记录见 [精选基线与复跑命令](../../artifacts/10A/README.md)。
- `validation-20261226T2326Z/` 验证 Git 可见源码独立重建、`node ihateit/checks/reference.cjs ..\IHATEIT-10` 补齐原件、重复执行与冲突保护。两组对照图均为 1440 × 900，滑杆实测 22%、78%、50%，漫游入口正确。原型、对照图、生成件与运行目录均已排除出 Git 候选。交接包 54 件按开工清单复查无内容变化。[交接清单和哈希](../../artifacts/10A/handoff.json)
- 2026-12-27 09:30（Australia/Brisbane）完成。四项阻断验收通过。原卡未跟踪，直接移动归档。工作树仍在原 `main` 提交，改动限于 `ihateit/`、任务卡、索引、根说明和 10A 证据。未提交、未推送、无部署。原站 62 件与 09B 逐字节相同。[发布与回归对照](../../artifacts/10A/blog.json)
- 交接给 [10B](10B_IHATEIT_ENGLISH_AND_MEMORY.md) 验证同源旧记录与播放中、留白中切换语言。[10C](10C_IHATEIT_NORTHERN_SNOW.md) 和 [10D](10D_IHATEIT_RAIN_ALLEY.md) 可独立推进，修改共用着色器和材质后复跑日落对照。10A 哈希仅供开发基线，正式挂载与候选冻结留给 [10E](10E_IHATEIT_HEXO_AND_ACCEPTANCE.md)。

开工改为 `IN_PROGRESS`。在本卡逐行填 `PASS`、`FAIL` 或 `NOT RUN`，写明可核对证据。缺少关键条件时写 `BLOCKED` 和恢复步骤，卡留在原位，其余可独立事项继续。全部阻断项通过后标 `COMPLETED`，将本文件原名移至 `tasks/archived_tasks/`，禁止覆盖同名文件。同步修正相对引用、`tasks/README.md`、证据索引及相关根文档。按仓库惯例处理已跟踪与未跟踪卡，禁止创建第二张结项副本。
