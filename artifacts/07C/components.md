# Glass 组件的复用方法

生产模块在 `hexo-core/themes/nobody-lab/source/glass/`。组件脚本与样式随已有 Glass 选择加载，关闭 JavaScript 和默认 Rupture 仍走原入口。测试试板单独服务，源码在 `hexo-core/tests/glass-component-fixture/`。

## 模块与参数

| 模块 | 输出和职责 |
| --- | --- |
| `optics/world.js` | 07B 的相位、共同光源、世界对象/接收面与刚体积分。保留 48 秒周期、同一生命周期和稳定锚点。组件质量配置可以通过比例调整作用半径与位移，保持质量、刚度与阻尼独立。 |
| `optics/transport.js` | 七个波段、Cauchy 折射率、Snell 折射、Schlick 反射和近轴透镜。07B 原型改为从这些正式模块导入，原始证据保留。 |
| `optics/materials.js` | 六种 UI 材质以及 07B 场景沿用的 flint。读出沿厚度的透射、吸收、散射，按视角和光源求反射、色谱与样本入射系数。 |
| `components/catalog.js` | 十类稳定几何 ID、尺寸比、局部轮廓、法线近似、焦距与厚度，六加工的定义，七组件族的组合预设。 |
| `components/color.js` | 环境、功能色分层。环境根据温度、能量与光谱变化，功能色根据固定色种推导。材质色由射线系数求解。 |
| `components/paint.js` | 近似折射、接收光斑、菲涅耳边缘和角度相关镀膜，本地分面、沟槽及蚀刻。读取实时世界和对象姿态，语义层保持原生 DOM。 |
| `components/runtime.js` | `mountOpticalComponents(root, { clock, appearance })`。返回 `add(element)`、`remove(element)`、`setAppearance(settings, environmentElement)`、`snapshot()`、`dispose()`。一条 RAF 随可见性运行，启动后的自动绘制最多 3.9 秒，随后按输入及稳定回弹调度。移除时释放事件、观察器、Canvas 与世界对象。Canvas 上下文恢复后重绘。 |

控制的原生外部矩形是世界锚点。Canvas 只画局部设备，视觉内层用位移和旋转表达 07B 刚体，DOM 的文字、语义和实际命中区保持固定。世界位置使用视口 CSS px。轮廓在约 −1 至 1 的局部坐标，画布按模板留出的宽高映射。几何宽高比是推荐内在比例，等比的球和环固定使用较短边。Canvas DPR 上限 1.65。刻痕与 DOM 标签位置由同一响应式锚点数组产生。光学坐标考虑画布相对命中矩形的偏移。聚光依照有效面光、透射和局部距离衰减，并裁切在真实几何内。空闲停绘期间，世界时间继续由绝对时钟定义，恢复时用当前相位取样。

几何使用 `sphere`、`convex`、`concave`、`prism`、`slab`、`ring`、`cube`、`polyhedron`、`freeform`、`compound`。例如凸/凹透镜的局部焦距分别为 +1.6、−1.6，不规则平板的厚度系数为 0.49，立方体为 0.89，折射线条通过轮廓与表面法线映射。所有系数是组件渲染尺度下的近似，绝对物理尺寸尚未标定。

| 材质 | n 参考值 | 色散 B | 透射 | 粗糙度/散射 | 接收与外观 |
| --- | ---: | ---: | ---: | --- | --- |
| clear | 1.48 | 0.010 | 0.96 | 0.025 / 0.025 | 清澈区折射视线网格，小散射 |
| frosted | 1.48 | 0.010 | 0.76 | 0.70 / 0.68 | 扩散接收，保留低频细节 |
| tinted | 1.49 | 0.012 | 0.86 | 0.045 / 0.047 | RGB 吸收比例 0.38/0.94/0.83，透射偏绿 |
| tinted-frosted | 1.51 | 0.014 | 0.72 | 0.61 / 0.61 | 选频和磨砂共同作用，可作状态或标签衬面 |
| dichroic | 1.52 | 0.024 | 0.83 | 0.09 / 0.09 | 角度相关膜层，反射与透射分开求能量 |
| opal | 1.47 | 0.007 | 0.59 | 0.94 / 0.94 | 乳白接收，压低背景网格，适合稳定阅读面 |

角度使用弧度。透射按 n、参考波段、视角与厚度近似。吸收按光路深度求指数，粗糙度与散射降低高频细节。薄膜用相位近似分配波段反射与透射，颜色是 435–655 nm 七波段的屏幕近似。此模型不包含复杂体渲染或全站光线追踪。

加工预设可组合。倒角用外侧厚度与内收面，V 形沟槽用两个相反法线截面，磨砂蚀刻用局部等距细粒散射，精密切面按平面朝向受光，镀膜按入射与视角重分配波段，夹层按固定不同深度错开并产生视差。刻痕的文本是唯一可读 DOM。Canvas 线条和散射纹理均在可访问树外。

## 功能与属性

| 族 | 当前正式 Glass 代表项 | 在 07E 可复用的现有功能 |
| --- | --- | --- |
| Lens | 首页链接 | 主页/返回、已有独立按钮 |
| Prism | 关于链接 | 区域导航、方向转换 |
| Slab | 文章入口、归档过滤与树状分类 | 标签、目录、阅读板、项目铭牌 |
| Polyhedral | 项目入口 | 原生项目分类和展品，试板已验证 `aria-pressed` 与真实面板 |
| Sphere | 关于页 GitHub 链接 | 现有小型图标链接和操作节点 |
| Ring | 正文原有滚动进度的环形反馈 | 读数或控制。原进度条业务契约仍可复用 |
| Compound | 主导航基座、固定技能板 | 各自原生的入口与不规则刻痕连接、复合装置 |

```html
<button type="button" data-optic="slab" data-optic-id="archive-filter"
    data-optic-material="tinted-frosted" data-optic-work="bevel laminate"
    data-optic-receiver aria-pressed="false">
    <span class="optic-stone" data-optic-view aria-hidden="true"></span>
    <span class="optic-caption">筛选教程</span>
</button>
```

`data-optic` 选族，`data-optic-id` 在同一世界唯一，支持明确覆盖 `data-optic-geometry`、`data-optic-material`、`data-optic-work`、`data-optic-mass`（light / medium / heavy / fixed）、`data-optic-motion` 与 `data-optic-strength`。非交互外壳默认固定。真实链接/按钮自己维护 `aria-current`、`aria-pressed` 或 `aria-expanded`；进度用 `role=progressbar` 与 `data-optic-progress`。普通导航不需要 disabled，静态展品不需要 pressed、expanded 或焦点。固定刻痕可聚焦和照明，无独立位移。组件的文字、深色轮廓和浅色键线提供语义与可见焦点。

## 三层颜色

- 环境由共同光源的温度和能量决定，输出 ambient、rim 与 dark；光谱高频变化可以影响面层和阴影。
- 材质由几何厚度、IOR、波段色散、吸收、粗糙度、镀膜和散射共同决定。透明板、磨砂板、动态二向色与乳白区有不同灰阶、谱线及背景细节。
- 功能使用四个固定 OKLCH 色种。aquifer 的色相/色度为 235°/0.155，mineral 164°/0.135，ember 36°/0.175，slate 232°/0.045。角色明确指定明度及色度比例。转换为线性 sRGB，在越界时以二分降低色度，保留明度与色相。主色、状态及背景取样存于实测报告，完整角色表保存在原始 `catalog.json`，颜色随会话稳定。
