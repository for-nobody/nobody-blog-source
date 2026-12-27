# 10A · IHATEIT 本地基线

2026-12-27（Australia/Brisbane）完成本地接管。[10A 原任务及执行记录](../../tasks/archived_tasks/10A_IHATEIT_BASELINE_AND_IMPORT.md) · [后续任务](../../tasks/README.md) · [交接清单](handoff.json) · [博客基线](blog.json)

## 本机打开与复现

在仓库根目录运行 `node ihateit/checks/verify.mjs`。双击 `ihateit/dist/ihateit/index.html` 进入漫游。按 1、2、3 换景，WASD 移动，方向键转身，P 播放或暂停，L 喜欢或取消喜欢。浏览器只在本地保存旋律。10A 验收时尚未接入 Hexo。后续已完成 [10E 集成](../10E/README.md)、[10F 源页发布](../10F/README.md)和 [10G 独立域上线](../10G/README.md)。

| 文档 | 字节 | SHA-256 |
| --- | ---: | --- |
| 交接三维原型 `ihateit-city.html` | 2,027,304 | `f03bfea5031b859ddd1e1a3b102d54cd3bfbf1795ed0c70383d49da511c29b23` |
| 10A 离线候选 `index.html` | 2,062,535 | `bb91581aabe6600325a89ffc596c4dc71df3413fa962acda2cc7cc477d8d3b69` |

本机保留了同级 `IHATEIT-10/` 交接包。仓库内的 `ihateit/reference/` 和 `ihateit/dist/` 由 Git 忽略。独立构建只需要导入的源码。在新工作区复核原型时，先准备原交接包并按以下命令恢复。本机对照页为 `ihateit/reference/review.html`，左右显示原版与交接候选，所用的雪街和雨巷对照图固定在交接时。右上角的漫游入口始终指向本机最近一次构建。

```powershell
node ihateit/checks/verify.mjs
node ihateit/checks/reference.cjs ..\IHATEIT-10
node ihateit/checks/reference.cjs
```

第二条只补齐缺失文件，核对八件原始参考资料及改过相对路径的本机审阅页。自 10C 起还从交接包校验并补齐 `ihateit/reference/10A.html` 供离线对照。遇到内容不符会停止。第三条在本地核验原型、三张内嵌 WebP、港区、世界与相机、天空采样、手写入场、乐谱、合成、调度及收藏逻辑。复原时可以从保留的交接包重新独立生成候选，先核对上表哈希，避免覆盖后续工作。

独立验证连续生成两次，检查语言、481 个现行与 529 个早期曲名用例以及模拟的 Hexo、Worker 接口。三个场景分别往返 200 米并横穿 90 米，回到原点时几何和碰撞重建一致。初始 25 块分别为 17,155、69,966、47,108 个三角形。另在仅含 Git 可见源码的隔离副本验证重建、恢复、重复执行和拒绝覆盖。上述几何距离由自动化逻辑测试完成。

## 浏览器复验

Windows，Node v26.13.1，npm 11.20.0，Hexo 8.1.2，Chrome 159.0.8154.113。以下脚本复用 [博客 Chromium 工具](../../hexo-core/tests/chromium.cjs)，需要已安装的博客锁定依赖和 Chrome 或 Edge。每次分别为两版创建临时配置，关闭页面联网，结果进入独立的 `artifacts/runs/10A/` 子目录。

```powershell
node ihateit/checks/offline.cjs
node ihateit/checks/offline.cjs --canvas
node ihateit/checks/dusk.cjs
node ihateit/checks/dusk.cjs --canvas
```

**离线实测**　直接打开未加相机探针的两份 HTML。手写入场经历绘制和消散，可重放、跳过。实测行走与转身、Web Audio 非零输出、暂停时钟冻结、恢复、收藏、刷新、取消收藏和再次刷新。候选使用真实时间等待短歇与自动续播。两次显示间奏约 22.95 和 23.09 秒。两版均无外部请求、脚本异常或控制台错误。浏览器进程静音，只测音频图信号，不留录音或曲目。测试中同一临时配置下两条 file 路径曾共享记录，不能据此承诺跨路径、跨域或跨浏览器迁移。[WebGL 运行参数及实测](offline-webgl.json) · [禁用 WebGL 实测](offline-canvas.json)

**同机位日落**　测试仅在运行目录的副本中设置相机与时钟，使用实际渲染函数。1440 × 900、DPR 1，采样 t=0，另在正面取 t=1.5 秒验证水面或粒子变化。分别核对场景与叠加光晕、纸鹤、粒子后的 RGBA 哈希，不含 HUD。两条路径各四组 A/B 全部相同。候选切换语言前后镜头和合成结果一致。下列缩略图选用 WebGL2，原型与候选的完整 PNG 分别留在本机运行目录。[WebGL2 / ANGLE SwiftShader](dusk-webgl.json) · [Canvas 2D](dusk-canvas.json)

| 正向（初始） | 转身（偏航 π） |
| --- | --- |
| ![正向，港区日落与湿路](screenshots/front.jpg) | ![转身看背光港区](screenshots/turn.jpg) |
| **近岸（x=4.8）** | **雪街、雨巷后切回（z=24）** |
| ![近岸看吊机和海面](screenshots/shore.jpg) | ![切回并恢复原机位](screenshots/return.jpg) |

两种后端各自和同机原型比较。SwiftShader 通过软件执行 WebGL2。Canvas 2D 使用应用自己的近似反射，不能用这两组结果推断物理显卡帧率。交接包的 Mesa 离屏图使用另一种渲染环境。后续性能与全站接入记录见 [10E](../10E/README.md)。

## 博客与发布保护

开工先核对并备份原产物，导入前后分别执行 `npm.cmd --prefix hexo-core run clean`、`run build`、`test`、`run test:browser` 和 `run test:release`。导入后追加 `run test:acceptance`。两次均通过 36 项测试、1391 个浏览器响应、9 个拒绝夹具和根路径及子路径的 6 个 404 场景。联合验收通过 130 项布局和 761 个静态引用。桌面正文的 264 ms Event Timing 异常样本与 09B 记录同值，保留原样本供后续复查。

[09B 清单](../09B/publication.json)、开工、导入前、导入后及当时 `public/` 的 62 个文件逐个路径、大小、SHA-256 相同，含 16 个 HTML，合计 1,974,079 字节。生产配置、锁文件、Rupture、Glass、文章、部署脚本与工作流均未修改。只读远端结果见 [blog.json](blog.json)。本轮未发现源码推送触发 Pages 的配置。旧 `npm run deploy` 会强推。后续已在 10F 复核两库与线上基线，并在 10G 确认 Worker 和域名归属。

**10A 留给 10E 的接入提示**　当时的 `tests/release.cjs` 按博客路由、主题标签和元数据验收，`tests/theme-acceptance.cjs` 也假定每份 HTML 都有两套博客模板。接入时须为独立页精确区分这两类检查，单独核对其原始字节和 canonical。`themes/nobody-lab/scripts/publish.js` 收集所有可索引 HTML 的 canonical，需防止独立子域进入博客站点地图。发布检查仍须限定新增文件，仅由一个 Hexo 入口注册。

## 原始证据位置

以下路径均在本机 `artifacts/runs/10A/` 内。运行名采用 UTC。

| 范围 | 目录 |
| --- | --- |
| 开工保护、交接清单、导入 | `opening-20261226T231302Z/`、`import-20261226T231636722Z/` |
| 旧站前后、首次沙箱失败和本机复跑 | `before-20261226T231436174Z/`、`before-browser-20261226T231520326Z/`、`after-20261226T231850438Z/` |
| 断网操作，WebGL 参数、Canvas | `offline-20261226T232608912Z/`、`offline-20261226T232247119Z/` |
| 日落，WebGL2、Canvas | `dusk-20261226T232334757Z/`、`dusk-20261226T232407094Z/` |
| 交接恢复、清单比对、对照页实测 | `validation-20261226T2326Z/` 中的 `restore.log`、`evidence.cjs`、`review.json`、`snow.jpg`、`alley.jpg`、`hud.jpg` |
