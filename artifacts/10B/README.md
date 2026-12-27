# 10B 双语和本地记忆

2026-12-27 AEST，Windows、Node 26.13.1、Chrome 159.0.8154.113。所有数据均由临时配置生成。没有读取日常浏览器的资料。验收版本 SHA-256 见两个 JSON 的 hashes.candidate，后续三维改动会改变单页哈希。

从仓库根运行 `node ihateit/checks/verify.mjs`、`node ihateit/checks/check-locale.cjs ihateit/dist/ihateit/index.html`、`node ihateit/checks/reference.cjs`，再运行下表测试。旧 HTML 恢复见 [10A](../10A/README.md)。

| 离线测试 | 结果 |
|---|---|
| `node ihateit/checks/language.cjs --canvas` | [同路径升级与语言测试](language.json) · 旧版真实创建播放和收藏，再加 4 个合成样本，验证三种旧名、变奏、未知原题与整个存档字节。临时探针检查对象身份、时间、位置、语言写入和抽取规则，并在加速进入的留白核对 deadline。拒绝存储和锁定用注入模拟。错误提示走相同通知函数。 |
| `node ihateit/checks/offline.cjs --canvas 10B` | [原版与未插桩候选实测](offline.json) · Web Audio 时钟、非零输出、暂停、恢复、行走、收藏和刷新。真实留白 68.10–82.84 秒，期间往返切语言并正常续奏。 |

[英文街景](en-390.jpg) · [中文街景](zh-CN-390.jpg) · [Settings](en-390-settings.jpg) · [调音](zh-CN-390-settings.jpg)

本机完整证据在 `artifacts/runs/10B/language-20261226T234440629Z/` 与 `offline-20261226T234523891Z/`。含 1366×768、844×390、390×844、683×384 @2x（等效 200% 重排），键盘与 CDP 触屏、浏览器无障碍树。未用实体手机或真人读屏。file、本地预览、博客域和最终独立子域可能各自拥有不同的存储。

[合并版双语复测](merged-language.json) 对应 `artifacts/runs/10B/language-20261227T000632074Z/`。另注入图片解码失败和 Web Audio 不可用，实测两种语言的场景及音频错误提示。仅捕获两项预期错误，未发现额外异常。

[合并版自然播放](merged-offline.json) 见 `artifacts/runs/10B/offline-20261227T000749996Z/`。Web Audio 时钟从 90.48 秒的间奏进入到 124.98 秒的自动续奏，期间中英往返，偏好和旋律存储不变。
