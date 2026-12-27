# Task 10E · Hexo 挂载、整站回归与候选冻结

| 项目 | 内容 |
|---|---|
| 阶段 | IHATEIT / 本地开发 |
| 状态 | `COMPLETED` |
| 前置 | 10A–10D 实现已合并，前置阻断项通过后方可冻结 |
| 工作目录 | `D:\documents\ProjectGithub\Blog\Nobody-Blog` |
| 证据 | `artifacts/runs/10E/<run-id>/`，精选结论放 `artifacts/10E/` |
| 边界 | 只做本地工作。允许既有远端的只读核对，不推送、不绑定域名、不触发正式发布。 |

确保项目可以随博客反复清理和重建，且只新增一张独立网页。产物可在本地、博客子路径和未来的独立域名中使用。

先读适用的 AGENTS.md、仓库和 tasks 的 README、前置卡最新回填，核对工作树。以下路径均相对仓库根。若本地结构有变化，记录映射并沿用能满足目标的现有工具。保护原有未提交工作，不在任务卡、截图、命令日志里记录身份凭据或个人旋律数据。

## 接入

1. 再查冲突与生成规则。建议在 `hexo-core/scripts/ihateit.js` 用一个薄入口调用适配器（例如把 adapters/ihateit.js 改为导出注册函数，入口传入 hexo，调整模拟测试），也可复制包内已测试的 `ihateit/adapters/ihateit.js` 到该位置并增加一致性检查。只允许一个实际注册点。保留现有构建、预览和后续发布流程。
2. [Hexo 生成器](https://hexo.io/api/generator) 产生 `ihateit/index.html` 并直接返回 HTML，不走文章模板、Markdown、主题注入、全站播放器或重复压缩。保留根博客的 url、CNAME、布局、favicon、Rupture、404 和文章。若现有清单过滤了独立路由，增加精确例外，不放宽整个目录限制。不要把独立音乐页加入文章列表或用错误主机生成第二份 canonical。首版不强加博客导航入口。
3. 在工作树无覆盖风险时按实际项目说明执行依赖安装、测试和生成。锁文件一致、依赖可用时不重复安装。先列出真实 scripts，追加当前项目的生产检查。下例要求 10A 证实博客仍为 lab 且是分支发布。任何外部命令退出非零必须先诊断再继续。

```powershell
node .\ihateit\checks\verify.mjs
Push-Location .\hexo-core
npm run clean
npm run build
npm test
Pop-Location
node .\ihateit\checks\pages.mjs .\hexo-core\public lab.for-nobody.com
Get-FileHash .\hexo-core\public\ihateit\index.html -Algorithm SHA256
```

4. 连做两次干净构建，比较独立文件 SHA 和整站清单。列出非 ihateit 差异，默认不发任何无关差异。在本机服务直接访问 /ihateit/ 和 /ihateit/index.html，刷新与后退正常。确认单文件断网重开可用，运行中不依赖 CDN、远程字体或音轨，未请求日志服务和第三方。用模拟来源验证 Worker，禁止在本卡部署。

## 体验与性能

- 打开默认日落，检查中央点、锁定成功与拒绝两条路径、Esc、跳跃、蹲行、R 快走、键盘/触控、切后台释放按键。三景各走直路 200 m、返回、横街 90 m；转身碰撞、记住位置、只由用户换景。开场与重放、P/L/N/M/H、留白、重奏、收藏和语言切换均复测。控制台异常须有结论。
- 同机对照原型与候选，记录 GPU、驱动、浏览器、分辨率、DPR、电源状态、实际渲染后端。优先用 Windows 核显与独显各测一次，只有一台则如实写。每景静止 15 s、转身 15 s、连续快走 60 s，记运动时帧时间中位数 / P95、最长卡顿、跨块耗时、切景到可控时延和内存趋势。重复切景 10 轮，观察缓冲释放，不能有持续内存增长、音频中断或常见操作冻结。静止限帧与运动分开评价。
- 用相同语言和镜位复拍日落及两处精修图。日落天空、港区轮廓、湿路与初始构图保持原样。记录手机尺寸与实际设备的差别。本地无 GPU 时先测软件与离屏，WebGL 实机结论留待实测。用户已明确不改日落。
- 产物清单写路径、字节数、哈希、测试记录、变更摘要和已知限制。执行 `git diff --check` 并核对无密钥、个人存档、原始测试包或运行证据泄漏。发布前交给维护者一次性审阅。此卡完成只代表本地候选可交付。若后续改动影响网页字节或发布入口，重新执行相关验收并更新冻结值。

## 阻断验收

| 编号 | 可观察结果 | 状态 | 实际命令、数据、证据路径 |
|---|---|---|---|
| 10E-01 | Hexo 真实生成、重复构建与单文件字节一致，主页及原测试通过 | PASS | `verify.mjs` 与两次 `npm run clean`、`npm run build`，`npm test` 36/36，`test:browser` 1389 响应、0 意外 404，`test:release` 14 反例。`hexo-20261227-1118`、`release-20261227-1118` 及 `artifacts/10E/publication.json` |
| 10E-02 | 三场景、音乐、双语、漫游与移动布局完成整合回归 | PASS | `integration.cjs` 两路径、`language.cjs` 四视口、`offline.cjs` 自然留白 68.97–77.51 s、三景各 200 m 往返和 90 m 横街。HTTP 真实锁定、拒绝、输入、后台、切景、重开均通过。见 `artifacts/10E/acceptance.json` |
| 10E-03 | Windows 浏览器 WebGL 与软件模式实测，性能异常已处理，落日对照通过 | PASS | Intel Arc D3D11 与 Canvas 2D 原型、候选各 3×(15+15+60) 秒及十轮切换，WebGL 快走 P95 4.8/6.4/7.9 ms，丢失恢复专项 828 ms，日落四机位和动态合成一致。见 `artifacts/10E/performance.json` 与证据说明 |
| 10E-04 | 生成候选清单、来源和回退材料，发布目录无泄漏且尚未推送 | PASS | `inventory.cjs`、`pages.mjs`、`git diff --check`、文件清单与敏感信息检查通过。09B 的全部 62 份文件不变，仅加 2,078,530 B。旧站 404 及回退点见 `artifacts/10E/README.md`，已交维护者审阅。10E 无推送。 |

## 执行记录与归档

- 开始 / 完成时间、时区、执行环境、基线与当前 Git 状态：2026-12-27 11:05–11:31 AEST。Windows，Node 26.13.1，npm 11.20.0，Hexo 8.1.2。main 1281706，保留 10A–D 的源码、卡、证据、索引，hexo-core 入场干净。
- 实际改动、目录映射和取舍：Hexo scripts/ihateit.js 调用同级源码适配器，只注册 ihateit-city。博客 sitemap 排除精确路径，发布契约保留独立 HTML 全字节与全站校验。首轮两次 63 文件构建仅新增单页，36 单测及浏览器、生产契约通过。
- 失败、修复、复测和已知限制：首轮长测转身断言失败，增加姿态、按键、WebGL 丢失诊断后复测。内嵌 WebP 的 Base64 两处触发不区分大小写的访问密钥规则，按已知三图 SHA 验证二进制，保留其余文本检查并增加拒绝反例。11:17 清理播放器空行尾空格和 CSS 文件末行，旧 dist 被 `streets.cjs` 拦截，重建后复测。最终版仅减 5 个空白字节。复跑曾遇一次 GPU 上下文丢失，重启测试通过，另测主动丢失与恢复，根因未证实。软件模式雪街和雨巷较慢，无独显及实体手机结论。
- 结论、证据索引与下游交接：[10E 实测与回退](../../artifacts/10E/README.md) · [全站清单](../../artifacts/10E/publication.json)。11:19 已将候选与单文件差异交维护者审阅。以 29aa36ef1b0f435c800451a836666fa961ff91fef849104ada65f4b1a509accd 为冻结值。独立 Pages 树只读预演新增 1、更新 0、删除 0。10F 必须从已推送的源码提交重建并复核清单，10G 单独接管子域。

开工改为 `IN_PROGRESS`。在本卡逐行填 `PASS`、`FAIL` 或 `NOT RUN`，写明可核对证据。缺少关键条件时写 `BLOCKED` 和恢复步骤，卡留在原位，其余可独立事项继续。全部阻断项通过后标 `COMPLETED`，将本文件原名移至 `tasks/archived_tasks/`，禁止覆盖同名文件。同步修正相对引用、`tasks/README.md`、证据索引及相关根文档。按仓库惯例处理已跟踪与未跟踪卡，禁止创建第二张结项副本。
