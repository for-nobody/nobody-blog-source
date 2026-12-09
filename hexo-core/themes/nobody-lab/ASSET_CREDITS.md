# rupture 美术资源

原图由项目维护者提供并标注为 AI 生成。生成工具、时间和原始提示词未提供。本阶段使用权来自维护者对候选素材的明确授权。网站的源码及文章许可证沿用根目录声明，候选原图的独立许可、独占权及再授权范围未另行声明。

所有采用的发布件位于 `source/rupture/assets/`，由 Chrome Canvas 按原比例缩放并编码为 WebP。桌面与手机选取对应尺寸，画面裁切、对比度和叠色由主题 CSS 控制。下列公开路径以站点根路径为例。

| 原图批次 | 原始文件 | 发布路径 | 用于 | 尺寸 | 字节 | Alpha | 候选清单 ID |
| --- | --- | --- | --- | --- | ---: | --- | --- |
| V1 | Surreal Glitch-Melt Marble Bust.png | `/rupture/assets/hero-bust.webp` | 首页雕塑 | 864 × 1003 | 179850 | 有 | `v1-surreal-glitch-melt-marble-bust` |
| V1 | Surreal Glitch-Melt Marble Bust.png | `/rupture/assets/hero-bust-small.webp` | 手机首页雕塑 | 520 × 604 | 73670 | 有 | `v1-surreal-glitch-melt-marble-bust` |
| V2 | Glitched Neon Wireframe Sunset.png | `/rupture/assets/hero-horizon.webp` | 首页地平线 | 1440 × 810 | 66304 | 无 | `v2-glitched-neon-wireframe-sunset` |
| V2 | Glitched Neon Wireframe Sunset.png | `/rupture/assets/hero-horizon-small.webp` | 手机首页地平线 | 760 × 428 | 26178 | 无 | `v2-glitched-neon-wireframe-sunset` |
| V2 | Neon RGB Glitch Overlay.png | `/rupture/assets/hero-signal.webp` | 桌面首页局部信号条 | 650 × 433 | 56714 | 有 | `v2-neon-rgb-glitch-overlay` |
| V2 | Glitching Chrome Orb with Neon Fractures.png | `/rupture/assets/about-orb.webp` | 关于页镀铬球体 | 620 × 620 | 92772 | 有 | `v2-glitching-chrome-orb-with-neon-fractures` |
| V2 | Neon Wireframe Mountain Glitchscape.png | `/rupture/assets/archive-terrain.webp` | 文章索引页远景 | 920 × 518 | 42186 | 无 | `v2-neon-wireframe-mountain-glitchscape` |
| V2 | Molten Chrome and Blackmetal Shards.png | `/rupture/assets/project-shards.webp` | 项目页展板 | 900 × 600 | 166672 | 有 | `v2-molten-chrome-and-blackmetal-shards` |

6 张原图生成 8 张发布件，另有 21 张候选原图。候选清单 ID 对应每张原图的新相对路径和全部衍生文件。所有图片采用非平铺合成。rupture 使用系统字体与 CSS 几何装饰。[候选清单](../../../art_resources/rupture/manifest.yml) · [06B 编码报告](../../../artifacts/06B/asset-optimization.json) · [历史合成证据位置](../../../artifacts/README.md)

## 旧版 glass 图标

旧版 glass 使用 CDN 上的 Font Awesome Free 6.5.0。该版本的代码采用 MIT，网页字体采用 SIL OFL 1.1，SVG/JS 图标采用 CC BY 4.0。07E 的 Glass 使用原生字形和本地程序几何，实际页面没有图标 CDN 请求。[Font Awesome Free 6.5.0 许可](https://github.com/FortAwesome/Font-Awesome/blob/6.5.0/LICENSE.txt)

## glass 首页美术资源

维护者使用 ChatGPT 生成并提供原图供项目使用。生成型号、生成时间、独立复用许可和再授权范围未知。下列文件由 Chromium Canvas 按原始尺寸比例缩放后编码为 WebP，去除衍生件源元数据。桌面和移动浏览器按显示宽度与 DPR 选取变体。页面上的实时光路、折射、反射和接收面由本地代码计算。

| 原图批次 | 原始文件 | 发布路径 | 用于 | 尺寸 | 字节 | Alpha | 候选清单 ID |
| --- | --- | --- | --- | --- | ---: | --- | --- |
| 01 | david-optical-smooth.png | `/glass/assets/david-optical-smooth-bust-small.webp` | 雕塑形体与局部光学底图 | 426 × 568 | 71936 | 有 | `david-optical-smooth` |
| 01 | david-optical-smooth.png | `/glass/assets/david-optical-smooth-bust.webp` | 雕塑形体与局部光学底图 | 850 × 1133 | 253890 | 有 | `david-optical-smooth` |
| 02 | monumental-convex-lens.png | `/glass/assets/monumental-convex-lens-rim-small.webp` | 巨型透镜侧壁与边缘 | 680 × 383 | 59230 | 有 | `monumental-convex-lens` |
| 02 | monumental-convex-lens.png | `/glass/assets/monumental-convex-lens-rim.webp` | 巨型透镜侧壁与边缘 | 1240 × 698 | 175572 | 有 | `monumental-convex-lens` |

[glass 候选清单](../../../art_resources/glass/manifest.yml)
