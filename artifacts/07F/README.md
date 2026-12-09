# 07F · 光学事件与跨页世界连续性

Glass 的环境使用 `nobody-lab/optical-field` v2。UTC 纪元为 2026-01-01，48 秒一圈，绝对时间来自 `performance.timeOrigin + performance.now()`。每次重建包含面光、方向光、边缘光的位置、方向、强度、色温、七波段和巨构/大卫/边界棱镜原始姿态。组件、首页光链与区域画布使用同一状态，局部的朝向、接收面和材质保留独立参数。

逻辑时间与绘制分开。阅读区可以保留静止采样，暂停、后台与离屏停止需要持续绘制的视觉事件；离开阅读区仍按绝对时间重建。同一台设备上的独立标签可以保持世界相位一致。每个标签的点击、透镜调整和动画互不影响。

## 事件和区域

| 区域路径 | 事件 | 物理表达 |
| --- | --- | --- |
| 首次首页 | Optical Alignment | 时间以场景开绘为起点。0–170 ms 建立面光与玻璃边缘，170–460 ms 刚体沿空间移动和旋转，460–900 ms 逐渐对准，900–1,080 ms 收束为正常世界。部分阶段重叠，实拍以绘制时刻为准。 |
| 跨区离场 | Optical Defocus | 普通按压准备离焦，实际点击起动离场。路径与光谱在画层中偏移，目标页面接过对应器件形态。原生文档切换时可能只拍到源区按压离焦及首个目标帧，页面无需等待过渡。 |
| 首页 ↔ 项目、首页 ↔ 文章归档 | Prism Passage | 690 ms。两对方向共享棱镜几何和入射/出射折射计算，路径用各自目标的真实锚点收束。不同转向改变到达接收面的七波段位置。 |
| 首页 ↔ 关于 | Lens Passage | 640 ms。观察深度改变透镜均匀投影尺寸，折射焦点先集中再扩展。正反串起观测台和首页。 |
| 文章归档 ↔ 正文 | Slab Passage | 560 ms。实际选中的文章链接定位薄片，叠层与接收面在运动中分离和汇合，近阅读端逐步提高有效散射。阅读文字保留原生布局和清晰度。 |
| 项目、关于、档案等其余跨区路线 | Alignment / Defocus | 490 ms。共同光照下的环形耦合与接收面从旧关系过渡到新方向。同区过滤、分类和分页维持原生行为。 |

动态画层无文字和点击事件，仅绘制器件、光路及接收面。透镜和棱镜复用 07C 材质与 07D 几何渲染，采用相同七个波段的折射率。首页普通源能量、虚拟透镜、刚体引力和挽留按 07B–D 的规则更新。接收面附近的短时焦散由实际入射落点与接收位置触发。一个跨页事件替换上一个事件，焦散单独限频，首次入场和转场优先。

## 浏览器行为

普通链接保留 href 和默认导航。每标签的 `nobody-lab-glass-passage-v2` 只保存带版本和时间限制的短期转场信息，包括两边区域、匹配的页面路径及装置锚点，消费后即删除。无 URL 参数写入、光源状态写入或鼠标轨迹。存储受限时，用同源 referrer 和实际已存在的历史记录重建器件转场，世界始终按绝对时间求值。可用的 Navigation API 仅提供历史遍历的离场目的地。浏览器执行自身的历史、锚点、BFCache 恢复和新标签。正文通过普通返回链接进入含该文章的档案时定位同一个薄片；浏览器后退恢复原滚动。主题偏好仍由原 loader 管理。

## 实拍与实测

- 正常冷启动记录到光场、就位、对准和稳定的首个采样，距场景开绘分别为 0、300、500、933 ms。长停留以原速度另采三相位，冷、暖和减弱动态各有完整视频帧。另录到首页处于光场建立阶段时的实际点击和后续透镜转场。[首页四阶段](screenshots/alignment.png) · [慢演化三相位](screenshots/field-phases.png) · [按压离焦与其他路由](screenshots/defocus.png) · [入场中点击](../runs/07F/entry-input-20261207T191541439Z/session/)
- 主专项在真实 HTML 记录了 12 个方向/环境样本，累计 21 组、662 张原始帧。首个目标环境画帧距离场样本 44–286 ms，连续相位在事前定义的误差范围内。档案和正文的后退/前进各实际触发 BFCache，档案恢复到 1,141 CSS px 的选中位置。正文停留至少 6.2 秒仍保持一帧环境绘制，后续环境使用真实进入时间。[棱镜双向](screenshots/prism.png) · [透镜与平板双向](screenshots/lens-slab.png) · [世界状态](world-continuity.json)
- 移动 trace 使用 4 倍 CPU 降速及 150 ms 延迟，冷缓存从首页触控进入档案，录制到棱镜转场结束。采样检查点前共绘制至少 19 帧，测得两个长任务。组件静止时减少重复采样，指针、焦点、按键和选中状态仍立即更新。[移动原始 JPEG 帧](../runs/07F/optimized-20261207T190838040Z/continuity/mobile-route-optics/) · [压缩 trace](../runs/07F/optimized-20261207T190838040Z/continuity/mobile-trace.json.gz) · [生命周期与性能](lifecycle-performance.json)
- 独立光场冷启动样本移动端为 1,220 / 1,260 / 1,256 ms，三次 CLS 均约 0.0095，首屏美术计入光学代码后为 293,453 B。桌面 LCP 为 72 / 60 / 60 ms。六次样本均未记录到长任务。移动转场的额外 trace 仍有两个长任务，原始记录保留。[光场回归与六次冷采样](../runs/07F/optimized-20261207T190838040Z/field/scene.json)
- 原生导航另测独立标签、外链、下载、后退/前进、深链接、损坏或拒绝存储、缺少 Navigation API、可选转场脚本失败、动画中再次操作和实时减弱动态。外链验证使用两个不同的本机回环来源并保留生成站点的实际外链属性。隐藏恢复测试明确模拟浏览器信号，BFCache 和离屏恢复分别来自真实历史遍历和滚动。[原始浏览器报告](../runs/07F/optimized-20261207T190838040Z/continuity/continuity.json) · [外链、标签、隐藏与下载](../runs/07F/optimized-20261207T190838040Z/links/continuity.json)
- 优化前项目键盘操作的移动 Event Timing 最大为 208 ms，优化后同组最大为 40 ms。三次冷样本后段的长任务由 27–31 个降为每次 1 个。双主题联验完成 130 项布局、665 个静态引用和 2,402 个 HTTP 响应，无本地 404。20 张 rupture 截图逐张匹配冻结哈希，六篇正文及其锚点、271 个保护路径或登记旧址均核对通过。[前一轮性能](../runs/07F/delivery-20261207T185943998Z/joint/performance.json) · [优化后性能](../runs/07F/optimized-20261207T190838040Z/joint/performance.json) · [保护结果](protection.json)

## 复现

在仓库根目录运行，给每次录制分配新目录。本专项用 Chromium DevTools 录制原始 JPEG 序列并保留每帧的真实时间戳，另输出时序 JSON、截屏和移动性能 trace。普通运行使用现有真实 HTML。

```powershell
$id = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$run = Join-Path $PWD "artifacts/runs/07F/recheck-$id"
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
node hexo-core/tests/glass-continuity.cjs "$run/continuity"
node hexo-core/tests/glass-continuity.cjs "$run/links" --links
node hexo-core/tests/glass-continuity.cjs "$run/intro" --intro
node hexo-core/tests/glass-environment.cjs "$run/field"
node hexo-core/tests/glass-pages.cjs "$run/pages"
node art_resources/verify.cjs
```
