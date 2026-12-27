# I hate it. So let's get ().

[进入 IHATEIT](https://ihateit.for-nobody.com/) · [Pages 源页](https://lab.for-nobody.com/ihateit/) · [10F 发布记录](../artifacts/10F/README.md) · [10G 域名与运行记录](../artifacts/10G/README.md)

浏览器里独自散步的三个空间。第一次面向落日。保留半途停下、只听海浪的可能。所有 WebP、笔触、程序化音乐和渲染代码随单页提供。无需远程字体、音频或脚本。

## 本地开发

本轮使用 Node.js 26.13.1。此目录内直接运行下列命令，无需 npm install。

```powershell
node .\build.mjs
node .\checks\verify.mjs
Start-Process .\dist\ihateit\index.html
```

- `render.cjs` 按固定顺序拼装普通脚本，在同一闭包内共享状态。各文件按 UTF-8、LF 读取。模板只替换固定占位符。手改 dist 会在重建时丢失。
- `src/score.js`、`audio.js`、`ink.js` 为音乐、合成、入场。偏好与记忆、乐段调度和播放器在 `player.js`。原记录中的 title、seed、id、shape 继续沿用。
- `src/locale.js`、`locale.css` 和 `index.template.html` 管理中英界面。切换只重绘文案，固定品牌仍为英文。支持跟随浏览器，找不到中文或英文首选时回退英文。
- `world.js` 管块加载和碰撞。日落专用 `harbor.js` 和 `dusk.webp` 受保护。雪街与雨巷的建筑在 `streets.js`，材质在 `materials.js` 和 `scenery.js`，显卡与软件路径在 `gl.js` 和 `raster.js`。天气、纸鹤、输入和启动分别见 effects、controls、boot。
- `checks/verify.mjs` 重建两次，验证双语、几何和两个适配器的模拟行为。真实站点生成后另运行 `node checks/pages.mjs <静态站点根目录> <已确认的博客主机名>`。此检查适用于保留 CNAME、.nojekyll、404.html 和首页的分支发布方式。
- `hexo-core/scripts/ihateit.js` 是唯一挂载点，传入 Hexo 实例给 `adapters/ihateit.js`，后者调用同一个 `render.cjs` 直接返回 HTML。原理见 [Hexo Generator](https://hexo.io/api/generator)。本地开发若只改了 Hexo 监视目录以外的源文件，重新运行生成命令，勿依赖热刷新。
- `edge/` 保存正式 Worker `ihateit-city`。Wrangler 4.177.0 仅作为此目录的开发依赖，需要 Node.js 22.19.0 或更高版本。安装及预演命令见 [10G 复验说明](../artifacts/10G/README.md#复验命令与本机证据)。示例配置不会随网页构建自动部署。Worker 仅读取固定的约 2 MB HTML。GET 和 HEAD 都校验源站标记。请求量增加时应评估上游带宽和缓存，未经验证不延长缓存。
- `reference/` 为交接时的旧版、对比图和检查记录，不参与构建。不要把它复制到网站产物中。

## 操作与存档范围

点击街景锁定，Esc 恢复。WASD、空格、Shift、R，数字 1/2/3 选景。P 暂停或播放，L 喜欢，N 新曲，M 静音，H 隐藏。Ctrl 也可快走，避免 Ctrl+W。语言按钮切换中文和 English，设置可恢复跟随浏览器。

歌曲记录只存于浏览器。相同来源的旧记录可继续展示。独立离线文件、博客路径和正式子域名无法假定共享同一份存档。浏览器拒绝持久化时，本次仍能切换语言。关闭动效可以验证静态湿痕与光泽，软件模式的反射为近似。

## 10B–10D 本地回归

在仓库根目录运行。基础命令只依赖 Node。首次运行原型对照前，将原交接包放在工作区外，按实际位置替换下例的 `..\IHATEIT-10`。单独构建不依赖该交接包。恢复命令仅补齐缺件，校验原型及 10A 单页 SHA-256。

```powershell
node ihateit/checks/verify.mjs
node ihateit/checks/reference.cjs ..\IHATEIT-10
node ihateit/checks/language.cjs --canvas
node ihateit/checks/offline.cjs --canvas 10B
node ihateit/checks/streets.cjs --snow
node ihateit/checks/streets.cjs
node ihateit/checks/dusk.cjs 10D
```

最后三条分别覆盖雪街、雨巷、日落，追加 `--canvas` 强制走软件路径。雪街和雨巷可再加 `--base` 使用本地 `reference/10A.html`，依旧需要先重建当前单页。日落直接与最初原型比。测试复用博客的独立 Chromium 配置和证据目录，禁用外部网络并静音。需要本机 Chrome 和可运行的浏览器子进程。`offline.cjs` 等待真实留白，可能需要数分钟。

- [语言、同源升级与触屏](../artifacts/10B/README.md) · [雪街、碰撞与足迹](../artifacts/10C/README.md) · [积水、三景切换与日落](../artifacts/10D/README.md)
- 语言选项写入 `ihateit_locale_v1`。原题和变奏继续按原记录存储。离线文件、本地预览、lab 源页与独立子域之间没有自动迁移。
- 博客构建和独立构建共用源码。Cloudflare 仅将 `ihateit.for-nobody.com` 绑定到 Worker。公网 DNS、TLS、HTTP 与真实 Chrome 验收命令见[维护手册](../README.md#ihateit-更新与复测)。

## 10E · 整站复验

先从仓库根执行前文的单页构建与参考文件验证。博客依赖按[根目录说明](../README.md)安装。构建会重写 Hexo 的生成目录，清理前先核对其中没有待保留的手改文件。以下命令均在仓库根运行。

```powershell
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
npm.cmd --prefix hexo-core test
npm.cmd --prefix hexo-core run test:browser
$run = Get-Date -Format 'yyyyMMdd-HHmmss'
$env:THEME_EVIDENCE = Join-Path (Get-Location) "artifacts/runs/10E/theme-$run"
$env:RELEASE_EVIDENCE = Join-Path (Get-Location) "artifacts/runs/10E/release-$run"
npm.cmd --prefix hexo-core run test:acceptance
npm.cmd --prefix hexo-core run test:release
node ihateit/checks/pages.mjs hexo-core/public lab.for-nobody.com
node ihateit/checks/inventory.cjs artifacts/10E/publication.json hexo-core/public
node ihateit/checks/integration.cjs
node ihateit/checks/integration.cjs --canvas
node ihateit/checks/endurance.cjs --hardware
node ihateit/checks/endurance.cjs --canvas
```

`inventory.cjs` 的双参数模式对照指定历史清单，要求全部路径与字节一致。重现首次增量时，将第一个参数换为 `artifacts/09B/publication.json`，再指定第三个参数写一份新的清单。此时只接受新增 `ihateit/index.html`。后续文章更新应使用对应版本的清单。

`integration.cjs` 用本地 HTTP 检查实际产物和独立探针。`endurance.cjs` 用断网的临时浏览器测原型与合并页，`--candidate` 可只复跑合并页，`--smoke` 只做短测。长测开始后保持成品不变，避免并行高负载任务。双语、离线、街景、日落测试可传 `10E` 将报告放入本轮目录。硬件 D3D11 使用 `--hardware`，强制软件使用 `--canvas`。

[10E 成品与证据](../artifacts/10E/README.md)列明测试口径与局限。只读公网检查 `node ihateit/checks/origin.cjs artifacts/10E/publication.json 10G` 只访问已核实的博客源站，校验证书、HTTP、解压后的字节和旧站路由。
