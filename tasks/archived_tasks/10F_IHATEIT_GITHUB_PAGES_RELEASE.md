# Task 10F · 源码入库与 GitHub Pages 增量发布

| 项目 | 内容 |
|---|---|
| 阶段 | IHATEIT / 发布 |
| 状态 | `COMPLETED` |
| 前置 | 10E 已冻结，当前候选适用本机发布授权 |
| 工作目录 | `D:\documents\ProjectGithub\Blog\Nobody-Blog` |
| 证据 | `artifacts/runs/10F/<run-id>/`，精选结论放 `artifacts/10F/` |
| 边界 | 仅在本机已收到对应公开发布指令时执行外部写入。沿用明确授权，遇到范围外的变化再报告。 |

把已核准的实现提交至 for-nobody/nobody-blog-source。让 for-nobody/for-nobody.github.io 继续托管原博客，只新增或更新 ihateit/index.html。此步骤本身就会使网页可从互联网访问。

先读适用的 AGENTS.md、仓库和 tasks 的 README、前置卡最新回填，核对工作树。以下路径均相对仓库根。若本地结构有变化，记录映射并沿用能满足目标的现有工具。保护原有未提交工作，不在任务卡、截图、命令日志里记录身份凭据或个人旋律数据。

## 动作前检查

1. 读取本机当前发布文档、09B 最终记录和 10E 清单。源仓库 [nobody-blog-source](https://github.com/for-nobody/nobody-blog-source)，发布仓库 [for-nobody.github.io](https://github.com/for-nobody/for-nobody.github.io)。核对 owner、origin、当前及目标分支、保护策略、Actions、最新远端 HEAD、实际 Pages 发布方式和自定义域名。若推源会自动触发发布，纳入同一次发布判断，避免再手工推第二次。不得沿用“空仓库首发”假设。
2. 记录旧发布 SHA、旧 /ihateit/ 状态、CNAME、.nojekyll、根 index、代表文章及 404 的基线。确认 `lab.for-nobody.com` 仍是正确的 HTTPS 源站；若已变化，调整上游和测试后重新核实，下游不得跟随未知主机。若授权仅本地或权限不足，完成离线 diff 和回滚草案，记录未推送。
3. 源仓库只暂存本项目相关变更，遵从本机既有分支或 PR 规范。确认不存在维护者其他进行中内容、交接包、日志、Cookie 或 secret。用普通提交和允许的推送方式，记录实际落到远端的源码 SHA。不能把临时工作树当作发布源。

## 受控发布

- 从实际入库的源码 SHA 构建，核对冻结哈希。发布仓库使用源码库外的独立工作目录和最新已部署分支。走经核实的原发布流程。若为分支根目录，默认只同步 `hexo-core/public/ihateit/index.html` 至该仓库 `ihateit/index.html`。若发布清单有受管元数据，仅按既有规范同步并记录必要差异。绝不全盘镜像删除、清空 Pages、改根 CNAME 或改域名设置。禁止 force push、reset --hard、未知行为的 hexo deploy。
- 用 `node .\ihateit\checks\pages.mjs <独立发布工作目录> lab.for-nobody.com` 核对。对照 `git diff --cached --name-status` 和 `git diff --cached --check`，在发布仓库检查 Git 换行转换后 staged blob 仍与冻结文件一致。若远端前进，取最新基线重做，不覆盖别人更新。只在已授权并且差异与预期一致时普通提交和推送，提交说明含源 SHA。目标已是同一版本时复核即可。
- 等实际 Pages 部署关联正确提交并成功。HTTPS GET `https://lab.for-nobody.com/ihateit/` 必须为 200、无跳转、Content-Type 正确、含应用标识且解压后 SHA 一致。确认直接 index 路径、根首页、归档、已存在的一篇文章、随机 404 和证书。记录实际 URL、时间、两库 SHA、工作流运行结果及回滚点。发布排队、权限不足或哈希仍旧时不切流。
- 回滚时只恢复本次修改路径，首次上线则移除新增文件。使用经授权的正常 revert 或后续提交，若后续还有其他变更需保留。若子域已接入，先配合 10G 解除错误入口或恢复上一可用版本。复查原博客与状态码。任务回填与归档若需要后续源码文档提交，保留原始源码 SHA 映射，避免误触发二次部署。

参考 [GitHub Pages 自定义域名限制](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/troubleshooting-custom-domains-and-github-pages)。单一分支站点根 CNAME 只存一个域名。

## 阻断验收

| 编号 | 可观察结果 | 状态 | 实际命令、数据、证据路径 |
|---|---|---|---|
| 10F-01 | 发布授权与冻结值匹配，两库、分支、工作流、旧发布点已核对 | PASS | 10E 清单 sha256(files) 22a4eb6c…，单页 29aa36ef…，已交审阅，本轮明确执行 10F。两库均 main 可写且无分支保护，源库无 Pages、工作流或 webhook，发布库为 main 根、lab 强制 HTTPS。旧版 4d1a708，新增两路径均为原站 404。`artifacts/runs/10F/git-20261227/baseline.txt`、`origin-20261227T013227520Z/`。 |
| 10F-02 | 源码远端提交已确认，发布 staged 路径与内容正确，博客根文件未动 | PASS | 远端 `b8b0ef1` 全新检出，`npm ci`、清理、构建、生产契约和 10E 全站清单一致。`pages.mjs`、`git diff --cached --check` 及 `check-pages-release.cjs --staged` 均通过，63 个 blob 一致，仅 `A ihateit/index.html`。`release-20261227-final/` 和 `git-20261227/`。 |
| 10F-03 | Pages 对应版本部署成功，直连源网页状态、标识、字节和原站回归通过 | PASS | Pages built、[运行 52038879763](https://github.com/for-nobody/for-nobody.github.io/actions/runs/52038879763) 成功。11:36 AEST HTTPS 两入口均为 200 HTML，0 跳转，标识、2,078,530 B 和 SHA 完全一致。首页、归档、Qt 第一篇和随机 404 与 09B 一致。11:37 Chrome 实走通过。见 `origin-20261227T013620848Z/`、`git-20261227/smoke.json`。 |
| 10F-04 | 已记录源 SHA → 发布 SHA → 网页 SHA，回滚操作可复现 | PASS | `b8b0ef1` → `6977b9c` → `29aa36ef…`。[发布与回滚记录](../../artifacts/10F/README.md) · [完整 SHA 和实测](../../artifacts/10F/release.json)。本地独立副本 `git revert --no-commit` 仅删除新增路径，树对象与 09B 一致，未回推。 |

## 执行记录与归档

- 开始 / 完成时间、时区、执行环境、基线与当前 Git 状态：2026-12-27 11:32–11:38 AEST。Windows，main 1281706，入场仅本阶段源码、证据与卡片待提交。按本轮完成 10E、10F 指令执行增量发布，范围为两库正常 Git 提交与推送，仅新增独立单页，不操作 Cloudflare 与域名。
- 实际改动、目录映射和取舍：10A–E 合并源码、原卡、索引、检查和精选证据随一次实现提交入库。`git diff --cached --check` 和推送预演通过。117 项变更，源码提交 `b8b0ef15315afcc5a804c1f68dc51c6237cfea95` 已普通推送并通过 `git ls-remote` 确认。源码目录外单独检出源码与 Pages，按 09B 手册核对文件、Git blob 和远端。
- 失败、修复、复测和已知限制：锁定依赖安装有弃用与未批准安装脚本提示，无构建差异。未变更 npm 授权、锁文件或线上配置。独立子域尚未接入。
- 结论、证据索引与下游交接：2026-12-27 11:36:09 AEST，Pages `6977b9c06860fbcaa5c3a8c97873c2315518ccbb` 部署成功，[源页](https://lab.for-nobody.com/ihateit/) 可用。保留 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec` 为回退点。后续源码文档提交不改变发布映射。[10G](../10G_IHATEIT_CLOUDFLARE_AND_LIVE_QA.md) 接手域名。

开工改为 `IN_PROGRESS`。在本卡逐行填 `PASS`、`FAIL` 或 `NOT RUN`，写明可核对证据。缺少关键条件时写 `BLOCKED` 和恢复步骤，卡留在原位，其余可独立事项继续。全部阻断项通过后标 `COMPLETED`，将本文件原名移至 `tasks/archived_tasks/`，禁止覆盖同名文件。同步修正相对引用、`tasks/README.md`、证据索引及相关根文档。按仓库惯例处理已跟踪与未跟踪卡，禁止创建第二张结项副本。
