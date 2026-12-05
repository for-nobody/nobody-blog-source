# rupture 美术资源

原图由项目维护者提供并标注为 AI 生成。生成工具、时间和原始提示词未提供。本阶段使用权来自维护者对候选素材的明确授权。网站的源码及文章许可证沿用根目录声明，候选原图的独立许可、独占权及再授权范围未另行声明。

所有采用的发布件位于 `source/rupture/assets/`，由 Chrome Canvas 按原比例缩放并编码为 WebP。桌面与手机选取对应尺寸，画面裁切、对比度和叠色由主题 CSS 控制。下列公开路径以站点根路径为例。

| 原图批次 | 原始文件 | 发布路径 | 用于 | 尺寸 | 字节 | Alpha |
| --- | --- | --- | --- | --- | ---: | --- |
| V1 | Surreal Glitch-Melt Marble Bust.png | `/rupture/assets/hero-bust.webp` | 首页雕塑 | 864 × 1003 | 179850 | 有 |
| V1 | Surreal Glitch-Melt Marble Bust.png | `/rupture/assets/hero-bust-small.webp` | 手机首页雕塑 | 520 × 604 | 73670 | 有 |
| V2 | Glitched Neon Wireframe Sunset.png | `/rupture/assets/hero-horizon.webp` | 首页地平线 | 1440 × 810 | 66304 | 无 |
| V2 | Glitched Neon Wireframe Sunset.png | `/rupture/assets/hero-horizon-small.webp` | 手机首页地平线 | 760 × 428 | 26178 | 无 |
| V2 | Neon RGB Glitch Overlay.png | `/rupture/assets/hero-signal.webp` | 桌面首页局部信号条 | 650 × 433 | 56714 | 有 |
| V2 | Glitching Chrome Orb with Neon Fractures.png | `/rupture/assets/about-orb.webp` | 关于页镀铬球体 | 620 × 620 | 92772 | 有 |
| V2 | Neon Wireframe Mountain Glitchscape.png | `/rupture/assets/archive-terrain.webp` | 文章索引页远景 | 920 × 518 | 42186 | 无 |
| V2 | Molten Chrome and Blackmetal Shards.png | `/rupture/assets/project-shards.webp` | 项目页展板 | 900 × 600 | 166672 | 有 |

6 张原图生成 8 张发布件。剩余 21 张保留在候选库。所有图片均为非平铺合成，CRT 候选纹理未采用。透明度、原始尺寸和编码质量见仓库的 `artifacts/06B/asset-optimization.json`，四种背景的边缘对照见 `asset-alpha.png`。rupture 使用系统字体与 CSS 几何装饰，未新增第三方字体、图标或图库资源。

## 既有 glass 图标

glass 保留 CDN 上的 Font Awesome Free 6.5.0。该版本的代码采用 MIT，网页字体采用 SIL OFL 1.1，SVG/JS 图标采用 CC BY 4.0。现行主题沿用原有的 CDN 文件及其中的归属声明。 [Font Awesome Free 6.5.0 许可](https://github.com/FortAwesome/Font-Awesome/blob/6.5.0/LICENSE.txt)
