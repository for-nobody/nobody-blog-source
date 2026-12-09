# 07G · 07A 强制要求逐项追踪

下表保留 2026-12-08 的技术核对结果。维护者于 2026-12-09 拒绝 07G-12 最终视觉验收。未满足的视觉目标逐项对应原 G 编号，详见归档母卡的 F01–F10。[最终结项](experiment-closeout.md)

证据来自同一次真实 Hexo 构建和独立回环夹具。浏览器为 Windows 11 上的 Chromium 158.0.8127.108。正式页实拍覆盖 1440×900、390×844 的四种模式及十档额外视口、横屏和 200% 缩放。组件矩阵和 07B 光学台用于单变量干预，同一发布构建用于真实光场、转场和业务核验。移动性能以 CPU 4 倍降速、150 ms 延迟、200,000 / 93,750 B/s 下行 / 上行采集。

| 要求 | 设计和观测 | 技术结论与证据 |
| --- | --- | --- |
| G01 | 明亮的单一环境，艺术构图、刚性几何及实验室光链在同一首页相交。大卫和高饱和光谱在窄屏保留，区域视图使用独立的受光关系。 | PASS。[五页桌面](screenshots/desktop.png) · [五页手机](screenshots/mobile.png) · [固定光相位的强化对照](screenshots/before-after.png) |
| G02 | 正式页实际改变上游角度、入光和局部指针。诊断镜片矩阵分别记录折射、光谱分离、接收面焦散、掠射反射、透镜汇聚、磨砂散射。 | PASS。[正式页光场](../runs/07G/final-20261208T093012166Z/field/scene.json) · [光学台实拍](../runs/07G/final-20261208T093012166Z/prototype/pages/) |
| G03 | 大卫和装置前后层、越界巨构和下方光路在 320、844 横屏、1920 及 2560 宽仍可辨。 | PASS。[巨构与窄屏](../runs/07G/final-20261208T093012166Z/field/) · [正式布局矩阵](../runs/07G/final-20261208T093012166Z/visual/pages.json) |
| G04 | 方向光、面光、边缘光和间接光共享 48 秒世界周期，光源关闭、偏转和自然演化分别产生可测影像变化。 | PASS。[光场及源数据](../runs/07G/final-20261208T093012166Z/field/scene.json) · [实际时间与共享世界](../runs/07G/final-20261208T093012166Z/continuity/continuity.json) |
| G05 | 正式首页分别改变线性光链透镜、非线性链耦合器和源角，记录屏幕、发卷、雕像后接收区结果。档案改为接收真实薄片边缘，InputFlow 增强板面的焦散折叠。 | PASS。[光链干预](../runs/07G/final-20261208T093012166Z/field/scene.json) · [强化对照](screenshots/before-after.png) |
| G06 | 同几何六材质、同材质多几何分别比较真实画布，记录折射率、透射散射和镀膜响应。 | PASS。[材质、几何和原始像素](../runs/07G/final-20261208T093012166Z/components/pages/) · [测量](../runs/07G/final-20261208T093012166Z/components/checks.json) |
| G07 | 用固定几何拍摄倒角、刻蚀、切面、V 沟槽、层压、镀膜在多光照中的厚度、方向及亮度变化。 | PASS。[加工矩阵](../runs/07G/final-20261208T093012166Z/components/pages/) |
| G08 | 环境光、局部材质和功能语义分别取样。冷、暖、强光谱全局合成对比和组件实际状态对比满足阈值。正式主题源与生成模板单独做品牌审查。 | PASS。[正式页合成对比](../runs/07G/final-20261208T093012166Z/visual/pages.json) · [组件颜色记录](../runs/07G/final-20261208T093012166Z/components/checks.json) · [发布检查](publication-and-protection.json) |
| G09 | 四组组件质量、吸引、远离挽留与回归均记录逐帧位移，另验大卫同一刚体和稳定链接命中。 | PASS。[组件轨迹](../runs/07G/final-20261208T093012166Z/components/) · [大卫和导航](../runs/07G/final-20261208T093012166Z/field/scene.json) |
| G10 | 实测透明、有色、棱镜、磨砂旁的指针局部受光，以及断入射光。正文在选择文字及长时停留时保持稳定。 | PASS。[覆盖和遮光](../runs/07G/final-20261208T093012166Z/prototype/pages/) · [正式页光学与阅读](../runs/07G/final-20261208T093012166Z/field/scene.json) |
| G11 | Environment、Illumination 和 Interaction 共用世界时间。Geometry、Material 及 Optical Transport 共用器件与物性表。Color 按世界光谱和应用语义求值，Interface 与 Content 维持独立 DOM、输入和排版。 | PASS。[世界、接收面及原生事件实录](../runs/07G/final-20261208T093012166Z/continuity/continuity.json) |
| G12 | 七族、独立形体/材料工艺、适用的静态/焦点/按下/选中/展开/禁用均在诊断和正式 DOM 中复验。屏蔽美术后，导航及控制器仍由同一组件绘制。 | PASS。[组件状态与去图](../runs/07G/final-20261208T093012166Z/components/pages/) · [正式 Art-off 桌面](screenshots/art-off-desktop.png) · [手机](screenshots/art-off-mobile.png) |
| G13 | 七个真实技能刻在同一不规则板，保持连接沟槽与渲染坐标。实际 Qt 局部受光、窄屏和键盘定位覆盖。 | PASS。[聚光实拍](../runs/07G/final-20261208T093012166Z/visual/observatory-local-focus.png) · [刻痕测量](../runs/07G/final-20261208T093012166Z/components/checks.json) |
| G14 | 大卫保持完整轮廓，发、脸、肩和厚颈由不同加工和局部光路响应。源偏转、源遮挡、局部指针、姿态变化均实际见到。 | PASS。[大卫局部实证](screenshots/optical-details.png) · [实际光场](../runs/07G/final-20261208T093012166Z/field/scene.json) |
| G15 | 正式首页有易读主轴、斜向光学轴和多层平衡轴，导航靠左下，超大装置/大卫/悬浮小件相交并保留不同尺度。 | PASS。[真实首页及宽屏矩阵](../runs/07G/final-20261208T093012166Z/visual/) |
| G16 | Direct、Engraved、Projected、Spatial 四形态联验，屏幕阅读树只保留语义字标。四角色字体及字体缺失时的实际字形回退有数据。 | PASS。[排版、字形与实际投影](../runs/07G/final-20261208T093012166Z/visual/pages.json) |
| G17 | 五类区构图及各模式可读，真实路由、目录、长篇代码及选择复制通过。当前六篇文章原始正文没有嵌入图像节点。Art-off 限制在艺术节点。 | PASS。[五区实拍](screenshots/desktop.png) · [原生内容检查](publication-and-protection.json) · [联合功能](../runs/07G/final-20261208T093012166Z/joint/functional.json) |
| G18 | 首次四段、离焦、四种跨区语言、双向路线、首帧色温/相位和返回选中薄片均可重测。 | PASS。[事件与转场原片](../runs/07G/final-20261208T093012166Z/continuity/) · [整理报告](continuity-and-optics.json) |
| G19 | 原生链接、触控、键盘、焦点、缩放、轴外溢、防闪错主题、降动态和故障覆盖。合成对比、桌面/移动冷暖及真实交互代理记录。 | PASS。[真实页面矩阵](../runs/07G/final-20261208T093012166Z/visual/pages.json) · [移动 trace](../runs/07G/final-20261208T093012166Z/continuity/mobile-trace.json.gz) · [性能](performance-summary.json) |
| G20 | 29 张原图和许可未知项保留，正式 WebP 文件有来源和尺寸记录。去图动态、静态各有原始帧和网络拦截。不发布原图与证据。Rupture 视觉、源与资源冻结。 | 技术 PASS。维护者视觉确认在 07G-12 等待回复。[发布与保护](publication-and-protection.json) · [视觉审阅包](README.md) |

## 反退化检查

| 检查 | 结果 | 直接证据 |
| --- | --- | --- |
| 通用圆角透明界面或仅 blur/opacity | PASS | 顶点、厚边、接合线和加工依旧可辨，七族有独立几何与实际状态。[Art-off](screenshots/art-off-desktop.png) · [组件矩阵](../runs/07G/final-20261208T093012166Z/components/pages/) |
| 单张环境图、静态高光冒充响应或没有实际接收面 | PASS | 四个 WebP 文件对应两种响应式衍生件，分别是大卫和透镜边缘。接收点随上游干预而改变，遮光使皮肤投影能量归零。[光场回归](../runs/07G/final-20261208T093012166Z/field/scene.json) |
| 无状态彩谱、鼠标自发光、短 hover scale 冒充刚体与挽留 | PASS | 按量化的时间、波段和材质绘制，去光测试及真实位移通过。[光学台](../runs/07G/final-20261208T093012166Z/prototype/) · [四组件轨迹](../runs/07G/final-20261208T093012166Z/components/) |
| 普通技能雷达、两栏 Hero 或窄屏隐藏艺术 | PASS | 真实刻痕和越界空间构图在桌面、手机以及 320 px 均可见。[桌面](screenshots/desktop.png) · [手机](screenshots/mobile.png) |
| 只淡入淡出、跨页重启相位或全文折射 | PASS | 棱镜、透镜及平板改变真实角、深度、折射图案；原正文的阅读层及文本稳定。[连续性与光学](continuity-and-optics.json) |
| 禁止品牌暗示、为过性能阈值削弱默认画面 | PASS | 发布源、HTML、网络清单及实际截图审阅。正常与去图样本分开，性能采正常模式。[发布检查](publication-and-protection.json) · [正常性能](performance-summary.json) |
