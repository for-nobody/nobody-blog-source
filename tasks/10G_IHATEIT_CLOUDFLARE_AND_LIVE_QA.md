# Task 10G · 独立子域名、Cloudflare 路由与公网验收

| 项目 | 内容 |
|---|---|
| 阶段 | IHATEIT / 发布 |
| 状态 | `TODO` |
| 前置 | 10F 已验源，实际域名和路由权限具备 |
| 工作目录 | `D:\documents\ProjectGithub\Blog\Nobody-Blog` |
| 证据 | `artifacts/runs/10G/<run-id>/`，精选结论放 `artifacts/10G/` |
| 边界 | 仅在本机已收到对应公开发布指令时执行外部写入。沿用明确授权，遇到范围外的变化再报告。 |

目标为 https://ihateit.for-nobody.com/ 。浏览器地址始终停留在该子域名。保持博客入口、原有证书配置及其他网站不变。

先读适用的 AGENTS.md、仓库和 tasks 的 README、前置卡最新回填，核对工作树。以下路径均相对仓库根。若本地结构有变化，记录映射并沿用能满足目标的现有工具。保护原有未提交工作，不在任务卡、截图、命令日志里记录身份凭据或个人旋律数据。

## 只读盘点和选择

- 核实 Cloudflare 账户、zone for-nobody.com、同名 DNS、通配符、Worker、重定向、WAF/Access 和缓存规则。记录旧配置与版本以便恢复，敏感原始导出保存在仓库外。不要删除冲突记录。先排除自回源和已有 Worker 捕获 lab 的风险。检查当前配额、预计流量与计费条件，不擅自升级或开启付费服务。
- 若已有受管路由层能做同等精确转发，优先复用并测试。否则建议为这个单独主机使用 Worker Custom Domain。GitHub Pages 根 CNAME 保持原博客，DNS 本身不含路径。Cloudflare Custom Domain 由平台创建所需 DNS 和证书，已有同名 CNAME 时先解决冲突。不要再手工添加指向 github.io 的第二条同名 CNAME，也不要对 *.for-nobody.com、根域或 lab 配通配路由。

## 实施

1. 检查 `ihateit/edge/worker.mjs` 和 `wrangler.example.toml`。SOURCE 必须为 10F 已验的 HTTPS 最终地址，默认 lab.for-nobody.com/ihateit/。确认 HOST、固定源、标识、服务名、兼容日期和当前账户。若修改 origin，一并修改模拟预期和回归。服务端只接受该 host 的 GET/HEAD，/index.html 归一到 /，其余路径 404。此方案依赖单页内嵌所有资源，未来要拆资源必须先补充显式白名单。
2. 运行 `node .\ihateit\checks\verify.mjs`。按本机方式用已有 Cloudflare 登录及项目认可的 Wrangler 或控制台。若选择 CLI，进入 edge，先确认无同名配置再复制示例为 wrangler.toml，检查 `wrangler whoami` 的账户，执行 `wrangler deploy --dry-run` 并审阅；对应授权覆盖时再执行 `wrangler deploy`。若走控制台，只部署这一份模块并为它添加精确 Custom Domain，关闭无需要的 workers.dev / 预览入口。不要重复使用两套发布方式，不写私钥或令牌入库。
3. 观察域名激活和证书签发。记录 Worker 版本与路由。源站不可用、重定向或软 404 时，示例返回 502，不把博客首页伪装为成功，也不跟随未知跳转。HEAD 会以 GET 验证完整上游，必要时基于实测评估开销。不改全域 TLS 级别，不使用 Flexible，不跳过证书校验。

## 公网验证与退出

- 记录权威 DNS 与公共递归查询结果。不要要求 Worker 的代理记录表现为可见 CNAME。检查有效 TLS、HTTP 到同主机 HTTPS、根 GET/HEAD、/index.html、查询参数、不存在路径以及 POST 拒绝。HTTP 可能先被既有 HTTPS 规则升级，检查最终地址和整条跳转链。
- 执行下列只读示例（输出目录按真实运行命名），核对响应体 SHA、应用标记及 canonical。若边缘重写或缓存导致差异，定位具体规则，仅处理获准范围。不得用清空全站缓存作为默认措施。

```powershell
$u = 'https://ihateit.for-nobody.com'
Resolve-DnsName ihateit.for-nobody.com
curl.exe -sSI http://ihateit.for-nobody.com/
curl.exe -sSI "$u/"
curl.exe -sSI "$u/index.html"
curl.exe -sSI "$u/check-missing-10g"
$probe = Join-Path $env:TEMP ("ihateit-" + [guid]::NewGuid().ToString() + ".html")
curl.exe -fsS --compressed "$u/" -o $probe
if ($LASTEXITCODE -ne 0) { throw 'HTTP GET failed' }
Get-FileHash -LiteralPath $probe -Algorithm SHA256
```

- 浏览器在正式域名复验初始落日、中英切换和刷新、三景移动、锁定与 Esc、音频和浏览器内收藏。与原博客的同一测试并行，确认两个主机没有互相跳转。独立子域是新的浏览器存储来源，首次空旋律簿不代表原有数据丢失。检查控制台、无额外外链、未暴露任务卡/证据/素材原稿。记录正式 URL、运行时间、环境、版本、覆盖限制。
- 回滚优先恢复该服务上一个可用版本和对应 Pages 文件。首次接入失败时，仅撤销本次专属绑定并核对 Worker 自动生成的 DNS 状态，恢复原有同名配置，避免孤立 DNS；再按 10F 恢复路径。不要影响博客、其他站点和归属验证。证书未就绪或公网不通则留在 tasks，记录最后一次观测和待办。
- 完成后在根文档补齐更新、复测、缓存诊断及反向回滚手册，索引 10A–10G 的归档与真实部署映射。

参考 [Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [配置](https://developers.cloudflare.com/workers/wrangler/configuration/) · [版本地址](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)。

## 阻断验收

| 编号 | 可观察结果 | 状态 | 实际命令、数据、证据路径 |
|---|---|---|---|
| 10G-01 | zone、源站、冲突、计费与原配置已核实，范围限独立主机 | NOT RUN | 待回填 |
| 10G-02 | 实际路由版本可追溯，DNS、证书和 HTTPS 有效 | NOT RUN | 待回填 |
| 10G-03 | 主机地址、GET/HEAD、跳转、拒绝路径和正式产物哈希通过 | NOT RUN | 待回填 |
| 10G-04 | 正式域名三景、双语、播放、记忆可用，原博客无回归，回滚手册与真实证据齐备 | NOT RUN | 待回填 |

## 执行记录与归档

- 开始 / 完成时间、时区、执行环境、基线与当前 Git 状态：
- 实际改动、目录映射和取舍：
- 失败、修复、复测和已知限制：
- 结论、证据索引与下游交接：

开工改为 `IN_PROGRESS`。在本卡逐行填 `PASS`、`FAIL` 或 `NOT RUN`，写明可核对证据。缺少关键条件时写 `BLOCKED` 和恢复步骤，卡留在原位，其余可独立事项继续。全部阻断项通过后标 `COMPLETED`，将本文件原名移至 `tasks/archived_tasks/`，禁止覆盖同名文件。同步修正相对引用、`tasks/README.md`、证据索引及相关根文档。按仓库惯例处理已跟踪与未跟踪卡，禁止创建第二张结项副本。
