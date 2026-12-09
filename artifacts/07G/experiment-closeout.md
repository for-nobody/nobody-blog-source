# Task 07 · Glass 实验失败结项

维护者于 2026-12-09（Australia/Brisbane）拒绝 Glass 的最终视觉验收。Task 07 和 07G 母卡结项状态为 **`CLOSED — EXPERIMENT FAILED - ARCHIVED`**，最终视觉项 **07G-12 为 FAIL**。07A–07F 保留原技术阶段的 `COMPLETED`。逐项观察、原 G01–G20 对照、已确认的实现及未证实解释均记在母卡。[F01–F10 失败复盘](../../tasks/archived_tasks/07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md#2026-12-09-维护者验收及失败复盘)

## 原证据

2026-12-08 的主运行 `final-20261208T093012166Z` 记录了 19 条退出码为 0 的技术检查，07G-01 至 07G-11 记录为 PASS，当日 07G-12 仍为 NOT RUN。历史机器报告和运行文件的原状态、字节和哈希保留。原实践基于源码父版本 `2ffa89cdbd37ac2d38d65ccb41e62bfb184e1881` 及当时工作树。[历史验收](acceptance.json) · [性能](performance-summary.json) · [发布保护](publication-and-protection.json) · [原运行](../runs/07G/final-20261208T093012166Z/)

最终审阅证据包括五区正常画面、Art-off、强化前后与光学细节。[桌面](screenshots/desktop.png) · [桌面去图](screenshots/art-off-desktop.png) · [手机去图](screenshots/art-off-mobile.png) · [前后对照](screenshots/before-after.png) · [视觉基线](screenshots/baselines.png) · [光学细节](screenshots/optical-details.png) · [完整审阅索引](README.md)

## 保留内容与归档路径

Glass 现有模板、Canvas/光学代码、设计基线、29 张候选原图、四个 WebP 衍生件和原验收证据保留。Rupture 为唯一正式生产 UI。控制台继续通过 `nobodyLabTheme.set('glass')` 查看实验，通过 `nobodyLabTheme.set('rupture')` 恢复正式界面。仅存在旧主题偏好时迁入 Rupture，当前键中的有效偏好继续保留。[原图清单](../../art_resources/glass/manifest.yml) · [设计基线](../../tasks/archived_tasks/07A_GLASS_DESIGN_BASELINE.md)

原 `tasks/completed_tasks/<文件>` 的现行路径为 `tasks/archived_tasks/<同名文件>`。原 `tasks/07G_GLASS_INTEGRATED_ACCEPTANCE_AND_VISUAL_REINFORCEMENT.md` 同样移至新归档目录。06A/06B、07A–07F 的原归档执行记录，06D 的两个原路径快照、06E 的原结项 JSON、07A 的保护清单及 07G 的原验收 JSON 保留当时路径。仓外或 Git 忽略的原始运行文件也保留原路径语义。使用任务索引查找现行归档位置。[任务索引](../../tasks/README.md) · [07G-A 归档](../../tasks/archived_tasks/07G-A_GLASS_EXPERIMENT_FAILED_CLOSEOUT_AND_ARCHIVE_MIGRATION.md) · [07G-A 复验和迁移记录](../07G-A/verification.json)
