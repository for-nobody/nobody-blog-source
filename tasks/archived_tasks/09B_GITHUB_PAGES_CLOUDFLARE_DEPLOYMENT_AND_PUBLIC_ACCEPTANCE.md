# Task 09B — GitHub Pages, Cloudflare and public release acceptance

- 阶段：Stage 3 / 公网正式发布
- 状态：`COMPLETED`
- 结项及正式上线验收：2026-12-09 14:31:25（Australia/Brisbane）
- 强制前置：[Task 09A](09A_PRODUCTION_READINESS_AND_RELEASE_VALIDATION.md) `COMPLETED`、维护者确认发布候选与此次发布操作
- 生产站点：`https://lab.for-nobody.com/`
- 源码仓库：`https://github.com/for-nobody/nobody-blog-source`
- 发布仓库：`https://github.com/for-nobody/for-nobody.github.io`
- Pages 发布来源：`main` / `/ (root)`，Deploy from a branch
- Cloudflare：`for-nobody.com` zone，仅为 `lab` 配置 DNS；首次发布采用 DNS only

## 1. 目标、权限和发布方式

本卡完成实际发布、域名配置、HTTPS、可回滚的后续发布流程及真实公网验收。读取 Task 09A 结果、已验收产物哈希、根 README 与任务管理规则。只在前置通过、维护者明确授权相应操作、实际 GitHub/Cloudflare 权限具备时修改外部状态。无权限时生成精确人工步骤，状态 `BLOCKED`，不要将指令准备好写成部署成功。不得索取或记录账户密码、2FA、PAT、SSH 私钥或 Cloudflare 密钥；优先使用维护者已有 Git 凭证和浏览器登录会话。不擅改账户级规则、邮件记录、根域名或其他子域名。

当前交接采用两个仓库。源码仓库包含 Hexo、文章、艺术资源和历史实验；发布仓库仅含 `hexo-core/public/` 内容。首发选择可审查的本地构建和受控普通 Git push，不增加跨仓库长效令牌，不切换到 Cloudflare Pages，不启用自动上线。之后可在维护者明确同意时另立 CI/CD 任务；GitHub Actions 在源码仓库的默认 GITHUB_TOKEN 不天然具有另一个仓库的写权限。

公开查询于 2026-12-09 显示发布仓库为空，但真实操作前必须重新检查 `git ls-remote` 及目标仓库设置，不能假定仍为空。

## 2. 构建、发布和回滚准备

1. 检查源码 HEAD、工作树、远端与 09A 审阅记录；保存实际源 commit、Node/npm 版本、构建命令、产物 SHA-256 和发布清单。重新执行干净构建和 release test，或使用哈希一致的已验收产物；出现差异必须重新验收。未提交源码不能冒充正式 commit；源码提交/推送按维护者授权完成。
2. 检查发布仓库实际 refs、默认分支、Pages 配置及目标权限。记录旧发布 commit（如果不存在记 FIRST RELEASE / empty）。备份发布仓库当前内容和可回滚 ref；首发为空则保留“无旧版本”的事实。不得擅自覆盖远端出现的其他内容。
3. 在源码仓库之外使用独立发布工作目录，clone 发布仓库或在真实空仓库创建 `main`。只将审核通过的 public 内容同步到工作目录根，包含隐藏 `.nojekyll`，排除 `.git` 和任何源码；仅清理经识别的旧生成文件，先 dry run 并审阅 diff。确保 `index.html`、`404.html`、`CNAME`、`.nojekyll`、`robots.txt`、`sitemap.xml` 以及所有所需资源存在，CNAME 精确为 `lab.for-nobody.com`。
4. 审阅 staged 文件及构建清单，普通 commit，commit message 关联源 SHA；维护者授权后普通 `git push -u origin main`（已有分支用普通 push）。不得 force push、reset --hard 或自动重写发布历史。如果现有 `hexo deploy` 可能强制更新远端，先核实实际行为；本卡默认不用该入口，不能把它和受控发布同时执行。明确调整 README 中旧 deploy 入口的风险/用途，避免后续误操作。
5. 记录实际发布 commit 与源码 SHA 的映射。建立可重复执行的发布脚本或具体操作文档，默认 dry-run/不 push，校验远端目标、分支、干净构建、清单、CNAME 与异常差异。未来更新顺序固定为：源码变更 → 测试 → 构建 → 审阅产物 → 发布 commit → 公网回归。发布和回滚均须授权。

## 3. GitHub Pages 域名归属与托管设置

推荐顺序：先验证 GitHub 账户域名归属；发布正确产物以创建 `main`；配置 Pages 的分支和自定义域名；然后新增 `lab` 的路由 DNS，最后签发并强制 HTTPS。不要在 GitHub 未绑定域名时长期留下指向 Pages 的孤立 CNAME。

### 3.1 验证域名归属（账户级）

1. 登录拥有 `for-nobody` 仓库的 GitHub 账户，进入个人 Settings → Pages（若实际所有者为组织，进入组织 Settings → Pages）。选择 Add a domain，验证 `for-nobody.com`，以保护根域及直接子域 `lab.for-nobody.com`；如维护者选择只验证 `lab.for-nobody.com`，记录该范围。
2. 复制 GitHub 实际给出的 TXT 名称和值，进入 Cloudflare zone 的 DNS → Records 添加 TXT。对于根域验证，名称通常类似 `_github-pages-challenge-for-nobody`（最终以 GitHub 提示和 Cloudflare FQDN 为准）；值必须来自真实页面，不能猜测。已验证时核对其状态和现有 TXT，避免重复创建。
3. 查询权威及公共 DNS TXT，回到 GitHub 点击 Verify，核实 Verified。长期保留验证 TXT，避免失去域名保护。验证 TXT 不是服务 API 密钥，但无须公开其完整值到仓库日志。

### 3.2 配置发布来源和自定义域名（仓库级）

在 `https://github.com/for-nobody/for-nobody.github.io/settings/pages`（登录并有管理权限）：

- Build and deployment → Source：Deploy from a branch。
- Branch：`main`；Folder：`/ (root)`；Save。
- Custom domain：`lab.for-nobody.com`；Save。
- 核对仓库根 CNAME 与 GitHub 设置一致，若设置自动生成 commit，正常 fetch/pull 后再继续发布，避免覆盖。DNS check 可能暂时失败，下一节配置后重查。
- Enforce HTTPS：证书准备就绪后启用，不能将待签发当成成功。

监视 Actions/Pages 部署真实结果及对应 commit；默认 `for-nobody.github.io` 访问可能重定向至自定义域名，按实际行为记录。禁止把源码仓库或 `hexo-core/` 目录设置为生产发布目录。

## 4. Cloudflare DNS 配置（不是 Cloudflare Pages）

打开 https://dash.cloudflare.com/ → 选择 `for-nobody.com` → DNS → Records。确认 zone 处于 Active，权威 NS 正确、无影响 `lab` 的冲突记录或规则。先记录旧值供回滚。只处理本次授权的 `lab` 和归属验证 TXT；不要修改根域、MX、SPF、DKIM、DMARC、邮件路由、其他网站域名或全局 SSL 设置。

| 字段 | 正确配置 |
| --- | --- |
| Type | CNAME |
| Name | lab |
| Target | for-nobody.github.io |
| Proxy status | DNS only（灰云） |
| TTL | Auto |

目标不带 `https://`、斜线、项目仓库名或路径；不能指向 `for-nobody.com`、`nobody-blog-source`、`solutions.for-nobody.com`。不同时为 lab 新增 A/AAAA 记录；检查并在确认后仅处理同名冲突项，避免 wildcard CNAME。不要对 lab 做 CNAME flattening（如存在影响该记录的 flatten 设置，先诊断，不擅改全域设置）。本阶段不启用橙云；Cloudflare 只做 DNS，TLS 由 GitHub Pages 终止，不配置 Cloudflare Flexible 或全域 HTTPS 重写。若 CAA 阻碍证书签发，按 GitHub 官方文档核对并经维护者批准最小修复，不盲目删除已有 CAA。

Windows PowerShell 示例（实际查询输出写回）：

```powershell
Resolve-DnsName for-nobody.com -Type NS
Resolve-DnsName lab.for-nobody.com -Type CNAME -Server 1.1.1.1
Resolve-DnsName lab.for-nobody.com -Type CNAME -Server 8.8.8.8
curl.exe -I https://lab.for-nobody.com/
curl.exe -I http://lab.for-nobody.com/
```

Linux/macOS 可用 `dig` 与 `curl`。确认公共递归和权威 DNS 的结果一致、GitHub DNS Check Successful、证书覆盖 `lab.for-nobody.com`，再勾选 Enforce HTTPS。DNS/证书可能需要时间；记录实际待处理状态，不能伪造时间或通过 `curl -k` 绕过验证。禁止临时禁用 HTTPS 验证作为上线方案。

## 5. 公网验收

在真实互联网域名执行，而不是仅访问 localhost。记录时间、测试网络、设备、源/发布 SHA、URL、状态码、TLS 检查、跳转链和页面证据。可行时用两个独立网络或外部探针验证，不可行记录覆盖缺口。

- HTTPS 首页 200，HTTP 跳转 HTTPS，无跳转循环；证书域名/有效期/可信链正确；`for-nobody.github.io` 的实际行为与 Pages 自定义域名一致。
- 验证首页、`/about/`、`/archives/`、`/projects/`、六篇文章、分类、标签和真实分页（如有），直接打开深链接、刷新、导航、前进后退、返回首页、CSS/JS/favicon/图片与正确 MIME 类型。根据实际路由清单逐条核对，不猜文章路径。
- 使用随机不存在的浅、深路径验证 HTTP 状态为 **404**，正确文案与首页入口，页面资源 200，无软 404/重定向首页；`/404.html` 直接访问 200 并不证明错误处理正确。
- `robots.txt` 和 `sitemap.xml` 200、可解析、生产绝对地址正确；sitemap 所有 URL 可达且 canonical 自洽；页面静态源码中无 example.com、预览 URL 和错误 canonical。分享元数据可解析，不保证即时搜索收录。
- 默认 Rupture、设计和启动动画保真、favicon 四文件、标签页三个状态与三秒恢复、无 JS 可读、键盘及移动浏览；无意外 Glass 专属请求，不公开主题切换入口，现有开发者实验入口如文档所示。测试浏览器 Console、Network、资源失败、混合内容、重载和缓存更新。
- InputFlow GitHub 外链及状态提示准确，未上线详情链接遵循 09A 的确认策略；不能以第三方站点不可达自动宣称域名未注册。无原稿、原图、证据、依赖、源码压缩包等被意外部署；检查目标仓库文件树、发布清单及若干不应存在路径的 404。公开源码仓库与网站文件隔离是不同事项。
- 冷/热缓存、桌面与移动性能记录 LCP、CLS 及有实际操作时的交互延迟；实验室值与真实用户 INP 分开，不能伪造公网真实用户数据。与 09A 基线比较并解释异常，不能通过删减 Rupture 动画强行过关。若缺少真实手机，记录浏览器模拟与真实设备的区别。
- 确认页面与产物清单对应；HTTPS 验收后提供可公开分享的正式 URL。Google Search Console、Bing Webmaster Tools 可由维护者选做：使用实际验证流程提交 sitemap，记录是否完成，不以收录速度作为发布阻断项，不自动加入分析跟踪。

## 6. 回滚与后续运行

若发现关键错误，停止继续推送，记录影响范围并通知维护者。在已有稳定旧版本时，通过正常 Git revert 或新 commit 恢复经过验收的旧发布文件，保留正确 CNAME/.nojekyll 与 DNS 归属；不得 force push。首次发布没有旧版本，需明确选择修复后重发或经授权临时停止 Pages/撤除相应 lab DNS，避免悬空域名；保留账户验证 TXT。DNS 回滚只恢复本次变动前的真实记录，不动其他服务。回滚后再做状态码、证书、域名与路由检查。

记录后续文章发布、项目数据更新、依赖升级、域名续期、证书检查、部署故障排查和回滚手册；在源码 README 写入真实生产 URL、发布方式和安全边界。首次发布不自动引入额外 CI/CD、Cloudflare 代理、Analytics、Worker 或 CDN 规则，未来单独评估。

## 7. 阻断验收与归档

| 编号 | 验收要求 | 状态 | 证据 |
| --- | --- | --- | --- |
| 09B-01 | 09A 结项、发布候选与维护者授权、工作树/权限检查 | PASS | 维护者接受 09A 并授权普通首推。135 个构建输入匹配已验收快照，发布仓库确认为空，当前权限为 ADMIN 且可推送。[源与权限证据][verification] |
| 09B-02 | 源 SHA、发布清单、普通 Git push 及实际发布 commit | PASS | 重新生成的 62 个文件逐字节匹配 09A。普通 `git push -u origin main` 创建远端 `main`，提交为 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`。GitHub 返回相同的 62 个文件对象。[发布清单][manifest] · [远端文件树][remote-tree] |
| 09B-03 | GitHub 域名归属验证、Pages main/root、部署成功 | PASS | 维护者确认个人账户已验证 `for-nobody.com`。首推后 GitHub 已显示 `main`、根目录、自定义域名 `lab.for-nobody.com`；最新 Pages 构建对应首推 SHA，状态为 `built`。[Pages 设置][pages-state] · [构建记录][pages-build] |
| 09B-04 | Cloudflare lab CNAME DNS only、公共 DNS 验证 | PASS | 维护者报告手动配置完成，GitHub DNS 检查通过。Cloudflare 两台权威 NS、本机、1.1.1.1 与 8.8.8.8 均返回 `lab.for-nobody.com → for-nobody.github.io`。DoH 复验一致。[DNS 证据][public-dns] |
| 09B-05 | 正确 HTTPS 证书、HTTP 重定向、Enforce HTTPS | PASS | Pages API 显示 `https_enforced: true`，证书状态 `approved`。实测 TLS 1.3、可信链及 SAN；HTTP 和 GitHub 默认域名的首页、深链均一次 301 至同路径 HTTPS。[Pages 与证书][public-pages] · [公网 HTTP][public-http] |
| 09B-06 | 公网路由、深链接、资源、真实 404 与 SEO 文件 | PASS | 62 个公开响应与发布清单逐字节一致，16 个 HTML、15 个 Sitemap URL 与 canonical 相符。随机浅、深路径及六条排除路径均返回真实 404 和自定义页。[公网 HTTP][public-http] |
| 09B-07 | Rupture 视觉交互、标签页状态、移动/无 JS、隐私安全及外链 | PASS | 公网 Chromium 242 个响应，验证入场、导航、标签页回归、移动、键盘、无 JS、Glass 隔离与受控资源失败。三秒复原实测 3003.7 ms。冷暖缓存性能及 InputFlow 外链复验通过。[浏览器][public-browser] · [性能与覆盖][public-acceptance] |
| 09B-08 | 发布手册、回滚方案与安全 dry-run 验证 | PASS | 只读检查结果为新增 62、覆盖 0、移除 0。暂存与提交的 Git 文件对象均通过清单校验，普通推送 dry-run 退出 0。已记录首发无旧版本的回滚边界。[复制计划][copy-plan] · [推送预演][dry-run] · [手册][handoff] |
| 09B-09 | 维护者实际公网审阅、确认正式上线 | PASS | 2026-12-09（Australia/Brisbane），维护者确认「已审阅，确认上线并归档」。[确认记录][maintainer-review] |

证据目录 `artifacts/runs/09B/<run-id>/`；精选报告 `artifacts/09B/`。不把账户截图、token 或隐私内容写入公开源码仓库。缺少权限、DNS 传播、证书待签发、关键测试无法执行均须真实标注 `BLOCKED` / `IN_PROGRESS` 和具体下一步。全部阻断项 PASS 且维护者确认后，更新根 README、`tasks/README.md`、`artifacts/README.md`，本卡标为 `COMPLETED`，移动至 `tasks/archived_tasks/`，修复相对引用，保留失败及历史证据。正式上线日期以实际公网验收时间为准；不虚构版本号或发布日期。

## 8. 官方参考（开工时复核）

- GitHub Pages 发布源：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- 自定义域名：https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- 验证域名：https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages
- HTTPS：https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
- Cloudflare DNS 代理：https://developers.cloudflare.com/dns/proxy-status/
- Hexo 部署：https://hexo.io/docs/one-command-deployment

## 9. 执行记录

### 9.1 授权与开工状态

2026-12-09（Australia/Brisbane），维护者确认 09A 已结项，授权本轮首次普通推送至 `for-nobody/for-nobody.github.io` 的 `main`，推送后暂停，由维护者操作 Pages 和 Cloudflare。维护者报告个人账户已显示 `Successfully verified for-nobody.com` 与 `Verified`，验证 TXT 将长期保留。记录中不包含 TXT 值。

开工源码 HEAD 为 `bf8cdc3792abf28fbd43cc9ebce14c096c57eed6`，09A 的已审阅源码改动留在原工作树。工作树的 135 个构建输入与 09A 快照匹配。为建立真实的源码提交，在仓库之外的独立副本创建本地快照 `2cd618a7277497d44847defd8ca54cb1b843bb7e`。原源码仓库的分支和远端未执行 commit 或 push。快照 bundle 可基于上述父提交恢复。 [开工状态](../../artifacts/runs/09B/first-push-20261209T032505332Z/opening.json) · [本地源码 bundle][source-bundle] · [bundle 验证](../../artifacts/runs/09B/first-push-20261209T032505332Z/source-bundle-verify.log)

使用 `git ls-remote --symref`、`gh repo view` 和 GitHub REST 只读核对。发布仓库无 refs、API 默认分支为 `main`、Pages 起初未启用，权限为 ADMIN 且 `push=true`，规则集列表为空。Pages API 开工时返回 HTTP 404。首发前没有旧发布 commit、内容树或可回滚版本。 [远端 refs](../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-before.txt) · [远端元数据](../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-rest.json) · [权限](../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-repository.json) · [规则集](../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-rulesets.json)

### 9.2 构建与首次推送

| 命令或校验 | 实际结果 |
| --- | --- |
| 独立源码副本上的 `npm ci`、`npm run clean`、`npm run build` | 0 / 0 / 0。Node v26.13.1、npm 11.20.0、Hexo 8.1.2，锁文件 SHA-256 保持一致。生成 62 个文件，共 1,974,079 字节。与 09A 清单中的路径、字节数、SHA-256 和路由元数据逐项一致。 [构建退出码](../../artifacts/runs/09B/first-push-20261209T032505332Z/build-results.txt) · [发布清单][manifest] |
| `npm run test:release`、`npm test`、`node art_resources/verify.cjs` | 0 / 0 / 0。生产与子路径契约、9 项拒绝夹具和真实 Chromium 本地 404 通过，36 项 Node 测试及两套资源清单通过。 [契约][release-test] · [单测](../../artifacts/runs/09B/first-push-20261209T032505332Z/test-unit.log) · [素材](../../artifacts/runs/09B/first-push-20261209T032505332Z/verify-art.log) |
| 独立发布检出、`check-pages-release.cjs --plan`、`--staged`、`--commit` | 复制计划仅新增 62 个文件，覆盖和移除均为 0。逐一核对暂存和提交对象的路径、字节数与 SHA-256。发布目录为静态文件，含根级 CNAME、.nojekyll、404.html、robots.txt 和 sitemap.xml。 [复制计划][copy-plan] · [暂存差异](../../artifacts/runs/09B/first-push-20261209T032505332Z/staged-diff.log) · [提交验证](../../artifacts/runs/09B/first-push-20261209T032505332Z/commit-verification.json) |
| `git push --dry-run --porcelain origin main`、`git push -u origin main` | 0 / 0。推送预演与正式推送均显示新分支 `main`。首次发布提交为 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`，提交时间为 2026-12-09 13:31:05（Australia/Brisbane）。 [推送预演][dry-run] · [推送日志](../../artifacts/runs/09B/first-push-20261209T032505332Z/push.log) |
| 推送后 `git ls-remote` 和 GitHub Git Tree API | 远端 `main` SHA 与本地发布 commit 一致。GitHub 文件树 `c7b241cf0df97846fbbf59540fc6f338fcfc133a` 未截断，62 个文件对象及字节数逐项一致。 [远端 ref](../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-verified.log) · [远端文件树][remote-tree] |

Windows 默认沙箱身份与 Git 独立检出的创建身份不同，首次只读检查触发 Git 的所有者保护。改用同一已授权身份后通过，未调整全局 Git 信任配置。PowerShell 首轮读取中文 JSON 时使用了系统默认编码，随后显式用 UTF-8 读取，清单和待发布内容均未修改。推送前再次查询远端，仍无 refs。

### 9.3 首推后的 Pages 与 DNS 基线

首推后 GitHub 自动显示 Pages 来源为 `main` 的根目录，自定义域名为 `lab.for-nobody.com`。最新 Pages 构建在 2026-12-09 13:31:36（Australia/Brisbane）报告 `built`，对应首推 commit。本轮只读取设置，Pages 与 Cloudflare 的配置未由本轮修改。GitHub 返回 `https_enforced: false`，本机解析器对 `lab.for-nobody.com` 的 CNAME 查询在首推前后均返回 NXDOMAIN。此前账户验证 TXT 按维护者安排长期保留。 [Pages 设置][pages-state] · [Pages 构建][pages-build] · [DNS 记录][dns-after]

首推后按维护者要求暂停，由维护者完成 DNS 与 HTTPS 设置。首次发布无可复原的旧版本，发布及回滚方案见手册。 [配置与后续发布][handoff]

### 9.4 公网验收与结项

维护者确认手动配置完成，GitHub DNS 检查通过。公开权威 DNS 与两个递归解析器返回 DNS-only CNAME 的期望结果，验证 TXT 按维护者安排保留。GitHub Pages 仍部署 `4d1a70858b9e8f47642c2687474b20d8bbbe88ec`，证书已签发，HTTPS 强制跳转已启用。Node 和 curl 均以默认信任验证通过，叶证书覆盖 `lab.for-nobody.com`，有效期至 2027-03-09 02:58:52 UTC。 [DNS][public-dns] · [Pages][public-pages] · [TLS 链与跳转][public-http]

| 验证范围 | 实测结果 |
| --- | --- |
| 公网 HTTP 与发布完整性 | 对正式地址逐文件发起请求，62 个文件均 HTTP 200 且 SHA-256 与首推清单一致。核对 HTML、CSS、JS、WebP、四种 favicon 和 XML 的 MIME。HTTP 与 GitHub 默认域名的首页和一条深链均一次 301、最终 HTTPS 200。外部 Jina Reader 探针获取首页返回 200 和 `nobody-lab` 标题。 |
| 路由、404 与索引 | 16 个 HTML 页面逐一核对静态标题及分享元数据。Sitemap 有 15 条 URL，与 canonical 集合一一匹配。随机浅、深路径均真实 404；六条源码、原图目录、证据及依赖等排除路径返回相同自定义 404。Robots 和 Sitemap 公网返回 200。 |
| 公网 Chromium | 1440 桌面和 390 移动视口覆盖入场、归档筛选、文章锚点、前进／后退、刷新、默认 Rupture、真正多标签页三秒复原、键盘返回首页、禁用 JS 和隐藏 Glass 的控制台入口。普通访问保持主题隔离。242 个响应中只有预期 404，随机路径 HTTPS 正常，无意外网络和控制台错误。受控阻断 Rupture 模块一次，正文可读，恢复请求后交互恢复。favicon 条件请求返回 304。 |
| 外链与公开范围 | InputFlow GitHub 公网 200，详情域名本次仍未解析，公开页面保留「详情页建设中」。发布仓库无额外提交，公网 62 个已许可产物与同一 SHA 完全一致。 |
| 实验室性能 | 复用 09A 同一 Chromium 流程与移动节流参数。三条移动 Rupture 路线冷缓存 LCP 中位数为 992–1628 ms，热缓存为 280–396 ms。全部场景 CLS 最高 0.006。桌面正文联合 Event Timing 最高 264 ms，与 09A 同一场景一致且对应样本无长任务。独立五次键鼠复测最高 32 ms。移动正文和隐藏 Glass 的交互采样较 09A 高，分别为 88 ms 和 152 ms，保留实测数据。移动端使用 Chromium 模拟，真实用户 INP、真实设备及可选搜索引擎提交本轮未测。 |

浏览器验证在真实 Chromium 中通过 Chrome DevTools Protocol 执行，延迟数字为实验室值。独立外部探针另行核对了正式首页可达，完整路由和交互矩阵在本机网络运行。 [公网验收与性能][public-acceptance] · [原始浏览器报告][public-browser] · [独立目录复测][public-outline]

维护者完成实际公网审阅，回复「已审阅，确认上线并归档」。09B-01 至 09B-09 全部通过，正式验收完成时间为 **2026-12-09 14:31:25（Australia/Brisbane）**。本次复验使用既有发布 SHA，未发生额外推送或账户设置修改。 [维护者确认][maintainer-review] · [验收索引][handoff]

[verification]: ../../artifacts/09B/verification.json
[manifest]: ../../artifacts/09B/publication.json
[handoff]: ../../artifacts/09B/README.md
[source-bundle]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/source-snapshot.bundle
[release-test]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/test-release.log
[copy-plan]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/copy-plan.json
[dry-run]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/push-dry-run.log
[remote-tree]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-tree-verification.json
[pages-state]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/remote-after-pages.txt
[pages-build]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/github-pages-latest-build.json
[dns-after]: ../../artifacts/runs/09B/first-push-20261209T032505332Z/lab-dns-after.txt
[public-dns]: ../../artifacts/runs/09B/public-20261209T042223181Z/dns.json
[public-pages]: ../../artifacts/runs/09B/public-20261209T042223181Z/pages-verified.json
[public-http]: ../../artifacts/runs/09B/public-20261209T042223181Z/public-http.json
[public-browser]: ../../artifacts/runs/09B/public-20261209T042223181Z/chromium-functional/browser.json
[public-outline]: ../../artifacts/runs/09B/public-20261209T042223181Z/public-outline.json
[public-acceptance]: ../../artifacts/09B/public-acceptance.json
[maintainer-review]: ../../artifacts/runs/09B/public-20261209T042223181Z/maintainer-confirmation.json
