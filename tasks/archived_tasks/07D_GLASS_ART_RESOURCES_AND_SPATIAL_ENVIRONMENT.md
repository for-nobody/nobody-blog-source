# 07D · glass 美术资源治理及无限空间环境构建

> 2026-12-09 归档附记：本卡保留原阶段验收与当时的归档路径。所属 Task 07 的最终状态为 **CLOSED — EXPERIMENT FAILED - ARCHIVED**，07G-12 最终视觉验收为 FAIL。[失败结项](../../artifacts/07G/experiment-closeout.md)

- 状态：`COMPLETED`
- 阶段：Stage 2.6 — glass 独立重设计 / D
- 前置：07A、07B、07C 已归档；继承 06D 资源政策
- 后续：`07E_GLASS_PAGE_UI_AND_OPTICAL_TYPOGRAPHY.md`

## 执行契约（本卡与 07A 共同生效）

- 先读根 `README.md`、`tasks/README.md`、`art_resources/README.md`、`artifacts/README.md`、已归档 06A–06E（含 06E-A/B/C）及本卡前置任务；查看真实工作树、HEAD、锁文件、已有未提交/未跟踪内容。文档基于维护者提供的 2026-12-07 快照，实际代码和资源以执行现场为准。保护用户修改，不回退、覆盖或清理用户文件；未经明确授权不 commit/push/deploy，不改写历史。
- 07A 是规范性设计基线，后续卡不得重新把其 MUST 降为 SHOULD/MAY。`MUST` / “必须”均为阻断要求；实现路径和参数可自主选择并记录，视觉目标不可自主降低。新增效果与约束冲突时，先提出保真替代方案，试验并复测；仍不可达则标记 BLOCKED，写出缺口和需要维护者决定的事项。不能将降级体验设为默认、伪造证据或自行豁免。
- 同一 Hexo 核心、同址双模板、默认 rupture、偏好键及旧值迁移、真实数据/URL/锚点、原生浏览器导航、无 JS 默认 rupture、故障回退与非活动主题隔离均须保留。`layout/rupture/`、`source/rupture/` 及 rupture 已采用资源不得改动；确有共享层必要改动先证明隔离与必要性，完整复验。不得提前实施正式双主题切换、404 重设计、彩蛋、SEO/DNS/部署、InputFlow 详情站。不得在新 glass 网站视觉、HTML/CSS/JS、注释、标识符、组件/依赖命名、发布资源或公开介绍中引用 Google、Material You、Material 3 Expressive 或其品牌暗示；任务文档中的禁止条款只用于治理，不进入发布件。独立实现，不直接复制第三方设计系统。既有文章内容不因该禁令被擅改。
- 每卡开工记录真实基线；测试、截图、影片/关键帧、trace、网络和日志置于独立 `artifacts/runs/<任务号>/<run-id>/`（不复用旧路径）；精选可复现报告、索引及必要图像置于 `artifacts/<任务号>/`。按 06D 的规则保护历史证据，禁止生成概念图代替真实浏览器证据。必要的专项脚本随源码维护，不将 fixture、调试界面、候选原图或证据发布。测试失败和未运行都必须记录。
- 本卡所有阻断条目初始 `NOT RUN`，仅实测达标且有证据可标 `PASS`。`FAIL`/`NOT RUN` 保留 `IN_PROGRESS` 或 `BLOCKED`，不可归档；涉及维护者视觉确认的条目未确认即 NOT RUN。回写同一任务文件并按 tasks README 归档；下游仅在前置卡全部阻断项 PASS 并归档后开始正式实施（调查可在本卡范围内进行）。若下游发现前置缺陷，修复并重验相关关卡，不篡改过去测试记录。

## 1. 目标与真实快照

本卡负责候选库规范化、生产衍生件、光学环境与艺术装置（G03–G07、G11、G14、G20）；与 07E 页面排版、07F 完整转场分工。当前 `art_resources/glass/` 的七批 29 PNG 已由维护者提供，非空；README 仍写空库，尚无 `originals/`/`manifest.yml`。`art_resources/verify.cjs` 现只检查存在 manifest 的主题，若缺 `originals/` 也不会识别直接位于批次目录中的图片，故当前 verifier 成功不证明 glass 已登记。`ASSET_CREDITS.md` 有 rupture 资源记录及旧 glass 图标记录，必须保留原文的有效归属并更新实际采用项。附录 A 是实际读取的尺寸、字节、Alpha 和 SHA-256。

## 2. 原图归档及来源（阻断）

1. 迁移前记录 Git 跟踪/忽略、所有 29 张原图路径、SHA-256、字节、PNG 格式、尺寸、Alpha 通道与透明像素分布；识别相同哈希及本机元数据/隐私风险。候选原图必须作为正常 Git 跟踪内容准备；不私自 push。仅对现有 29 张按 06D 的一次性目录归位执行路径迁移（不是删除素材），原名与字节保持不变；如执行现场已有规范化或新素材，核对后保留，不重复迁移。禁止覆盖、压缩、重编码、抠图或清理原图元数据。经维护者批准删除前必须核对引用并记录。不要额外跟踪原始 ZIP 或重复复制原图。
2. 路径归位为 `art_resources/glass/originals/<batch>/<filename>`，七批沿用用户现有目录名。`compound-optical-network.png.png` 原名是事实，不擅自改名；规范的 stable ID 和衍生文件名使用单扩展名。两张首页完整构图都保留，`environment-hero-composition-study_another-version.png` 是参考已生成大卫进行微调的版本，不自动替换/删除第一张。
3. 按 `art_resources/rupture/manifest.yml` 实际 schema 与 `verify.cjs` 兼容地建立 `glass/manifest.yml`（version 1, theme glass, originals）；每项 id、batch、path、sha256、bytes、width、height、format、alpha.channel/fullyTransparent/partiallyTransparent、prompt、adopted、derivatives，来源、权利、处理链、用途等参照 rupture 实际字段。采用判定只根据实际生产衍生件；参考图不因被阅读就标为采用。提供 stable ID 映射和原路径→新路径清单，补充报告中记录候选/参考/采用角色。已知来源为维护者使用 ChatGPT 生成并提供；具体生成模型、时间、独立许可/再授权未提供就写 unknown，不把代码 MIT 或文章 CC 授予素材。公开许可未确认的限制如实记录，任何拟从外部下载的模型或素材须另有可验证许可与明确授权。
4. 已取得且允许公开的提示词原文放 `glass/prompts/` 并由 manifest 引用；当前 ZIP 未包含对应提示词，不要根据文件名逆向编造原文；无原文设 null，若维护者另提供则原样保存。禁止将不确定的来源、作者、授权、模型或提示词编造为事实。检查敏感信息，不将个人路径写入公开报告。
5. 更新 `art_resources/glass/README.md` 与根候选库说明，实际运行仓库根 `node art_resources/verify.cjs`，明确输出 glass 29 与 rupture 27（执行现场如新增则按实际数）。完善 verifier 若必要：拒绝批次原图遗漏、跨目录、重复哈希/ID、未登记衍生件、路径越界或错误透明元数据，不能削弱原有规则；实测一次负例再恢复临时副本。记录迁移前后所有原图哈希、历史 rupture 清单及正式资源不变。

## 3. 29 张候选的选用计划与审阅要求

不强制全部上线；强制实现视觉目标。逐图记录用途、优劣、尺寸/Alpha、光源方向/烘焙程度、是否适于独立叠层、采用/未采用及原因。使用上传的实际图片进行高分辨率审阅，而非仅凭名称。建议角色如下（不是强制选择某张为正式主图）：

| 批次 | 选用与必须落实的视觉目标 |
| --- | --- |
| 01（4） | primary / smooth / faceted 是大卫候选，light-study 是复杂光学表现参考；对照 3 张脸部/发/肩、角度、强光谱、透明合成及 07A G14，选定统一主形象，不能把三张无连续造型的图当旋转序列。 |
| 02（4） | 凸透镜、棱镜、不规则平板、环为离屏巨构候选；保留有意裁切，明确适配各视口的锚点、遮挡与透视，不能按普通完整图标摆放。 |
| 03（6） | 球、凸/凹透镜、三棱镜、多面体、自由曲面，作为独立场景物体或几何库参考；正式可交互 UI 不以这些图代替几何与语义。 |
| 04（3） | 线性链、非线性网络场景作为关联光路参考；navigation-study 作为复合导航构造参考，真正导航为独立 DOM/器件。 |
| 05（4） | 材质/加工研究与 engraving-detail 为工艺对照，skill-matrix-base 为整块不规则板参考/可选无语义辅助；真实七个技能和刻痕必须按共享数据实现。 |
| 06（4） | 焦散/曲面聚焦/光谱/散射研究图，具有背景及烘焙光照；可衍生局部纹理或静态备用，不允许以独立随机光斑/白底矩形硬贴替代实时状态。 |
| 07（4） | infinite-world、surreal-dream、两张 hero-composition 均为整体构图和光学关系参考；对照原版及 another-version 的大卫一致性，最终主页不能使用单张全景充当所有艺术层。 |

实际审阅特别检查：玻璃透明边缘与内部真实 Alpha、刚性、厚度、是否过度像铬金属/宝石/液体、光谱是否有光学因果、是否有固定图像内焦散无法分离的问题。生成图只是视觉参考，不能证明物理精确。上传的 15 张有实际透明像素，但 Alpha 不代表可以物理正确折射网页背景；在浅暖/冷/白/局部彩谱/深色对比背景做全分辨率合成，记录边缘晕染、假透明格、过度白边/黑边及修正，不修改原图。不可直接将 RGB 场景假装透明资产。

## 4. 正式发布件及预算

将实际采用的图片/材质纹理/模型等优化衍生件放 `hexo-core/themes/nobody-lab/source/glass/assets/`，以 stable ID 与用途命名；桌面/移动/DPR 按实际展示尺寸制作，优先 WebP 等当前构建与浏览器支持格式（若新增格式，更新发布白名单与测试，不放宽至任意文件）。SVG/shader/模型/字体如必需，确定本地路径、许可、大小和懒加载，单独登记。裁切、转码、移除衍生元数据、预乘 Alpha 处理、光学贴图分离均有处理参数/输入输出哈希与质量对照。记录正式资源索引、manifest derivatives、`ASSET_CREDITS.md` 的真实采用路径/尺寸/字节/Alpha/许可/用途；无引用的生产衍生件不发布。非活动 glass 不加载，禁止全部原图预载或把候选库加入 Hexo source。遵守 07G 的冷缓存首页艺术实际传输 ≤1,000,000 B、LCP、CLS 和全局网络预算；大型模型、shader 及字体另记大小，不能将图像传输归入其他类别逃避。核心艺术首次可见且可交互，无加载遮罩等待高分辨率。

## 5. 真实无限光场及核心艺术装置（MUST）

- 将 07B 的共享光场/坐标/材质和 07C 几何系统应用到正式场景模块，按远/中/近场、上下高度、空间尺度、遮挡和接收面组织。远场慢演化与小器件，中场复合光学装置，近场离屏巨构与 UI；明亮空间无房间边界/常规地平线。环境面光、方向光、边缘反差、次级投影共同存在，能随视野外点/面光旋转和远近变化。保持有意负空间，光谱允许极强局部饱和与复杂焦散。至少一件非线性装置及一条传输光学链具备真实交互状态；改变一个上游器件后后续玻璃/接收面改变。
- 首页巨构尺寸远大于视口，保留明确的局部截断和跨层穿插；需有可观察的强光学投影/折射影响，不只是贴图遮挡。不同视口保持强视觉张力，物体可以位于屏幕之外，不造成文档横向溢出。
- 大卫为完整刚性玻璃雕塑，执行 07A G14 的面部、发、肩胸、颈、工艺和材质要求。与两张构图参考及 rupture 大卫艺术符号保持可辨一致；选择主形象后实际渲染角度和纹理不得破坏辨识度。极高质量、极弱指针吸引/挽留、缓慢悬浮及有限姿态变化；强光学响应。光源变化与鼠标局部透镜影响脸/发/肩反射/焦散，雕塑变化对接收面有因果。不能仅旋转或染色一张含固定高光的图；可以采用验证过的局部三维、多个几何状态、独立光学映射/预渲染与运行时耦合，给出真实受控对照。不允许把完整场景图伪装为动态场景。若原图无法满足该目标，须提出新的模型/分层资源需求（见第 6 节）并阻断，不静默退让。
- 建立可复用区域配置及光学接收面供 07E/F 使用；正式默认环境不是旧蓝紫旋涡/星粒，也不是固定渐变。允许预渲染背景作为远场或低能力备选的一部分，但正常模式须程序化或动态组合出可观察的光场关系。正常、art-off、静态、资源失败及低能力合成分别验收，不能靠大量图片掩盖 UI 几何。

## 6. 缺口、验收与交接

如需要更多美术或模型：给出缺口 ID、精确页面/层/器件、为什么 29 张与程序几何不足、所需形态/姿态/材质/光源/尺寸比例/真 Alpha/分层或法线/模型格式与授权、目标传输量、可复制生成提示词及负面要求；需要维护者生成或授权时明确列出。禁止擅自下载版权不清模型、虚构三维素材、或将缺失效果以占位符记 PASS。此卡交付真实场景代表页/夹具并说明尚待 07E 的正式布局、07F 的时序；核心场景光学必须实际可验。精选证据 `artifacts/07D/README.md` 链接 inventory、migration-map、asset-decisions、optimization、publication、light-chain、David 光源/指针前后帧、hero 两候选对照及性能。执行构建/测试、完整发布路径扫描、资源 verifier、rupture 不变检查；只增补资源治理，不提前部署。

## 附录 A：当前上传快照的实际原图基线

以下是此次编写任务时从 ZIP 实际读取的 29 张文件（60,425,644 B，15 张具有透明像素，14 张无透明像素）。Alpha 列依次为完全透明/部分透明像素数，不等于透射质量。执行时重新计算，对比差异并保留维护者新增工作；不以历史哈希覆盖当前原图。目标路径为每一行路径前加 `originals/`，原始文件名不变。

| 当前相对 `art_resources/glass/` 路径 | 尺寸 | 字节 | Alpha 0 / 1–254 | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `01_classical_sculptures/david-optical-faceted.png` | 1086×1448 | 2,296,199 | 563,325 / 1,009,075 | `337b5ddc52e89c9d685e6b498c2c1df3841d9122d8292c3b09c45e37cb6fe79f` |
| `01_classical_sculptures/david-optical-light-study.png` | 1672×941 | 2,571,001 | 0 / 0 | `4413ed79bd6aa6e5c56caeb19999f3ed64e5a6cf3f7ed5f6831f369ee234ff7b` |
| `01_classical_sculptures/david-optical-primary.png` | 1086×1448 | 2,342,690 | 568,380 / 1,004,031 | `35f0139e3ea53041adcd95ab65261f05672430cfb4210ea378d36f2c8b144fb6` |
| `01_classical_sculptures/david-optical-smooth.png` | 1086×1448 | 1,954,341 | 626,859 / 945,443 | `d57983eb6dedb928c00d0c44317a75da5b3d875849a180ef74d752d7954338a6` |
| `02_monumental_structures/monumental-convex-lens.png` | 1672×941 | 2,114,621 | 244,062 / 1,329,172 | `e2e52ed0be5eda1bcbb03615010456570a45e6405aada07cea8436adeb8e2d16` |
| `02_monumental_structures/monumental-irregular-slab.png` | 1672×941 | 2,066,684 | 378,247 / 1,194,858 | `56caacc92a8b2aa2ffcfbf5960f5ff8fd456b96c344f59294c8a7ce18b1cadfa` |
| `02_monumental_structures/monumental-optical-ring.png` | 1536×1024 | 2,538,741 | 382,676 / 1,190,188 | `95527d9751c9450acc11b43023ac4d6f7232f17ea99030a8019b824a7a20a3e5` |
| `02_monumental_structures/monumental-prism.png` | 1672×941 | 1,857,505 | 488,878 / 1,083,932 | `14b506aff5a1c0a5dd73cf40cc8869b347553df0f6259a2f5f2d7ef72f9a82a9` |
| `03_optical_elements/optical-concave-lens.png` | 1254×1254 | 1,244,419 | 895,031 / 677,243 | `04f2fb659ca3348e025b5b24e9d506122eaee46774195234692bbf84d6eb9d7f` |
| `03_optical_elements/optical-convex-lens.png` | 1254×1254 | 1,270,131 | 809,682 / 762,620 | `1bb85be3be2aa4d34554366a7ac22443523ac6550e346c675c525c8f56c14f4f` |
| `03_optical_elements/optical-freeform.png` | 1536×1024 | 2,285,055 | 714,657 / 858,207 | `86455a5f369d7cf1c479d782aa19a18be2500b2161f967f3e9f037ed7779d864` |
| `03_optical_elements/optical-polyhedron.png` | 1254×1254 | 1,728,599 | 683,487 / 888,844 | `4493ae2a40263f2b5c859a08afb34cff8ac1dbb910d59c2b1be933ce3ad44684` |
| `03_optical_elements/optical-sphere.png` | 1254×1254 | 1,799,394 | 488,278 / 1,084,089 | `338186601c5cf3263484ca432d6412b4b2455395e36fab23e0476969896f3ace` |
| `03_optical_elements/optical-triangular-prism.png` | 1254×1254 | 1,104,949 | 919,434 / 652,885 | `f57e84e3656e1f56512b891e37443f733b9ad5b2132eef5643e882b2ccbd0d88` |
| `04_compound_installations/compound-navigation-study.png` | 1536×1024 | 2,250,066 | 753,146 / 819,718 | `c2bf89d75896c9e60c362b4032cb2013211b82f1f0f77309e1b776fed10b45d3` |
| `04_compound_installations/compound-optical-chain.png` | 1672×941 | 2,106,937 | 0 / 0 | `37f15e9130d218ac71b910d62d5071d19807fa3fc8f903c480f5b941d74eb3c7` |
| `04_compound_installations/compound-optical-network.png.png` | 1672×941 | 2,282,202 | 0 / 0 | `dd6648d1e2588ea984d926b683534766f8951364079970b953ed7ae9ba8cc7bc` |
| `05_materials_and_fabrication/etched-skill-matrix-base.png` | 1536×1024 | 2,414,959 | 311,902 / 1,260,962 | `fdcf9b3c06c1cad25fa3eec660036ca66642d2e46606471e8c81c98fbb9c86ae` |
| `05_materials_and_fabrication/glass-engraving-detail.png` | 1536×1024 | 2,580,568 | 0 / 0 | `9938165303e7abb0ab3ba5049b75383a125a40aa307b620c0de42bea245c62da` |
| `05_materials_and_fabrication/glass-fabrication-library.png` | 1536×1024 | 2,101,025 | 0 / 0 | `99014b9249fc6a95fb1dca215bfebdc4e578c210192e0a26204fcfe6947f4d94` |
| `05_materials_and_fabrication/glass-material-library.png` | 1536×1024 | 1,854,411 | 0 / 0 | `879652e222ca4c8a7acbb56ae01905b64b97f9d0c70bebd04a31c7b7fefa17c8` |
| `06_optical_effects/caustics-complex-spectral.png` | 1536×1024 | 1,789,035 | 0 / 0 | `d38bba72e16567087657aaaca938bc943bdf34febd66ef32fd6f1756676070ba` |
| `06_optical_effects/caustics-curved-focus.png` | 1254×1254 | 1,674,036 | 0 / 0 | `70d4be7c7cdb5a0219e689301cfc39a635eefd7e5654ad2d83c2b425d37ebb6a` |
| `06_optical_effects/diffusion-frosted-optics.png` | 1536×1024 | 2,443,884 | 0 / 0 | `6ba9e0639adc47172cca9277c8d1257a8e975dbb1a77e1a8c1a63aa8b634c1b8` |
| `06_optical_effects/dispersion-spectral-projection.png` | 1536×1024 | 2,247,674 | 0 / 0 | `82b49b81c1239aef6a992d2e3107d054453c00bbebb6a19f4081f6472a5dc4cd` |
| `07_environments/environment-hero-composition-study.png` | 1672×941 | 2,434,135 | 0 / 0 | `d6e0c2dae1fc8bfa1060a1eb54b45d4f519125abe0701084885c87dfe4268a19` |
| `07_environments/environment-hero-composition-study_another-version.png` | 1672×941 | 2,345,783 | 0 / 0 | `d1bc0b836d6cd52afa3a7cec6a581510442483a815202946afa8ccc700a76e4a` |
| `07_environments/environment-infinite-optical-world.png` | 1672×941 | 2,323,280 | 0 / 0 | `e8e8c180285eaa22daf6da0b92c564676265478689ff958d70cdb313f792697f` |
| `07_environments/environment-surreal-optical-dream.png` | 1672×941 | 2,403,320 | 0 / 0 | `3babbf850a7f06a16b1c236ec897e3a30d34128253f354b269dfff4156b600aa` |


## 阻断验收表

| ID | 验收要求 | 状态 | 实际证据 |
| --- | --- | --- | --- |
| 07D-01 | 29 张原图实际迁移/归位、哈希与 Alpha 清单一致，两张首页参考保留 | PASS | `artifacts/07D/{inventory,migration-map}.json`，逐文件迁移后解码及哈希复对 |
| 07D-02 | manifest、README、来源/许可和提示词真实记录；glass 与 rupture verifier 通过 | PASS | `art_resources/glass/manifest.yml` 和资源索引，Glass 29/4、Rupture 27/8，隔离副本五个负例均被拒绝并复原通过 |
| 07D-03 | 全部候选逐图审阅，采用/参考/未采用与衍生资源索引闭环 | PASS | `artifacts/07D/asset-decisions.md`，七批的原始分辨率五背景合成与 1:1 局部样本 |
| 07D-04 | 实际发布衍生件质量、跨背景 Alpha、大小、授权和非活动隔离通过 | PASS | `artifacts/07D/optimization.json`，四个输出 Alpha 最大误差 0，普通首页实际请求两个档内资源，非活动主题无请求 |
| 07D-05 | 无限世界有远中近/上下/遮挡、离屏巨构与鲜艳光谱，动态光源真实联动 | PASS | `artifacts/07D/screenshots/` 桌面、手机和宽屏，未见横溢，受控光照前后真实像素比较 |
| 07D-06 | 多器件及非线性链受控干预有下游光学影响，不用静态全景伪装 | PASS | `artifacts/07D/screenshots/light-chain.png` 及场景记录，线性落点移动 53.84 CSS px，环位置和入射交点随输入移动 |
| 07D-07 | 大卫形象符合规范，局部光学与姿态、接收面联动实拍可验 | PASS | `artifacts/07D/screenshots/david-light-and-pointer.png`，方向、源关闭、脸/发/右肩焦点和独立刚体姿态测试 |
| 07D-08 | 场景正常/备用及资源失败、预算初测、原图/rupture/功能保护通过 | PASS | `artifacts/07D/verification.json`。正常、暂停、Art-off、降低动效、请求失败、无 Canvas/Worker 与恢复通过。移动 LCP 中位数 1,500 ms，CLS 最大 0.0095，艺术传输 272,570 B。Rupture 20 张画面和六篇正文与基线逐一相同 |

## 执行与回写记录（由 Codex 填写，不得预填为 PASS）

- 执行环境：2026-12-08，Australia/Brisbane（原始 run ID 用 UTC）。Windows 10.0.26300，Core Ultra 9 185H，22 逻辑线程，Node 26.13.1，npm 11.20.0，Hexo 8.1.2，Chrome 158.0.8127.108。移动节流为 4× CPU、下行 1.6 Mbps、150 ms RTT。HEAD 为 `2ffa89cdbd37ac2d38d65ccb41e62bfb184e1881`，`rupture-design-baseline` 解引用为 `dbc2fb326c1882fceb67f0d7b84590ca6ceadac2`。开工记录保留进入本卡时的已修改与未跟踪文件及锁文件 SHA-256。
- 前置与开工：07A–07C 归档、06D 资源政策和 06E 的 Rupture 验收作为依据。`artifacts/runs/07D/start-20261207T155009023Z/` 采集 272 个原路径哈希、迁移前 Git 跟踪/忽略清单和工作树。29 张 PNG 共 60,425,644 B，15 张有透明像素，无相同哈希。原校验器未登记 Glass；扩大覆盖后从原始 IDAT 解码验证透明像素。七个批次的 Git 路径归位后逐一复测，保留两张首页构图和 `compound-optical-network.png.png`。新路径不被忽略，可随工作树正常纳入 Git。
- 实施范围：候选库和清单、资源校验、四个响应式 WebP、Glass 正式首页替换旧漩涡、光场与两条传输链。只在选中 Glass 的首页预载一张匹配屏幕的雕塑衍生件。美术使用 smooth 大卫形体和巨型凸透镜局部，参考图保留在候选库。运行时使用 07B/07C 的时间、刚体、几何、色散和材料，雕塑以同一几何轮廓内的八个曲面/加工区域组合。远场、光路和雕塑按层绘制，有工作线程与原生 Canvas 回退，范围为首页代表场景。导航、正式各页排版和跨页光学事件继续按其后续卡实施。
- **执行命令和证据** `release-20261207T165711582Z` 的 `npm.cmd run clean`、`npm.cmd run build`、`npm.cmd test`、首页专项 `node tests/glass-environment.cjs`、`npm.cmd run test:acceptance`、`npm.cmd run test:rupture-visual`、独立目录检查、`node art_resources/verify.cjs` 和 `git diff --check` 退出码均为 0。同一发布构建的 Stage 1 浏览器复验和 `node tests/glass-components.cjs` 在 `input-regression-20261207T170219028Z` 退出码均为 0。发布扫描 49 件、15 路由、596 条引用。联合测试 130 组布局、2,499 条 HTTP 响应，Stage 1 实际浏览器 1,197 条响应，两套均无本地 404。证据详见 [07D 精选索引](../../artifacts/07D/README.md)。
- 失败及复验记录保留在各原始 run。早期版本曾出现透镜偏转被球体汇聚抵消、移动端边缘光路失去球面命中、性能观察器的调用错误、图片请求过晚、工作线程纹理缺失时漏传巨构宽度，以及巨构首次绘制时的 CLS。分别校准入射并保持两种视口的孔径命中，修复采样及图像回退，将艺术拆层并迁至工作线程，使静止与实时构图共用锚点。旧 Glass 的涡旋断言在首页由真实光场像素变化替换，在文章和其余旧视觉页面仍运行。技能板测试等待组件就绪和入场结束，坐标和间距阈值保持原值。移动节流中超门槛的数据及 Rupture 联合套件的性能/宽屏取样失败仍保留在 `delivery-20261207T163543694Z`、`inputs-20261207T164448213Z` 和 `isolated-20261207T164746551Z`。首页样式随后只随 Glass 首页加载，核心导航和真实内容先启用，光学组件及动效再异步挂载。
- **最终保护与已知事项** 272 条开工路径中 219 条原样保留。差异均属于已登记的候选路径迁移、Glass 文档或源码、首页主题引导及重新生成的页面和资源。Rupture 20 张对照截图的 SHA-256 全部匹配 07A，12 组启动通过。联合测量曾出现 Rupture 正文桌面 264 ms 一笔读数，五次独立目录复验全部命中，最高 32 ms。原始测量仍保留。完整站点的动态和现场性能留给 07G 终验。
- **未满足的 MUST 与维护者审阅** 07D 八项阻断验收均通过。07D 无单独维护者签字要求。维护者最终视觉确认仍由 07G 收集。
- **结论和交接** 07D 归档为 `tasks/completed_tasks/07D_GLASS_ART_RESOURCES_AND_SPATIAL_ENVIRONMENT.md`。交接包含 `homeRegion`、统一光场、局部光学材质、接收面、优化后的艺术资源及静态备用。07E 和 07F 的任务文档仍处于后续状态。
