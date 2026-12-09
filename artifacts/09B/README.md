# 09B · 正式发布与公网验收

2026-12-09 14:31:25（Australia/Brisbane），nobody-lab 完成公网验收。维护者已审阅并确认上线，09B 状态为 `COMPLETED`。正式域名的 62 个文件响应均与审阅清单逐字节一致。 [正式站点](https://lab.for-nobody.com/) · [发布提交](https://github.com/for-nobody/for-nobody.github.io/commit/4d1a70858b9e8f47642c2687474b20d8bbbe88ec) · [归档任务](../../tasks/archived_tasks/09B_GITHUB_PAGES_CLOUDFLARE_DEPLOYMENT_AND_PUBLIC_ACCEPTANCE.md)

## 公网证据

- GitHub Pages 从 `main` 根目录构建，自定义域名为 `lab.for-nobody.com`，**Enforce HTTPS** 已启用。Cloudflare 的 `lab` 记录为 DNS only CNAME，目标 `for-nobody.github.io`，保留域名验证 TXT。两台权威 NS、Cloudflare 和 Google 公共递归 DNS 均核对通过。 [Pages 记录](../runs/09B/public-20261209T042223181Z/pages-verified.json) · [DNS 原始记录](../runs/09B/public-20261209T042223181Z/dns.json)
- 公网验收覆盖 16 个 HTML 路由、15 个 Sitemap URL、62 个文件字节比对，以及随机浅、深路径和排除路径的真实 404。TLS 信任链和默认域名重定向通过。 [公网 HTTP](../runs/09B/public-20261209T042223181Z/public-http.json)
- 真实 Chromium 覆盖 Rupture 三段入场、浏览器前后退、15 个移动视口路由、无 JS 与键盘 404、标签可见性和隐藏 Glass。标签复原实测为 3003.7 ms。移动节流 Rupture 冷缓存 LCP 中位数为 992–1628 ms，全部场景 CLS 最高 0.006。桌面目录联合样本最高 264 ms，与 09A 一致，独立五次复测最高 32 ms。数值为实验室测量。 [公网验收总表](public-acceptance.json) · [Chromium 原始结果](../runs/09B/public-20261209T042223181Z/chromium-functional/browser.json)
- 公网实拍与维护者确认原文。 [桌面首页](screenshots/public-home-desktop.png) · [移动首页](screenshots/public-home-mobile.png) · [移动项目页](screenshots/public-project-mobile.png) · [无 JS 真 404](screenshots/public-404-no-js.png) · [确认记录](../runs/09B/public-20261209T042223181Z/maintainer-confirmation.json)

## 首推证据

- 开工时远端无 refs，没有可回滚的旧发布版本。施工使用独立源码副本，本地源码快照为 `2cd618a7277497d44847defd8ca54cb1b843bb7e`，父提交是源码仓库 `bf8cdc3792abf28fbd43cc9ebce14c096c57eed6`。 [源码 bundle](../runs/09B/first-push-20261209T032505332Z/source-snapshot.bundle) · [验收汇总](verification.json)
- 发布 commit 为 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`，GitHub 文件树为 `c7b241cf0df97846fbbf59540fc6f338fcfc133a`。清单 SHA-256 为 `fd8e143ed29bf4bd6dc1ed676002cdc4dec868aa21357ee0d955bd4270acf905`。 [发布清单](publication.json) · [远端核对](../runs/09B/first-push-20261209T032505332Z/remote-tree-verification.json)

## 后续发布

文章维护在 `hexo-core/source/_posts/`，项目数据维护在 `hexo-core/source/_data/projects.yml`。先审阅并记录实际源码提交。依赖更新时保留锁文件、复核 npm audit 和构建差异，再从该源码的干净检出运行下列命令。每次运行指定独立的 `RELEASE_EVIDENCE`。

```powershell
npm.cmd --prefix hexo-core ci
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
npm.cmd --prefix hexo-core run test:release
```

维护者审阅构建及 `test:release` 的 `publication.json` 后，准备一份批准的发布清单。清单使用 `production`、`totalFiles`、`totalBytes`、`files` 和 `fileInventorySha256` 字段。后者是对发布契约报告中按路径排序的 `files` 数组按 `JSON.stringify` 序列化后的 UTF-8 SHA-256。原样保留每个文件的路径、字节数与哈希。 [首发清单例](publication.json)

在源码仓库之外新 clone 发布仓库的 `main`，确认本地 HEAD 等于刚查询的远端 `main`，并记录此 SHA 为回滚点。从源码仓库根运行以下只读校验。 `$manifest`、`$public` 和 `$pages` 分别为批准清单、干净构建目录和独立发布检出的路径。

```powershell
git -C $pages remote get-url --push origin
git -C $pages ls-remote origin refs/heads/main
node scripts/check-pages-release.cjs $manifest $public $pages --plan
```

审阅计划中的新增、更新和移除。仅按批准清单同步生成文件，保留 `.nojekyll`、CNAME 及仓库元数据。只移除计划中确认属于上一版的生成文件，遇见清单外内容时先核实来源。准备真实发布提交前执行后续核对。

```powershell
git -C $pages add --all -- .
git -C $pages diff --cached --stat
node scripts/check-pages-release.cjs $manifest $public $pages --staged
```

普通 commit 关联实际源码 SHA 和清单 SHA-256。再次验证提交对象及远端变化，先用 `git push --dry-run` 做预演。每次正式推送都在获得本次发布授权后执行普通 `git push origin main`。推送后核对远端 SHA、Pages 最新构建与公网路由。旧 Hexo Git deployer 会执行 `--force`，受控发布流程使用上述命令。 [只读校验脚本](../../scripts/check-pages-release.cjs)

## 回滚与运行检查

- 首发没有旧版本。遇关键问题时暂停继续推送，诊断后正常提交修复。若需下线，经授权临时停用 Pages 或恢复本次 `lab` DNS 的旧状态，保留账户验证 TXT。随后复查域名、证书和路由。
- 后续版本出现回归时，经授权使用普通 revert 或新提交恢复经核验的旧发布内容，保留正确的 CNAME、.nojekyll 和归属保护。推送后核对 Pages 的构建 SHA，再复查公网。
- 域名续期在维护者管理的注册账户中核对。证书或跳转异常时，检查 `lab` CNAME、Cloudflare 灰云、Pages 的 DNS 检查与证书状态。使用默认 TLS 验证探测 HTTPS，并分别查看首页、深路径 404 和爬取文件。 [完整验收范围](../../tasks/archived_tasks/09B_GITHUB_PAGES_CLOUDFLARE_DEPLOYMENT_AND_PUBLIC_ACCEPTANCE.md#5-公网验收)
