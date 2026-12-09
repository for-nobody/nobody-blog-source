# 07B · 光学、刚体和交互原型

[架构与参数](architecture.md) · [实测报告](verification.json) · [主光路实拍](screenshots/chain-aligned.png) · [触屏实拍](screenshots/mobile-touch.png)

原型在 `hexo-core/tests/glass-prototype/`，由独立回环服务提供。共享计算、绘制、真实 DOM 命中区和生命周期已拆分，07C 可以从这些接口复用。原型、调试入口和依赖均位于 Hexo 发布范围之外。

## 光学和输入证据

| 对照 | 本次实测 |
| --- | --- |
| [六种光学行为和链路](screenshots/optics.png) | 同一透明板的姿态/折射参数改变时，合成像素哈希变化。将同一板改为磨砂后，像素红通道的横向相邻差均值由 2.51 降至 0.53。掠射对照的模型反射读数由 0.048 升至 0.739。 |
| 色散、凸凹聚焦和焦散 | 棱镜七个波段出射角有序，跨度 0.0308 rad。入射方向调整 −0.085 rad，中间波段接收位置由 y=329.33 移至 335.71。更换主透镜曲率后，主接收通量由 5.80 变为 2.45；同一入射束在 172 单位处，凸透镜的理论束宽为 0，凹透镜为约 181.93。遮挡棱镜时主接收通量为 0，第二分支仍有输出。 |
| 离屏巨构和复杂代理 | 保持代理姿态，改变入射角，面、发、肩三个区域的通量和接收位置分别变化。仅变更巨构 y 与角度时，第二接收面通量由 0.536 变为 0.074。模型单位和三个区域的精确结果见实测报告。 |
| [指针透镜](screenshots/pointer.png) | 透明、有色、磨砂、棱镜的强度分别为 0.435、0.276、0.203、1.094。有色表面示范波段吸收，磨砂扩散，棱镜更大的谱线分离。保持指针在相同位置关掉入射光，强度归零；空区域和 Quiet 文档保持零。正文可选择。 |
| [刚体挽留与恢复](screenshots/retention.png) | 同一相对指针路径下，凸透镜、棱镜、球体趋近/挽留阶段的峰值分别为 18.81、13.27、6.47 逻辑单位。已经离开吸引范围后沿离开方向继续移动 6.78、4.93、2.77，随后归位。固定接收面位移为 0。真实截图流共 29 帧，对应 58 条含姿态与光学结果的帧记录。 |

跨控件与重复进入、真实按下和点击、键盘 Enter、触控、滚动、尺寸变化、失焦复测通过。按压改变深度并保留固定命中矩形。窗口实际从前台移至后台时收到 blur，绘制停下并在返回时恢复。暂停、离屏及卸载期间绘制计数稳定。三次重挂后一次原生点击仍只触发一次。

光场从正式 HTML 导航回到原文档时实际命中 BFCache，记录有 `pageshow.persisted=true`。一次跨页的间隔为 767 ms，相位由 0.53446 到 0.55044，符合 48 秒周期。刷新和拒绝存储时继续由墙钟重建，入射角通过原生滑杆调整后正常跨页保存。原型还分别验证了 Canvas 上下文事件回退、缺少绘图后端、校准图及模块被阻断、实际 WebGL 上下文丢失和恢复。

## 渲染对照与性能

Chrome 158.0.8127.108，Windows NT 10.0.26300 x64，Intel Core Ultra 9 185H。桌面 1440×900、DPR 1、无节流，手机模拟 390×844、DPR 2、4× CPU、150 ms RTT、200,000 B/s 下行。Canvas 绘制 DPR 上限 1.75。当前没有真实手机样本，数据来自实验室。

[局部渲染选型实拍](screenshots/renderer-comparison.png)的 296×150 同源校准图各跑 28 帧。CSS/SVG、Canvas、预渲染混合的提交 p95 为 0.1 ms，软件 WebGL 含同步单像素回读为 0.7 ms，四种帧间隔 p95 为 16.7–16.8 ms。选用 Canvas 与解析传输。WebGL 的颜色采样可运行，图形后端实测使用 SwiftShader。双状态 PNG 等价资产总计约 6.0 kB，固定中间相位同直接绘制比较时每视频通道 8 位平均绝对误差为 17.69，可见双像。软件局部测试的时序不直接外推至全站或实体 GPU。

| 视口 | 器件数 | 绘制帧间隔 p50 | p95 | 应用每帧成本 p95 | 超阈间隔 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 桌面 | 11 | 16.7 ms | 16.8 ms | 1.1 ms | 0 |
| 桌面 | 35 | 16.7 ms | 16.7 ms | 1.3 ms | 0 |
| 桌面 | 59 | 16.7 ms | 16.7 ms | 2.0 ms | 0 |
| 手机节流 | 11 | 33.3 ms | 33.4 ms | 4.2 ms | 0 |
| 手机节流 | 35 | 33.3 ms | 33.4 ms | 9.7 ms | 2 |
| 手机节流 | 59 | 33.4 ms | 50.0 ms | 9.3 ms | 10 |

桌面超阈按 24 ms，手机按 44 ms。常规设备数未记录长任务；手机 59 器件压力样本有 1 个长任务和 80 ms 的最大可见 Event Timing，原始时间线与操作保存在 run 内。首次绘制桌面 33.7 ms、节流手机 818 ms，冷缓存整份夹具约 55 kB。Canvas 背板估算峰值桌面 7.27 MB、手机 5.71 MB，采样 JS 堆峰值约 7.94 MB。相同手机光场采用较低频率和 13 条入口采样后，约 1.2 秒内绘制帧从 63 减至 38、传输段从 385 降到 226，出射角顺序及支路输出一致，主接收通量误差 2.34%。这给出采样降档的误差范围。07G 仍负责完整页面视觉及性能硬门槛。

## 运行索引

- `artifacts/runs/07B/start-20261207T114446100Z/` 保存开工工作树、245 条文件哈希、构建/静态测试日志、资源校验和生产保护复验。
- `artifacts/runs/07B/prototype-20261207T120721790Z/` 保存完整原型报告及复跑。子目录 `prototype/` 中的 `checks.json`、`network.json`、`motion-*.json`、`motion-filmstrip.json`、`filmstrip/`、`pages/`、`performance-*.json` 与 `browser-trace.json` 分别对应断言、原图、时序及性能。普通运行 0 站内 404、0 未捕获异常，故障注入独立记录。
- `artifacts/runs/07B/verification-20261207T120143087Z/` 保存原有三个浏览器套件，均退出 0。两主题各 15 路由，130 组布局，591 个站内链接，联合 1,641 条 HTTP 响应与零意外站内 404。新生成的 30 件发布文件及 30 张 Rupture/旧 Glass 专项截图均与基线相同，Rupture 12 组入场实测通过。正文组合样本记录 264 ms，后续独立目录鼠标/键盘复验五次均命中且在 0 滚动位置关闭，最高可见事件 24 ms。
- 早期独立目录 `prototype-20261207T115731083Z`、`prototype-20261207T120008155Z`、`verification-20261207T120143087Z` 和 `prototype-20261207T120627302Z` 保留失败原始记录。复验前补入棱镜有限厚度和刚体倾转，令垂直挽留与接收区变化可核对。离屏试验改用 460 px 高视口让舞台能完全滚出。观测适配更新后同帧读取竞态已修正，在受控对照中选用 −0.085 rad 入射干预并沿用既定像素、折射和位移断言。

## 复跑

在仓库根运行以下 PowerShell。浏览器程序可通过 `CHROME_BIN` 指定，完整证据写到新目录。

```powershell
$runId = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$env:GLASS_PROTOTYPE_EVIDENCE = Join-Path (Get-Location).Path "artifacts/runs/07B/$runId/prototype"
node hexo-core/tests/glass-prototype.cjs
```

交互预览运行 `node hexo-core/tests/glass-prototype.cjs --preview`，打开命令输出的回环地址。正式回归从 `hexo-core/` 运行 `npm.cmd run clean`、`npm.cmd run build`、`npm.cmd test`、`npm.cmd run test:browser`、`npm.cmd run test:acceptance` 和 `npm.cmd run test:rupture-visual`。分别为三套浏览器测试分配 `STAGE1_SCREENSHOTS`、`THEME_EVIDENCE`、`RUPTURE_EVIDENCE`，创建截图专用子目录，其他规则沿用 07A。
