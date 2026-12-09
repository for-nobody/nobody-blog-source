# 07A · Glass 设计与双主题基线

07A 冻结 G01–G20 并记录了 06E 定稿与旧 Glass 的实际站点。后续实现以归档任务卡为规范，以本目录为取样及回归索引。

## 本轮证据

| 文件 | 内容 |
| --- | --- |
| [要求映射](requirements-trace.md) | G01–G20 对应后续阻断项、实拍要求、参数决策归属和阶段边界 |
| [回归移交](regression-plan.md) | 06C、06E 和 Stage 1 中依赖旧 Glass 界面的断言，以及后续更新时须保留的功能覆盖 |
| [基线数据](baseline.json) | 命令与退出码、两主题实际路由、导航、六篇正文 SHA-256 与锚点、截图索引、入场/资源请求、性能样本、06E 画面对照 |
| [保护清单](protection.json) | 205 个路径的字节、SHA-256 和跟踪状态。开工和收尾相同，HEAD 相对 06E 定稿仅新增 Glass 候选原图 |
| [Glass 候选快照](glass-candidates.json) | 七批 29 张，合计 60,425,644 字节。路径、字节、尺寸和 SHA-256 与 07D 附录逐项相符 |
| [桌面首屏](screenshots/baseline-1440.png) · [手机首屏](screenshots/baseline-390.png) | 每行一个代表页。四列旧 Glass 依次为正常、静态、去美术动态、去美术静态，第五列为 06E Rupture 正常画面 |

## 环境与运行路径

- 2026-12-07，Australia/Brisbane。Windows NT 10.0.26300 x64，Intel Core Ultra 9 185H，环境可见 22 逻辑处理器。Node 26.13.1、npm 11.20.0、锁定 Hexo 8.1.2。浏览器为本机无头 Chrome 158.0.8127.108，沿用驱动的 `--disable-gpu` 和回环服务器。
- `artifacts/runs/07A/baseline-20261207T052147649Z/` 保存开工状态和哈希、依赖/构建/静态命令、资源校验以及沙箱中三条浏览器命令在 `Page.enable` 超时的原始日志。
- `artifacts/runs/07A/browser-retry-20261207T052359241Z/` 保存使用本机浏览器复跑的完整证据。子目录 `stage1-browser/`、`joint-acceptance/`、`rupture/rupture-visual/` 和 `page-matrix/` 对应四套执行，另有 `history-visual-comparison.json`、`outline-retake.json` 及 `logs/`。在联合验收子目录可查 `publication.json`、`functional.json`、`performance.json`、`network.json`、`pages/` 和 `filmstrip/`。

## 实测结果

- `npm.cmd ci --offline --no-audit --no-fund --logs-max=0` 使用本机锁定缓存，安装 259 个包。清理、构建和静态测试均退出 0，构建 15 个 HTML 与 15 个站内资源，静态为 8/8。锁文件原哈希已核对。
- `npm.cmd run test:browser` 复跑通过。夹具覆盖启动/迁移/存储、CSS 与 JS 下载阻断、缺失模板、无 JS、真实 URL 与锚点、分类树、筛选/分页、项目及触控。实录 775 条 HTTP 响应和 0 站内 404。
- `npm.cmd run test:acceptance` 复跑通过。两主题各 15 条实际路由、130 组布局、591 条静态链接、1,638 条 HTTP 响应。意外站内 404、未捕获异常和浏览器控制台错误均为 0。活动 DOM 的正文、标题锚点、分类标签等相符，首屏请求仅活动主题。
- `npm.cmd run test:rupture-visual` 复跑通过。30 张静态及去图参照图和 06E 结项同条件原图逐张 SHA-256 相同，另有 12 组真实入场序列。专项用例继续验证几何切入、结构组装、信号恢复、首页重播和正文目录等行为。
- 基线补录使用现有浏览器驱动。在 1440×900 及 390×844 各录制两主题五页、四种状态，共 80 帧。DPR 1，刷新时固定粒子随机种子 `20261207`，无指针移动，项目页选择解决方案，正常帧在字体和面板就绪后约 900 ms 取得，实际时间已记录。静态启用系统减少动效，Art-off 隐藏标记的场景层和 Rupture 首页艺术容器并阻断其图像路径。为可复现画面，补录各模式均拦截图标 CDN，55 次预期阻断与零非活动主题资源响应均有记录。常规浏览器套件照常覆盖正常加载。旧 Glass 的装饰头像、圆角卡和渐变属于当时的组件基线，保留在去美术对照。
- 旧 Glass 首篇正文原文与 Rupture 指纹一致，旧 Glass 目录链接为 0，Rupture 为 34。现有 Glass 的正文目录和原生返回是 07E 待落实的设计项。候选图日志只核验原图，现行 verifier 通过 Rupture 的 27 张原图与 8 个衍生件，Glass 正式库和发布衍生件仍由 07D 落地。

## 受控性能

沿用 06C 协议。手机 DPR 2、4× CPU、150 ms RTT、下载 200,000 B/s，每例三个冷启动和暖缓存记录，正常动效保留。桌面为 1440×900、DPR 1、未限速。以下采用样本的中位数 LCP 和最大 CLS，字段与逐次数据见 [基线数据](baseline.json)。

| 手机场景 | LCP 中位数 | 最大 CLS（约） | 首屏艺术实传 |
| --- | ---: | ---: | ---: |
| Rupture 首页 | 1,360 ms | 0.009 | 100,448 B |
| Rupture 项目 | 1,960 ms | 0.009 | 166,972 B |
| Rupture 正文 | 1,092 ms | 0 | 0 B |
| 旧 Glass 项目 | 1,448 ms | 0.009 | 0 B |

桌面正文组合脚本再现 248 ms Event Timing 样本。原始样本已保存。依 06E 方法独立复测 5 次实际鼠标/键盘操作，均命中目录，成功关闭，滚动位置保持在 0，最高可见 Event Timing 为 16 ms，无长任务。现行阈值通过。真实用户 INP 待正式发布后测量。

## 复跑

先在仓库根为本次运行新建独立路径。以下 PowerShell 示例让浏览器专项各用自己的子目录。运行时间受机器和浏览器影响。

```powershell
$runId = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$run = Join-Path (Get-Location).Path "artifacts/runs/07A/$runId"
$env:STAGE1_SCREENSHOTS = Join-Path $run 'stage1-browser'
$env:THEME_EVIDENCE = Join-Path $run 'joint-acceptance'
$env:RUPTURE_EVIDENCE = Join-Path $run 'rupture'
$env:GLASS_BASELINE_EVIDENCE = Join-Path $run 'page-matrix'
New-Item -ItemType Directory -Path $env:STAGE1_SCREENSHOTS | Out-Null
Push-Location hexo-core
npm.cmd ci
npm.cmd run clean
npm.cmd run build
npm.cmd test
npm.cmd run test:browser
npm.cmd run test:acceptance
npm.cmd run test:rupture-visual
node tests/glass-baseline.cjs
Pop-Location
node art_resources/verify.cjs
git diff --check
```

运行环境若保留 06E 本地复测脚本，可从根目录使用 `node artifacts/tmp/outline-06e.cjs <新目录中的报告路径>`。也可在 1440×900 打开首篇正文，用鼠标和键盘各自关闭已打开的目录，并在无自动滚动时记录命中、滚动位置、Event Timing 和长任务。
