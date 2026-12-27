# IHATEIT 10G · 正式域名与 Cloudflare Worker

[独立入口](https://ihateit.for-nobody.com/) · [GitHub Pages 源页](https://lab.for-nobody.com/ihateit/) · [部署与 HTTP 数据](release.json) · [DNS 验收](dns.json) · [Chrome 验收](browser.json) · [操作手册](../../README.md#ihateit-更新与复测) · [10G 原卡](../../tasks/archived_tasks/10G_IHATEIT_CLOUDFLARE_AND_LIVE_QA.md)

2026-12-27，以下时间均为 AEST（UTC+10）。首版已部署，10G-01 至 10G-04 全部通过，原卡已归档。

## 部署映射

| 项目 | 实际结果 |
|---|---|
| 应用 | [10F](../10F/README.md) 的源码 `b8b0ef1`，Pages `6977b9c`，`ihateit/index.html` 2,078,530 B。只读复核 [Pages 工作流](https://github.com/for-nobody/for-nobody.github.io/actions/runs/52038879763) 与 Git blob |
| 工具 | 本机 `main` 基线 `1de635d`，Worker 与示例配置未变。私有工具包锁定 Wrangler 4.177.0。12:10 起重新核对已登录账户、Zone、DNS、Workers Free、无同名 Worker 和路由冲突 |
| 执行 | 12:14:43 再查 API 确认为空。12:14:53–57 在 `ihateit/edge/` 交互式 PowerShell 执行 `.\node_modules\.bin\wrangler.cmd deploy --config wrangler.toml`。三个标准流均为 TTY，CI 关闭，未使用管道、自动确认或覆盖参数 |
| 服务 | `ihateit-city`，production，兼容日期 `2025-09-01`，版本 1，流量 100% |
| 版本 | `880a4fa0-2b7f-41fb-85d6-f5cb93b6858b`，创建时间 12:14:56 |
| 部署 | `b2148662-2200-4152-a512-f14475dc7939`。12:15 与 12:23 分别只读核对部署及版本。单个 Custom Domain，0 条普通 Worker Routes，0 个资源绑定，`workers.dev` 与 `preview_urls` 均关闭 |
| 变更边界 | 控制台 DNS 记录数 2 → 3，只增加 `ihateit.for-nobody.com` 的 Worker 代理记录。原 `lab` CNAME 保持 DNS only，归属验证 TXT 保留。未改 Pages、根域、全局 SSL/TLS、安全、缓存或套餐 |
| 监控 | 约 12:22，Worker Overview 过去 24 小时显示 Invocations 194、CPU Time 333 µs、Errors 0。包含该服务所有流量。详细 Metrics 面板当时没有分位数样本，不能将总览数值当成 P99 或单次 CPU 上界。未启用日志、跟踪或付费服务 |

## 公网验收

- **解析与证书**　首轮权威 A、AAAA 已生效，系统及 Google 部分递归节点曾返回 ENOTFOUND。12:15 使用两条权威 IPv4 直验 HTTPS HEAD 均为 200。12:17 起使用正常解析完成 HTTP 和浏览器复验。12:24 Google DoH 的 AAAA 负缓存仍有 1,225 秒。缓存自然过期。12:44:49、12:45:34、12:46:19 三轮，系统、1.1.1.1、8.8.8.8 与两台权威 NS 均返回 A 和 AAAA。12:46:32 再查，Google 与 Cloudflare 的 DNS over HTTPS 也均通过。未清理缓存或更改系统解析。TLS 1.3 证书链受信，SAN 明确覆盖 `ihateit.for-nobody.com`，所见签发方 WE6，有效期至 2027-02-25 00:17:14 UTC。未跳过证书验证。
- **HTTP**　12:17:26 和 12:46:32 两轮各 19/19，首轮节点 SYD。根 GET、HEAD 200，HEAD 无正文。HTTP 和显式 index 均在同一主机上 308 至 HTTPS 根，查询原样保留。额外路径和任务卡、证据、原型、Worker 路径 404，POST 405 且允许 GET、HEAD。错误响应均无正文且不可缓存。
- **正文**　带参及不带参 GET、浏览器三次加载、源页与 10F 均为 SHA-256 `29aa36ef1b0f435c800451a836666fa961ff91fef849104ada65f4b1a509accd`。标记 `ihateit-city-v10`，唯一 canonical 指向独立入口。实测 Worker 对本次 Node 客户端返回未压缩 HTML，源页 gzip。两端传输大小可以不同。
- **Chrome**　12:19 与 12:25 初验，Chrome 159.0.8154.113，1280 × 720，DPR 1，使用项目测试工具启动独立临时配置。首屏日落与三张内嵌图解码、WebGL2、中文 → 英文 → 中文及刷新保留均通过。验证原生指针锁定、Esc、前进、日落 → 雪街 → 雨巷 → 日落、隐藏与恢复界面。三次顶层导航均停在独立域根路径，无额外 HTTP 请求、跨站请求、控制台错误或网络错误。
- **复测**　12:46:39 启动的一轮在按键切入雪街时超时，未确定原因。检查脚本原先发送的数字和字母键虚拟键码均为 0，已补齐并增加失败时的视图、焦点及 WebGL 状态诊断。12:47:30 至 12:48:59 连续三轮完整通过。三次加载逐次比对浏览器收到的正文。未修改应用或再次部署。失败轮和通过轮均收录在[浏览器证据](browser.json)。
- **音乐与存储**　浏览器输出静音。第二轮 Web Audio 时钟推进 1.16 秒，观察到 67 个音源节点。生成新旋律、暂停恢复、静音切换、点赞、刷新后的喜欢列表、按记录重播、取消并再次点赞均通过。只记录数量和测试结果，未导出旋律或录音。未做人耳听感或手机实机验收。独立域有独立浏览器存储。
- **原站**　双站 Chrome 联验覆盖首页、归档、Qt 第一篇、404。双站无互跳。部署前和部署后两轮各六条 HTTPS 探测均与 [10E 清单](../10E/publication.json) 的状态及字节一致，本地 63 项文件清单无变化。

| [日落之后](scene-0.jpg) | [北境积雪](scene-1.jpg) | [楼间污巷](scene-2.jpg) |
|---|---|---|
| ![独立域日落码头](scene-0.jpg) | ![独立域积雪街道](scene-1.jpg) | ![独立域雨巷](scene-2.jpg) |

截图直接取自正式页面，使用 H 临时隐藏界面，未修改线上代码。

## 后续维护与回退点

1. 网页由 Pages 提供，入口方法及安全响应由 Worker 提供。两者独立更新。在[根手册](../../README.md#ihateit-更新与复测)运行验源、DNS、HTTP 和 Chrome 脚本。更新网页时改用新清单及匹配的源码检出，保留本次历史证据。
2. 更新 Worker 前，在单独的本地交互终端确认 `whoami`、`deployments list` 和本机配置。当前预期是该服务持有自己的一个生产域名。重新预演后仅在明确授权内发布，不接受外部资源替换。记下变更前后版本、流量、域名及 Pages 提交并复测。
3. 后续更新若损坏 Worker，当前版本 `880a4fa0-2b7f-41fb-85d6-f5cb93b6858b` 可作为候选恢复点，配套 Pages `6977b9c`。确认版本仍可用且接口兼容后再按授权回退，独立核查绑定与 DNS。若需完全撤回首次接入，原状态是无该 Worker、无该主机 DNS、无旧版本。只撤回本次专属绑定并检查自动记录，保留正常的 lab 入口。未执行回滚。
4. 本机原始报告位于 `artifacts/runs/10G/`。部署前后服务摘要在 `live-20261227T0210Z/`，源站在 `origin-20261227T021034131Z/`、`origin-20261227T022023710Z/`，HTTP 在 `https-20261227T021726607Z/`，Chrome 在 `chrome-20261227T021936694Z/`、`chrome-20261227T022544601Z/`。最终复验见 `dns-20261227T024631597Z/`、`https-20261227T024632354Z/`、`origin-20261227T024636097Z/` 及 `chrome-20261227T0247*`、`chrome-20261227T0248*`。长期证据只保留脱敏汇总与隐藏界面的三景截图。

## 第一阶段预检快照（11:45–12:05）

2026-12-27 AEST（UTC+10），Windows，Node 26.13.1，npm 11.20.0。源码基线 `main` / `origin/main` 均为 `1de635d`，开工时无本地改动。以下保留实际部署授权前的观察。

**第一阶段结束时预检通过，按要求暂停。** 正式入口选定 `https://ihateit.for-nobody.com/`，检查时没有 DNS 解析、Worker 版本或专属绑定。当前可访问 [GitHub Pages 源页](https://lab.for-nobody.com/ihateit/)。本次仅完成 OAuth、只读核查与本地预演。未改云端服务、DNS、博客 CNAME、全局 SSL/TLS、套餐或 GitHub 内容。

### 发布基线

- 11:46 通过 GitHub CLI 读取 Pages 配置、构建、提交与文件。公开仓库 `for-nobody/for-nobody.github.io` 的 `main:/` 状态为 `built`，强制 HTTPS，CNAME 仍是 `lab.for-nobody.com`。[Pages 工作流 52038879763](https://github.com/for-nobody/for-nobody.github.io/actions/runs/52038879763) 成功，对应提交 `6977b9c06860fbcaa5c3a8c97873c2315518ccbb`。单页 Git blob 为 `8a98f6ec316095ba258b8c5525c9498caacb6e50`。
- 两次本地构建相同，博客 63 文件符合 [10E 清单](../10E/publication.json)。[10F 记录](../10F/release.json)、本地构建与公网解压后 HTML 均为 2,078,530 B，SHA-256 为 `29aa36ef1b0f435c800451a836666fa961ff91fef849104ada65f4b1a509accd`。
- 6 次 HTTPS 探测全部符合清单，证书校验通过，无跳转。`/ihateit/` 和 `/ihateit/index.html` 均为 200、HTML、gzip，含 `ihateit-city-v10`。首页、归档、Qt 第一篇均为 200，随机路径为原站 11,001 B 的 404。博客各页字节未变。

### Cloudflare 原配置快照

初始未登录。通过本地 Wrangler 的浏览器 OAuth 和 Windows 密钥环完成授权。`whoami` 确认 OAuth 有效，唯一可见账户与 Zone 归属一致。授权包含 Worker 脚本和路由写入范围，本阶段对业务资源只发起读取。部分 DNS、规则、Access 和订阅接口返回 403，以下对应项由已登录控制台只读补查。未增加额外权限，未把令牌、账户标识、验证 TXT 内容或浏览器截图写入项目。

| 范围 | 预检结果 |
|---|---|
| Zone | `for-nobody.com`，Active、Full 接管、未暂停，Free Website。权威 NS 为 `robin.ns.cloudflare.com` 和 `leonidas.ns.cloudflare.com` |
| DNS | 控制台共 2 条，`lab` CNAME → `for-nobody.github.io`，DNS only，另有一条归属验证 TXT。无同名或通配记录。系统解析器、1.1.1.1 和两台权威 NS 对目标及随机同级主机查询 A、AAAA、CNAME 均返回 ENOTFOUND，均确认 lab 的 CNAME |
| Worker 与路由 | 账户脚本 0，Custom Domains 0，本区 Worker Routes 0。无同名 `ihateit-city`，无可复用转发或捕获 lab 的路由 |
| 转发与缓存 | 单条重定向 0/10，批量重定向列表 0/5，Page Rules 0/3。Cache Rules 与 Cache Response Rules 均为 0 条启用 |
| 安全与证书 | 自定义安全规则 0/5，限流规则 0/1。默认防护仍适用。Access 显示初次设置，未见登录拦截。SSL/TLS 为 Full，自动模式开启，现有 `*.for-nobody.com` Universal 证书 Active。独立域的实际证书和 HTTP 跳转链待接入后单独验收 |
| 用量 | 控制台确认 Workers Free，检查时当日请求 0/100,000。没有开启付费服务 |

### 路由与预演

[Worker](../../ihateit/edge/worker.mjs) 和[示例配置](../../ihateit/edge/wrangler.example.toml) 未修改。本机确认无旧配置后复制为受忽略的 `wrangler.toml`，逐字节相同。服务 `ihateit-city`，兼容日期 `2025-09-01`，关闭 `workers_dev` 与 `preview_urls`。只配置一个精确的 [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)，由 Cloudflare 在实际绑定时管理所需 DNS 和证书。保留 lab、根域和验证记录，不添加第二条 GitHub CNAME、通配路由或额外公开入口。

- `wrangler deploy --dry-run` 正常退出。1.76 KiB，gzip 0.88 KiB。元数据只含入口 `worker.mjs`，无外部依赖、静态文件或额外资源绑定。输出提示 `No bindings found` 与单独配置的自定义域并不冲突。
- 预演生成的 `worker.js` 为 1,798 B，SHA-256 为 `064fe0c3a96d3a7f1f71587532b68c9ff5691f8965595087706785936f240562`。本地 Node 加载该模块通过 12 项测试，只有两次 HTTPS GET 访问真实 lab 源页。
- 根路径 GET 与 HEAD 均为 200，HEAD 无正文。两者固定 GET 到 `https://lab.for-nobody.com/ihateit/`，不转发查询、Cookie、Authorization 或 Referer。GET 正文哈希与 10F 一致，canonical 为正式入口。HTTP 和 `/index.html` 均 308 到同主机 HTTPS 根并保留查询，其他主机或路径 404，POST 405 且仅允许 GET、HEAD。
- 模拟源站跳转、404、缺标记的 200、错误响应类型和断网，均返回不可缓存的 502。以上覆盖本地模块行为。当时尚未测试真实边缘执行、发布权限、DNS 传播和浏览器表现。后续结果见[公网验收](#公网验收)。

### 容量与回滚

[Workers Free 限制](https://developers.cloudflare.com/workers/platform/limits/) 为每日 100,000 次请求、单次 HTTP 请求 10 ms CPU、每个隔离实例 128 MB。实际边缘 CPU 和并发内存尚无样本。单页内嵌素材，正常打开只需一次文档请求。额外路径也会消耗 Worker 请求额度。现有 GET 和 HEAD 均会完整回源并缓冲 HTML。两次实测 gzip 正文各为 1,497,601 B，若每月 1 万次按此大小回源，约 15 GB，未压缩约 20.8 GB。此为容量情景，暂无独立域访问历史。[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) 每月 100 GB 软带宽限制也覆盖原博客。接入后先观察实际流量、压缩、缓存和 CPU，保留现有重新验证策略。

1. **接入前** 再查 Pages 最新提交、源页哈希、账户、套餐、服务名、精确和通配 DNS、现有路由与域名。只在获得部署授权后操作。检查锁定版 Wrangler 4.177.0 的 `wrangler-dist/cli.js` 中 `publishCustomDomains` 发现，非交互输出会启用 `override_existing_origin` 和 `override_existing_dns_record`。实际接入建议使用交互式终端，避免管道或自动确认。若要求覆盖、删除、扩域或升级，停止并复核。预演无法验证写权限。
2. **首次接入失败** 基线无旧 Worker 可回退。先检查实际创建到哪一步。若已绑定，在恢复授权范围内仅解绑 `ihateit-city` 的该精确 Custom Domain，复查控制台和两台权威 NS，确认平台所建 DNS 已撤销。若有残留或新归属，暂停并查明，保留 lab、TXT 及其他记录。确认无 workers.dev 或预览入口，避免携带原绑定配置再次部署。若只上传了脚本，先确认无入口，记录版本，单独决定清理。源页正常时继续使用 lab 地址。
3. **后续版本回退** 记录正常 Worker 版本、路由快照及对应 Pages 提交。按[官方版本回退](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)恢复已验证版本，另核对绑定和 DNS。仅当源页本身需要回退时，依照 [10F 已演练流程](../10F/README.md) 恢复对应文件，预先核对后续同路径改动，保持博客其他文件不变。前往 09B 旧树会移除该单页，须先撤销依赖该页的专属入口。
4. **复验** 检查源页、首页、归档、文章、404 与正式域预期状态，保留 DNS、TLS、响应和版本记录。禁止全站清缓存或修改全域 SSL/TLS 来处理单主机问题。本阶段只复核回滚方案，没有执行线上回退。

### 复验命令与本机证据

下列 PowerShell 从仓库根执行。初次在干净环境预演时用 `npm.cmd --prefix ihateit/edge ci --ignore-scripts --no-audit --no-fund` 安装锁定的独立工具。日常页面构建无需 Wrangler。整站清单检查需要已生成的 `hexo-core/public`。

```powershell
node ihateit/checks/verify.mjs
node ihateit/checks/inventory.cjs artifacts/10E/publication.json hexo-core/public
node ihateit/checks/origin.cjs artifacts/10E/publication.json 10G
Push-Location -LiteralPath ihateit/edge
try {
  if (!(Test-Path -LiteralPath wrangler.toml)) {
    Copy-Item -LiteralPath wrangler.example.toml -Destination wrangler.toml
  }
  if ((Get-FileHash wrangler.toml).Hash -ne (Get-FileHash wrangler.example.toml).Hash) {
    throw 'Review local config before preflight'
  }
  $out = Join-Path (Get-Location) ("../../artifacts/runs/10G/dry-" + [guid]::NewGuid())
  & .\node_modules\.bin\wrangler.cmd deploy --dry-run --config wrangler.toml --outdir $out --metafile
  if ($LASTEXITCODE) { throw 'Dry run failed' }
} finally { Pop-Location }
```

本机忽略目录 `artifacts/runs/10G/` 中，`origin-20261227T014622070Z/origin.json` 保存六项源站检查，`preflight-20261227T014531Z/` 内含 `github.json`、`dns.json`、`cloudflare-summary.json`、`dry-run/` 和 `bundle-check.json`。控制台补查结论只保留上表摘要。随后获准的部署及公网验收记录见本文开头。
