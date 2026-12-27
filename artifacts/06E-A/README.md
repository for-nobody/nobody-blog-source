# 06E-A · Rupture 二次完善审阅

本机审阅服务提供正常的页面导航。若浏览器之前选择过 glass，可以在开发者工具控制台运行 `nobodyLabTheme.set('rupture')`。在 `hexo-core/` 运行 `npm run server -- --port 4040` 后使用下表的预览链接。

| 页面 | 审阅入口 |
| --- | --- |
| 首页 | [打开首页](http://127.0.0.1:4040/) |
| 关于我 | [打开关于页](http://127.0.0.1:4040/about/) |
| 项目 | [打开项目页](http://127.0.0.1:4040/projects/)，选择「解决方案」查看项目卡 |
| 文章列表 | [打开文章索引](http://127.0.0.1:4040/archives/) |
| 文章正文 | [打开 Qt 示例文章](http://127.0.0.1:4040/2026/01/28/qt-01-first-project/) |

## 对照与实录

- 2560×1440 首页、项目页及文章正文。图中每行左侧为改版前，右侧为改版后。首页外壳从 1680 扩至 2560 CSS px，正文文字列保持 848 CSS px。[宽屏对照](screenshots/wide.png)
- 五类页面的静态首屏。每行依次为改版前、改版后、改版前 Art-off、改版后 Art-off。去图后仍能查看分段顶栏、斜切铭牌、实体导航和方向性边界。[桌面 1440×900](screenshots/desktop-art-off.png) · [手机 390×844](screenshots/mobile-art-off.png)
- 入场关键帧来自真实浏览器的无输入录制，标注相对页面导航的时间。包含桌面、手机、平板、Art-off、项目页和索引。各阶段使用同一条重叠时间轴，CSS 中首页从切割到信号结束约 442 ms，关键帧时间包含导航及浏览器绘制开销。[入场关键帧](screenshots/entry.png)
- 实际鼠标悬停、按下、卡片边框错位与归档分类展开。按钮中心位置与项目卡盒尺寸由浏览器实测。[交互反馈](screenshots/interaction.png)
- 无操作等待时采集太阳遮片和局部色道位移。网格、碎片、状态扫描和窗口片段各有短暂动作时段。可以在页脚暂停并恢复，设置在当前浏览器跨页保存。[环境动效](screenshots/ambient.png)

## 复测

完整基线为 `artifacts/runs/06E-A/baseline-20261205T230742899Z/`，最终构建和复验为 `artifacts/runs/06E-A/final-20261205T232617743Z/`。运行 ID 使用 UTC，任务记录使用 Australia/Brisbane。完整 PNG、每帧 JPEG、测试日志、请求清单和原始性能数据在对应 run 中，随仓库交付的是精选证据。

从 `hexo-core/` 运行 `npm run clean`、`npm run build`、`npm test` 和 `npm run test:browser`。为 `THEME_EVIDENCE` 和 `RUPTURE_EVIDENCE` 指定一个新的 run 路径，再运行 `npm run test:acceptance` 和 `npm run test:rupture-visual`。基线工作树可用 `npm run test:rupture-visual -- --baseline` 采集原版。静态对照在减少动效下取样。Art-off 组屏蔽 rupture 外部美术请求并隐藏背景装饰，入场组保留 UI 自身的程序化图层。移动性能采用 4× CPU、150 ms 延迟和约 1.6 Mbps 下行，每场景冷测三次并保留暖测样本。

- [宽屏实测、浏览器阶段、主题隔离与自动化结果](verification.json)
- [前后性能、冷暖缓存和传输字节](performance-summary.json)
- [06E-A 归档](../../tasks/archived_tasks/06E-A.md) · [06E 母卡](../../tasks/archived_tasks/06E_RUPTURE_VISUAL_REINFORCEMENT.md)
