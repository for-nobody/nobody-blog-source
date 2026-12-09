# 07D · 原图治理及首页无限光场

Glass 首页采用独立的光场、近场巨构、复合台架和可辨认的刚性大卫。这里保存候选迁移、编码、正式页面截图和浏览器验收的精选记录。完整运行目录位于 `artifacts/runs/07D/`，其中的图片、测试服务器文件及原图合成不参与发布。

| 证据 | 内容 |
| --- | --- |
| [原图清单](inventory.json) · [迁移表](migration-map.json) · [校验负例](verifier-negative.json) | 七批 29 张 PNG 的字节、SHA-256、尺寸、解码 Alpha 和 Git 状态。两张构图参考与双扩展名保留。 |
| [逐图审阅](asset-decisions.md) · [大卫原像 1:1 局部](screenshots/portrait-source-details.png) · [两张首页参考](screenshots/hero-references.png) | 29 张均做原始分辨率的五背景合成和局部原像素检查。 |
| [优化](optimization.json) · [发布索引](../../hexo-core/themes/nobody-lab/ASSET_CREDITS.md) | 两张原图的四个正式 WebP 文件、尺寸、质量、Alpha 和哈希。Chrome 保留编码用 ICC 色彩配置，未复制原图 `caBX`。 |
| [环境与光路](environment.md) | 观察窗、远中近场、两条因果链、材质近似、工作线程和故障回退。 |
| [光路读数](light-chain.json) · [实测与基线校验](verification.json) · [全量发布扫描](publication.json) | 受控干预、原图/正文/Rupture 保护、每次冷缓存传输与启动布局。 |

原图中的 `caBX` 和 C2PA 标记完整保留，本轮没有验证签名。29 个原始容器均未发现 EXIF、PNG 文本块或检查范围内的可识别本机路径。提供者未给出提示词原文、具体模型、生成时间或独立许可条款，参见候选清单。

## 正式首页实拍

[1440×900 桌面](screenshots/desktop.png) · [390×844 移动，DPR 2](screenshots/mobile.png) · [2560×1440 宽屏](screenshots/wide.png) · [Art-off](screenshots/art-off.png) · [无 Canvas](screenshots/no-canvas.png)

- 固定光场时钟并用键盘调节透镜，磨砂接收面的线性光束平均落点移动 53.84 CSS px。指针移动耦合环 8.24 CSS px，第二条光路在环上的接收位置随之移动 8.23 CSS px。[线性光路前后帧](screenshots/light-chain.png)
- 固定大卫姿态、改变光源方向，雕塑采样框 196,000 像素中有 83,753 像素的最大通道变化至少 9，右下接收区域 77,040 像素中有 56,579 像素达到同一门限。关闭入射源后，八处局部表面的新增反射能量均归零，原始轮廓仍可见。按相同光源单独改变姿态，八处 535 nm 落点移动 7.06–12.05 CSS px。脸、发和右肩分别响应局部指针焦点。指针离开前后的 x 偏移由 1.00 增至 1.24 CSS px，实测经过挽留状态。[大卫的光源与指针对照](screenshots/david-light-and-pointer.png)

## 冷缓存

Chrome 158 本机真实截图和网络测量，移动 4× CPU、1.6 Mbps 下行、150 ms RTT。艺术传输将实际 WebP、场景模块、组件和光学模块一并计入，包含浏览器报告的工作线程重复传输。实验室数据用于 07D 的初测。

| 视口 | 三次 LCP | CLS 最大值 | 艺术实际传输 |
| --- | --- | ---: | ---: |
| 1440×900 | 84 / 60 / 60 ms | 0.0056 | 570,866 B |
| 390×844 DPR 2 | 1,604 / 1,484 / 1,500 ms | 0.0095 | 272,570 B |

`release-20261207T165711582Z` 的桌面各次浏览器帧间隔 p95 为 16.7–16.8 ms，移动为 33.4–50.0 ms。六次均无主线程长任务。此前 `delivery-20261207T163543694Z` 的移动样本曾出现最长 425 ms 的主线程任务，`isolated-20261207T164746551Z` 的 LCP 中位数为 2.908 s，原始数据保留。完整页面和跨页交互仍由 07G 终验。

## 双主题回归

49 个发布文件、15 条路由、596 条静态引用及 130 个布局样本通过。联合浏览器验收记录 2,499 条 HTTP 响应，意外站内 404 和请求错误为零。Rupture 的 20 张截图逐张与 07A 的冻结样本 SHA-256 相同，12 组启动通过，六篇 Qt 正文及锚点与基线一致。联合测试出现一笔 264 ms 的 Rupture 桌面文章交互计时，五次独立目录复验均命中，最高 32 ms。Glass 移动项目页最终冷缓存 LCP 中位数为 1.692 s。[发布清单及哈希](publication.json) · [保护清单对照](verification.json)

- `start-20261207T155009023Z/` 保存迁移之前的工作树、锁文件及 272 个路径的哈希。`governance-20261207T161302274Z/` 保存迁移对照和隔离副本负例。
- `review-20261207T155249531Z/` 保存七批合成、冷底全尺寸及编码结果。`zoom-20261207T162720049Z/` 保存逐图 1:1 局部图。
- `release-20261207T165711582Z/` 保存最终构建、首页专项、冷缓存、联合回归、视觉及独立目录复验。初次的触屏取样命中发生在面板可见前，`input-regression-20261207T170219028Z/` 等待实际可见及过渡结束后复测。各中间失败均保留在其原有 run。

## 复现

在仓库根目录运行下列命令，为浏览器和资产审阅分配不同的新目录。`review.cjs` 默认仅写入报告目录，明确传入 `--publish` 时更新四张生产衍生件。

```powershell
$id = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
npm.cmd --prefix hexo-core run clean
npm.cmd --prefix hexo-core run build
node art_resources/verify.cjs
node art_resources/glass/review.cjs "artifacts/runs/07D/review-$id"
node hexo-core/tests/glass-environment.cjs "artifacts/runs/07D/scene-$id"
```
