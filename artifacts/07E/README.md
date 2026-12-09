# 07E · 页面、光学排版与空间构图

Glass 的五个区域同时通过真实 Hexo 路由挂载。静态模式保持可见的光谱、材质和排版，Art-off 使用正式样式停用美术画布及原画，保留文字、工艺、真实的操作和内容。逐页实拍与实际数据核对用于本卡验收。[07D 场景基线](../07D/README.md) · [07A 规范](../../tasks/archived_tasks/07A_GLASS_DESIGN_BASELINE.md)

## 区域布局

| 路由 | 构图 | 层与操作 |
| --- | --- | --- |
| `/` | 在左上至右下的入射与传输方向上，近处凸透镜和右棱面越过观察窗，大卫在中景，远景以细轮廓空间字和远器件拉开距离。真实字标形成独立阅读轴，斜向投影跨过器件。 | 左下复合台座内的四个装置采用原生链接。透镜滑杆及光场暂停在导航上方。雕像沿用 07D 的同一原画与曲面、发卷、厚颈和肩胸材质。手机重排了标题和巨构裁切。 |
| `/about/` | 偏左的大幅不规则观察板与偏右、错位的磨砂简介铭牌，右上越屏环及远处光谱保留留白。 | 同一块板内有层压、切面、V 形沟槽及刻痕，共用真实技能的顶点和标签。局部瞄准增加对应刻痕亮度，七个技能可分别聚焦。简介原文、实际文章数和 GitHub 入口在独立铭牌。 |
| `/archives/`、日期、分类、标签及分页 | 线性日期轴由切片前沿固定，三档横向错位、厚边和镀膜叠影形成深度。玻璃装置沿斜入射方向漂浮。 | 正文摘录使用稳定平面排版。树状路径、筛选及分页保留实际仓库数据。原生文章链接位于切片内，挂有进入阅读区域的锚点。 |
| `/projects/` | 独立的玻璃展品和白底刻印铭牌，下方光路接收面与远场棱镜分离。窄屏先见展品，再看项目信息和链接。 | 输入透镜、转换棱镜和输出平板共同构成 InputFlow 的光路。算法与 C++ 使用不同几何和材质，真实空分类保留。分类按下直接更新 `aria-pressed`、`inert` 和可见的展品面板。 |
| `/2026/01/28/qt-01-first-project/` 等正文及通用页 | 白色稳定实体阅读板用倒角侧边与低饱和背景，减少外围亮度、色谱及运动。桌面目录固定在正文旁，窄屏折叠到正文前。 | 保留原文、图片、代码、链接和锚点，正文可选取。目录通过原生 `details` 操作，窄屏选中条目后收起并保留原生锚点导航，Escape 归还焦点。阅读环反映原始阅读进度。 |

## 排版和工艺

| 角色 | 字体与实际应用 |
| --- | --- |
| Display | Bahnschrift、Aptos Display、Segoe UI 的系统顺序。首页字标及项目名称使用较厚笔画和稳定端点。 |
| Heading | Segoe UI、微软雅黑 UI 与系统回退。区分各区域主标题、读板内标题及控件标签。 |
| Reading | Georgia、微软雅黑及苹方的正文回退组合。正文 17 px，行高约 31 px，内容列最多 67ch，横向超长的代码和表格局部滚动。 |
| Instrument | Consolas、系统等宽字体与中文系统回退。日期、属性、读数及透镜控制。 |

Direct 字标来自唯一的语义标题。Projected 把该标题的同一字串投射到实时传输末端，使用七个波段、折射偏移、读数与射线交点。Spatial 在远层用源文字的放大轮廓，越过视口并被器件遮挡。两个 Canvas 都属于 `aria-hidden` 的装饰场。Engraved 使用导航沟槽和刻痕标签、技能板刻痕、简介和项目铭牌的刻印。字体调用系统安装字集，站点没有新增字体文件、CDN 或许可依赖。

## 实拍和布局

- 五类页面原生实拍，项目拼图展示触发真实“解决方案”按钮后的 InputFlow。[桌面](screenshots/desktop.png) · [手机](screenshots/mobile.png) · [Art-off 静态](screenshots/art-off.png) · [首页原尺寸](screenshots/origin.png)
- 真实光学响应与交互，包含棱镜挽留、技能局部聚光、展开分类、InputFlow 光路、原始代码及选字。[交互实拍](screenshots/interaction.png) · [光源偏移时的字标投影](../runs/07E/delivery-20261207T182339642Z/pages/origin-projection-shifted.png) · [移动目录](../runs/07E/delivery-20261207T182339642Z/pages/quiet-contents-open.png)
- 07A 冻结的旧 Glass 首页、关于页与 07E 当前版本使用同等静态条件对照。06E Rupture 的 20 张冻结截图与当前截图逐张比较 SHA-256。[Glass 对照](screenshots/comparison.png) · [Rupture 对照](screenshots/rupture-reference.png) · [哈希与文章正文复核](verification.json)
- 专项采集 72 张，检查 90 个布局。五区域在 1440×900、390×844 均采正常动态、正常静态、Art-off 动态、Art-off 静态，再测 320×800、360×800、680/681×820、768×1024、1024×768、1920×1080、2560×1440、844×390、720×450。真实 2 倍页面缩放验得 720 px 布局的可视宽度为 360 px，无页面横向溢出。[原始截图目录](../runs/07E/delivery-20261207T182339642Z/pages/) · [布局与交互 JSON](../runs/07E/delivery-20261207T182339642Z/pages/pages.json)

## 对比度、字体和运行成本

Chromium 的实际字形来自 Bahnschrift Bold、Microsoft YaHei UI Bold、Georgia / Microsoft YaHei 和 Consolas。模拟字体缺失后实际回退至 Arial，未请求站点字体。正文实测 17 px、30.94 px 行高，原生选择和复制保留，超长代码局部横滚。导航棱镜在接近和挽留中维持 106.8 × 64 CSS px 的同一命中矩形，中键和 Ctrl+点击分别打开实际的关于和归档链接。

| 真实合成取样 | 对比度 | 通过阈值 |
| --- | ---: | ---: |
| 首页字标 | 3.90:1 | 3:1 |
| 首页 motto | 9.49:1 | 4.5:1 |
| 导航当前入口 | 11.98:1 | 4.5:1 |
| Qt 技能标签 | 4.86:1 | 4.5:1 |
| 归档标题链接 | 8.55:1 | 3:1 |
| 正文段落 | 12.89:1 | 4.5:1 |

本地 Chromium 冷启动各取 3 次。桌面首页 LCP 80–100 ms，CLS 0.0056，美术传输 573,741 B。移动模拟为 CPU 4 倍降速、150 ms 延迟及 200,000 / 93,750 B/s 下载 / 上传，LCP 1,120–1,168 ms，CLS 0.0095，美术传输 275,445 B。该节流下每次仍有 4–13 个长任务与 50–83 ms 的帧间隔 P95，完整帧时间留在原始报告，供 07G 验收时复测。[画布、断图回退及性能样本](../runs/07E/delivery-20261207T182339642Z/field/scene.json)

双主题均完成 15 条生产路由及 65 项布局检查，专项业务测试覆盖停用 JS 时的 rupture、CSS / JS 缺失回退、无本地 404、分类过滤分页、文章锚点、三类项目选择及主题偏好迁移。发布清单记录生成文件的哈希与体积。[退出码](../runs/07E/delivery-20261207T182339642Z/results.txt) · [发布清单](publication.json) · [双主题验收目录](../runs/07E/delivery-20261207T182339642Z/joint/)

## 07F 接口

页面根 `main[data-scene]` 标识 `origin`、`observatory`、`archive`、`exhibition` 和 `quiet`。`data-optical-entry` 标明同址目的区域，所有链接仍为原生 URL。`data-scene-anchor` 提供首页光场、观测台、归档棱镜、文章薄片、展馆棱镜、项目展品及阅读板的可测 DOM 矩形。归档薄片用所在文章的实际链接区分。

`glass/theme.js` 导出 `getGlassScene(root)`，暴露 `{id, optics, environment}`。环境对象提供 `setLighting()`、`snapshot()` 和 `dispose()`，07C 的组件对象保留原接口。首页的光源、刚体与接收面沿用 `homeRegion`。其余区域使用 `environment/regions.js` 的 `regions` 和共同绝对光场时钟。正文保留自己的静态采样，跨文档时序应继续从统一绝对时间推导。记录仅提供区域与锚点，入离场和转场链属于 07F。

## 复现

从仓库根目录清理、重建并分配新的本地验收目录。`--preview` 只采各页面两档正常画面，完整模式另核对业务、字号、合成对比和空间响应。

```powershell
$id = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$run = Join-Path $PWD "artifacts/runs/07E/recheck-$id"
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
node hexo-core/tests/glass-pages.cjs "$run/pages"
node hexo-core/tests/glass-environment.cjs "$run/field"
npm.cmd --prefix hexo-core test
New-Item -ItemType Directory -Path "$run/stage1" | Out-Null
$env:STAGE1_SCREENSHOTS = "$run/stage1"
npm.cmd --prefix hexo-core run test:browser
$env:THEME_EVIDENCE = "$run/joint"
npm.cmd --prefix hexo-core run test:acceptance
$env:RUPTURE_EVIDENCE = "$run/rupture"
npm.cmd --prefix hexo-core run test:rupture-visual
$env:GLASS_COMPONENT_EVIDENCE = "$run/components"
node hexo-core/tests/glass-components.cjs
node art_resources/verify.cjs
```

核验冻结 Rupture 截图时，按 [复核结果](verification.json) 的文件名，对 `$run/rupture/rupture-visual/` 与 `artifacts/runs/06E/closeout-20261206T023008943Z/rupture-visual/` 的同名文件运行 `Get-FileHash -Algorithm SHA256`。
