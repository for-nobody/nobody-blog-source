# rupture 候选素材

两批 PNG 来自维护者提供的本地素材。V1 `Classical Corruption` 有 10 张，V2 `Digital Environment` 有 17 张。06D 按 06A 历史 SHA-256 清单逐一校验并移动到 `originals/`。生成日期和原始提示词暂未提供。图片包含 OpenAI C2PA 声明，保留来源块及其中的服务证书。独立再利用许可尚未声明。维护者同意在本项目源仓库公开候选图。[候选清单](manifest.yml)

清单中原图及提示词路径相对于本目录。衍生资源路径相对于 `hexo-core/themes/nobody-lab/source/`。`alpha.channel` 记录 PNG Alpha 通道，`fullyTransparent` 和 `partiallyTransparent` 为解码后相应像素数。已采用的 6 张原图对应 8 件正式 WebP。[发布件索引](../../hexo-core/themes/nobody-lab/ASSET_CREDITS.md)

## V3 品牌图标

维护者提供的 ChatGPT 生成母版位于 `originals/v3-Brand_Identity/rupture-favicon.svg`。原始提示词和生成日期未知，独立再利用许可未声明。SVG 的 `viewBox` 是矢量坐标范围，`alpha.transparentExterior` 描述透明外缘。PNG 衍生件登记解码像素尺寸及 alpha，ICO 逐帧登记编码、像素尺寸、透明度、字节和哈希。

正式 SVG 与母版逐字节相同。两条路径均通过 Git 属性保留原始换行，跨平台检出后仍使用清单中的哈希。Chrome 158.0.8127.108 的 Canvas 将 SVG 直接渲染为 16、32、48 像素 RGBA PNG。ICO 内嵌三帧 PNG，16 和 32 像素同时作为独立后备文件。用以下命令把衍生件、预览及报告输出到新目录。

```powershell
node art_resources/rupture/render-favicon.cjs artifacts/runs/08/favicon-recheck
node art_resources/verify.cjs
```

当前清单共 28 个原图和 12 个发布件，包括 27 张 PNG、1 个 SVG、原有 8 个 WebP 及 4 个图标发布件。[发布件索引](../../hexo-core/themes/nobody-lab/ASSET_CREDITS.md)
