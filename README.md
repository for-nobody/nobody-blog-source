# nobody-lab

> 在确定性之外，寻找未被命名的可能。—— nobody，即无限。

nobody-lab 是个人博客与项目展示站，使用 Hexo、自定义 EJS 主题和原生 CSS、JavaScript。

[博客首页](https://lab.for-nobody.com/) · [IHATEIT 三维漫游](https://ihateit.for-nobody.com/) · [任务归档](tasks/README.md) · [验收证据](artifacts/README.md) · [部署与回滚](#部署状态)

## 本地开发

Hexo 需要 Node.js 20.19 或更新版本及 npm。独立 Worker 使用 Wrangler 4.177.0，要求 Node.js 22.19.0 或更新版本。在仓库根目录运行以下命令。

```sh
cd hexo-core
npm ci
npm run server
```

在浏览器打开 `http://localhost:4000/`。`npm run server` 通过 `_config.local.yml` 在本机生成预览，使用 localhost 元数据、禁止爬取，并从独立的 `public-local/` 提供本地静态文件。`npm run clean` 后执行 `npm run build` 会使用 `_config.yml` 生成生产静态站点到 `hexo-core/public/`。依赖版本由 `hexo-core/package-lock.json` 锁定。Git 会忽略本地依赖、生成页面和 Hexo 数据库。

| 路由 | 内容 |
| --- | --- |
| `/` | 首页 |
| `/about/` | 关于及技能展示 |
| `/archives/` | 文章归档、树状分类、筛选和分页 |
| `/projects/` | 项目展示及分类 |
| `/年/月/日/文章路径/` | 文章详情，可进入分类与标签归档 |
| `/404.html` | 自定义错误页，托管服务在未知路径返回此页及 HTTP 404 |
| `/ihateit/` | 独立单页的 Pages 源路径，访客可直接使用 [IHATEIT 独立域](https://ihateit.for-nobody.com/) |

### 界面

Rupture 是唯一正式生产界面。Hexo 直接输出可读的 Rupture 页面，首次访问和关闭 JavaScript 时均显示 Rupture。Glass 光学实验以 `CLOSED — EXPERIMENT FAILED - ARCHIVED` 结项。实验模板、代码和衍生资源保留，继续共享文章、导航、项目与技能数据。[Glass 结项记录](artifacts/07G/experiment-closeout.md)

Rupture 使用断裂小写 n 图标，SVG 为主版本，PNG 和 ICO 提供兼容尺寸。运行中的 Rupture 标签页在可见时显示 `nobody-lab`，进入后台后显示 `ERR_000 // NO OBSERVER`，切回时显示 `OBSERVER DETECTED`，三秒后恢复。图标在三个状态中保持相同。静态标题、分享标题和隐藏 Glass 继续使用原页面标题。执行 JavaScript 的历史记录、书签或搜索引擎可能读到运行态标题。[Task 08 归档](tasks/archived_tasks/08_RUPTURE_FAVICON_AND_TAB_VISIBILITY.md)

开发者可从浏览器控制台执行 `nobodyLabTheme.set('glass')` 查看实验，执行 `nobodyLabTheme.set('rupture')` 恢复正式界面。切换在同一 URL 重载，`nobodyLabTheme.get()` 返回当前界面。现有 `nobody-lab-ui` 有效偏好跨页和刷新保留。仅存在旧 `v2`、`v3` 或 `acid` 偏好时迁移到 Rupture。

两套模板与资源分别位于 `hexo-core/themes/nobody-lab/layout/{glass,rupture}/` 和 `source/{glass,rupture}/`。共用启动模板在 `layout/shared/`，归档和项目交互在 `source/core/site.js`，构建时数据适配在 `scripts/`。运行所需的 WebP 随主题维护。`_design_backup/` 保存早期静态原型。候选原图按主题和批次保存在 `art_resources/`，通过独立的衍生文件接入主题。[候选资源管理](art_resources/README.md)

### 写文章

从 `hexo-core/` 执行 `npx hexo new post "文章标题"`，然后编辑 `source/_posts/` 中生成的 Markdown。以下 front matter 示例为同一篇文章设置两个并列分类。

```yaml
---
title: 文章标题
date: 2026-01-10 12:00:00
categories:
  - [技术]
  - [教程]
tags: [Hexo]
---
```

文章归档、分类页和标签页按站点日历日期降序排列，同一天按源文件名升序排列，再按所属路由分页。树状面板和筛选均作用于当前页。分类名称或 slug 匹配 `技术 / tech`、`生活 / life`、`思考 / thought` 或 `教程 / tutorial` 时归入对应组，英文大小写不敏感。一篇文章可同时进入多组。其余分类与未分类文章可通过「其他 / 未分类」及「全部」找到。标签仍可从文章详情进入独立归档。

### 展示项目

项目页包含 C++（`cpp`）、算法（`algorithm`）和解决方案（`solution`）。InputFlow 展示在解决方案下，C++ 和算法暂时为空。

在 [projects.yml](hexo-core/source/_data/projects.yml) 的列表中添加项目。填写唯一且稳定的小写 `id`、`name`、`category` 和 `description`，再按需添加 `platform`、`license`、`version`、`technologies`、`website` 和 `repository`。版本号可填写 `'1.0.0'`，卡片显示 `v1.0.0`。外链填写完整的 HTTPS 地址。详情页建设期间使用 `website_status: planned`，卡片显示「详情页建设中」及可用的 GitHub 入口。确认正式详情页后将状态改为 `live`。运行 `npm run build` 更新静态页面。

### 验证

在 `hexo-core/` 运行 `npm test`，检查干净生成结果、路由、链接及 0、1、13 篇文章的边界。用 `npm run test:browser` 在已安装的 Chrome 或 Edge 中运行浏览器用例。若浏览器安装在自定义路径，将 `CHROME_BIN` 设为可执行文件路径。两套测试均使用隔离的临时站点及锁文件中的依赖，浏览器用例通过回环地址访问测试站点。

需要复跑 Stage 2.5 联合验收时，先运行 `npm run clean` 和 `npm run build`，再运行 `npm run test:acceptance`。它使用真实构建，检查全部生成路由、双主题内容、首屏和移动节流性能。每次验收在 `artifacts/runs/06C/` 下创建独立目录，亦可通过 `THEME_EVIDENCE` 指定新的运行目录。运行 `npm run test:release` 校验生产域名、元数据、爬取文件、产物白名单以及独立本地 HTTP 服务的 404，证据写入 `artifacts/runs/09A/`。

Glass 的 07G 审阅包保留实际页面、去图对照、光学事件、转场和性能证据。功能复核入口为 `npm run test:glass-visual`、`npm run test:glass-optics` 和 `npm run test:glass-continuity`，每次指定独立的验收目录。[历史审阅与复现](artifacts/07G/README.md)

精选报告与截图随源仓库维护。完整截图、录制帧和运行日志保存在本地运行目录。[证据索引](artifacts/README.md) · [06C 桌面预览](artifacts/06C/pages/rupture-home-1440.png) · [06C 手机预览](artifacts/06C/pages/rupture-home-390.png)

## 源码提交前检查

[源码仓库](https://github.com/for-nobody/nobody-blog-source)与 [Pages 发布仓库](https://github.com/for-nobody/for-nobody.github.io)独立维护。提交源码不会更新已发布的博客或 Worker。

1. 查看 `git status --short`，按文件暂存源码、锁文件、归档任务及精选证据。机器路径用相对路径表示。凭据、本地 Wrangler 配置、运行日志、浏览器数据与备份包留在本机。
2. 在已安装博客依赖的仓库根目录执行 `node scripts/check-doc-links.cjs` 和 `git diff --cached --check`。链接检查只读取 Git 索引内的 Markdown 与路径，可发现仅在本机存在的链接目标。
3. 用 `git diff --cached --stat` 和 `git diff --cached` 复核提交范围与敏感信息。截图另行检查。历史运行路径见[本机原始证据索引](artifacts/local-runs.md)。

## IHATEIT

[IHATEIT](ihateit/README.md) 是独立的三维漫游与音乐单页。已在本机接管原型，并完成[双语与本地记忆](artifacts/10B/README.md)、[北境积雪](artifacts/10C/README.md)和[楼间污巷](artifacts/10D/README.md)的开发。源码与 `hexo-core/` 平级。Hexo 只生成一份独立的 `ihateit/index.html`，不在博客页面加载音乐或 Worker，也不将单页列入博客归档或 sitemap。

[正式漫游](https://ihateit.for-nobody.com/) 于 2026-12-27 通过 Cloudflare Worker `ihateit-city` 正式上线。只绑定 `ihateit.for-nobody.com`，从 [GitHub Pages 源页](https://lab.for-nobody.com/ihateit/) 读取单页。原博客保留 `lab.for-nobody.com`。语言、旋律和点赞按浏览器来源分开保存，首次进入独立域时旋律簿可能为空。

[10A–10G 任务索引](tasks/README.md#stage-10--ihateit) · [10E 整站清单](artifacts/10E/publication.json) · [10F 源页发布](artifacts/10F/README.md) · [10G 部署与验收](artifacts/10G/README.md)

在仓库根目录运行 `node ihateit/checks/verify.mjs`，然后用浏览器直接打开 `ihateit/dist/ihateit/index.html`。构建无需额外安装依赖。原型与新旧对照页只在本机保留，恢复步骤和复测方法见 [10A 基线](artifacts/10A/README.md)。[阶段任务与依赖](tasks/README.md)

### IHATEIT 更新与复测

- **更新网页**　从 `ihateit/src/` 构建，按 [10E](artifacts/10E/README.md) 核对候选和博客差异，再按 10F 更新 Pages。当前源页版本为 `6977b9c`，正式入口会读取该固定路径。保持应用标记与单文件约定。网页内容更新无需重新发布 Worker。
- **更新路由**　首版 Worker 为 `880a4fa0-2b7f-41fb-85d6-f5cb93b6858b`。仅改路由或响应行为时，复核服务、域名和账户归属，使用 `ihateit/edge/` 锁定的 Wrangler 预演，获准后在交互终端更新。保持专属域单一绑定及关闭预览。详见 [10G 操作记录](artifacts/10G/README.md)。
- **复测**　在仓库根执行下列命令。网页更新时将两处清单路径换成已经验收的新清单。浏览器检查使用本机 Chrome 与 `hexo-core` 测试依赖，临时配置隔离本人的数据。

```powershell
node ihateit/checks/verify.mjs
node ihateit/checks/origin.cjs artifacts/10E/publication.json 10G
node ihateit/checks/live-dns.cjs
node ihateit/checks/live-http.cjs artifacts/10E/publication.json
node ihateit/checks/live-browser.cjs
```

- **排查差异**　先比较权威与递归 DNS、证书、同主机跳转和 Pages 工作流，再对比两端解压后 SHA、应用标记与 canonical。排查 `Age`、`CF-Cache-Status`、`Cache-Control` 和匹配该主机的规则。502 时检查源页状态、类型、前 2 KiB 标记与异常跳转。仅在授权范围内处理受影响的地址，保留原站缓存与全局设置。
- **反向回滚**　先确认故障在 Worker 还是网页。路由更新可恢复匹配的稳定 Worker 版本并单独核对域名。首次接入前没有旧版本，撤回时只解除本次专属绑定并核对自动 DNS，保留 lab 和验证 TXT。网页需要回退时按 [10F](artifacts/10F/README.md) 单路径恢复。退至 09B 会移除该页，应先撤回独立入口。恢复后复测双站。

## 部署状态

正式站点于 2026-12-09 完成公网验收并上线。GitHub Pages 从 `for-nobody/for-nobody.github.io` 的 `main` 根目录发布，Cloudflare 提供 DNS 解析，HTTP 自动跳转 HTTPS。 [正式站点](https://lab.for-nobody.com/) · [09B 归档](tasks/archived_tasks/09B_GITHUB_PAGES_CLOUDFLARE_DEPLOYMENT_AND_PUBLIC_ACCEPTANCE.md) · [发布与公网验收证据](artifacts/09B/README.md)

从 `hexo-core/` 运行 `npm run test:release -- --preview` 可在 `http://127.0.0.1:4090/` 审阅当前生产构建。访问 `/missing/deep/path/` 可检查 404；也可以在 `--preview` 后传入已验收的产物目录。该服务通过本地 HTTP 模拟 Pages 的 404 行为。

历史 `npm run deploy` 使用 Hexo 的 Git deployer，该入口会强制推送。生产更新使用独立发布检出、清单校验、推送预演和普通 Git 推送。 [发布与回滚手册](artifacts/09B/README.md#后续发布)

InputFlow 的独立详情页目标为 `https://solutions.for-nobody.com/input-flow`，卡片保留「详情页建设中」及 GitHub 仓库入口。

## 许可

网站源码依据 [MIT License](LICENSE) 授权。本站文章、博文、图片及文字内容按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 授权，转载与改作须署名、限非商业使用，并以相同协议共享衍生作品。
