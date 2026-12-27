# 10F · IHATEIT 首次增量发布

2026-12-27 11:36 AEST，[博客源站的 IHATEIT](https://lab.for-nobody.com/ihateit/) 已上线。[10E 全站清单](../10E/publication.json) · [两库、构建、HTTPS 与浏览器实测](release.json) · [10F 归档](../../tasks/archived_tasks/10F_IHATEIT_GITHUB_PAGES_RELEASE.md)

| 环节 | 可复核版本 |
|---|---|
| [源码实现](https://github.com/for-nobody/nobody-blog-source/commit/b8b0ef15315afcc5a804c1f68dc51c6237cfea95) | `b8b0ef15315afcc5a804c1f68dc51c6237cfea95` |
| [Pages 发布](https://github.com/for-nobody/for-nobody.github.io/commit/6977b9c06860fbcaa5c3a8c97873c2315518ccbb) | `6977b9c06860fbcaa5c3a8c97873c2315518ccbb` |
| [部署工作流](https://github.com/for-nobody/for-nobody.github.io/actions/runs/52038879763) | `52038879763`，11:36:09 Pages built，11:36:13 Actions success |
| 新增文件 | `ihateit/index.html`，2,078,530 B，SHA-256 `29aa36ef1b0f435c800451a836666fa961ff91fef849104ada65f4b1a509accd` |
| 全站 | 63 文件，共 4,052,609 B。清单内 files 的 SHA-256 为 `22a4eb6c8763d121bd93cffd062e7a88f34cfdd28e2e1ba170b663d71a25a606` |
| [回滚点](https://github.com/for-nobody/for-nobody.github.io/commit/4d1a70858b9e8f47642c2687474b20d8bbbe88ec) | `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`，原站 62 文件 |

## 发布过程

- 本轮指令覆盖 10E 和 10F。先交付单页与清单审阅，再执行两库增量发布。远端 owner 为 `for-nobody`，两个公开仓库均以 `main` 为默认分支，具备写权限，未设置分支保护。源仓库无 Pages、Actions 工作流或 webhook。发布仓库保留 GitHub Pages 的 `main` 根目录来源、`lab.for-nobody.com` 和强制 HTTPS。未操作 Cloudflare、DNS、Worker、证书或自定义域名。
- 实现提交只含本阶段源码、接入、任务卡和精选证据。未提交原交接包、参考页、用户存档、生成目录、依赖或原始运行目录。源码普通推送后以 `git ls-remote` 核对，再在源仓库外从远端重新检出该提交。两个新检出均设置仓库级 `core.autocrlf=false`。
- 在干净检出下按 [09B 手册](../09B/README.md#后续发布) 安装锁定依赖并构建。Node 26.13.1、npm 11.20.0、Hexo 8.1.2。npm 提示既有依赖弃用和 hexo-util 安装脚本未获准，保持原锁文件与 npm 设置。独立构建通过 `verify.mjs`、`test:release` 和 `inventory.cjs`，零文件差异。
- 独立 Pages 检出确认远端 HEAD 和旧树。使用 `scripts/check-pages-release.cjs` 的 `--plan`、`--staged` 和 `--commit`，同时执行 `pages.mjs` 和 `git diff --cached --check`。只同步上述一个文件，暂存与提交中的 63 个 blob 全部匹配，保留原 CNAME、空 .nojekyll、首页、404、文章与所有资源。两库均先做推送预演，再核实远端未前进后普通推送。追加的结项文档不作为网站构建源。
- 本机证据位于 `artifacts/runs/10F/`。其中 `git-20261227/` 记录提交、工作流与浏览器，`release-20261227-final/` 保存独立构建的生产契约，`origin-20261227T013227520Z/`、`origin-20261227T013620848Z/` 分别为发布前后 HTTPS 记录。JSON 时间为 UTC。

## 公网验收

通过系统信任验证，TLS 1.3，证书覆盖 `lab.for-nobody.com`，本次核对的证书有效期至 2027-03-09 UTC。所有探测均为 HTTPS GET，均无重定向。

| 路径 | 发布前 → 发布后 | 验收 |
|---|---|---|
| [单页目录](https://lab.for-nobody.com/ihateit/) 和 [显式 index](https://lab.for-nobody.com/ihateit/index.html) | 404 → 200 | `text/html; charset=utf-8`、`ihateit-city-v10`、gzip 解压后哈希与长度完全匹配 |
| [首页](https://lab.for-nobody.com/)、[归档](https://lab.for-nobody.com/archives/)、[Qt 第一篇](https://lab.for-nobody.com/2026/01/28/qt-01-first-project/) | 200 → 200 | 均与 09B 发布字节相同 |
| 随机不存在的目录 | 404 → 404 | 仍为 09B 的 11,001 B 自定义错误页 |

11:37:07 使用临时静音 Chrome 159 实际访问目录。WebGL2 启动、3 张图解码、播放、前进、日落 → 雪街 → 雨巷 → 日落和暂停均通过，未检测到额外 HTTP 请求、控制台异常或网络错误。

## 若需回退

在单独的本地副本以 `git revert --no-commit 6977b9c06860fbcaa5c3a8c97873c2315518ccbb` 演练。仅删除新增单页，`git write-tree` 得到 `c7b241cf0df97846fbbf59540fc6f338fcfc133a`，与 09B 原树一致。演练未推送。

真实回滚需届时授权。若独立子域已接入，先与 10G 配合恢复稳定入口。使用最新的 Pages main 干净检出，检查后续是否改过该路径。没有冲突时按上述方式只撤销本次提交，核对暂存差异，保留后续其他更新，普通提交、预演、推送并等部署成功。存在后续同路径变动时先审阅，按实际目标版本另做单路径修复。若回退到原 09B，可运行 `node ihateit/checks/origin.cjs artifacts/09B/publication.json` 验证，检查两条 IHATEIT 路径恢复旧 404，原站保持可用。

10G 已核对源站与 [10E 清单](../10E/publication.json)，使用该源页接入[独立子域](https://ihateit.for-nobody.com/)。见[绑定与验收记录](../10G/README.md)。离线文件、博客路径与独立子域之间没有自动存档迁移。
