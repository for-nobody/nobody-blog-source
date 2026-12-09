# nobody-lab

> 在确定性之外，寻找未被命名的可能。—— nobody，即无限。

nobody-lab 是个人博客与项目展示站，使用 Hexo、自定义 EJS 主题和原生 CSS、JavaScript。

## 本地开发

需要 Node.js 20.19 或更新版本及 npm。在仓库根目录运行以下命令。

```sh
cd hexo-core
npm ci
npm run server
```

在浏览器打开 `http://localhost:4000/`。用 `npm run clean` 清理生成结果，再用 `npm run build` 生成静态站点到 `hexo-core/public/`。依赖版本由 `hexo-core/package-lock.json` 锁定。Git 会忽略本地依赖、生成页面和 Hexo 数据库。

| 路由 | 内容 |
| --- | --- |
| `/` | 首页 |
| `/about/` | 关于及技能展示 |
| `/archives/` | 文章归档、树状分类、筛选和分页 |
| `/projects/` | 项目展示及分类 |
| `/年/月/日/文章路径/` | 文章详情，可进入分类与标签归档 |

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

在 [projects.yml](hexo-core/source/_data/projects.yml) 的列表中添加项目。填写唯一且稳定的小写 `id`、`name`、`category` 和 `description`，再按需添加 `platform`、`license`、`version`、`technologies`、`website` 和 `repository`。版本号可填写 `'1.0.0'`，卡片显示 `v1.0.0`。链接使用完整的 HTTP(S) 地址。详情页建设期间使用 `website_status: planned`，确认可用后改为 `live`。运行 `npm run build` 更新静态页面。

### 验证

在 `hexo-core/` 运行 `npm test`，检查干净生成结果、路由、链接及 0、1、13 篇文章的边界。用 `npm run test:browser` 在已安装的 Chrome 或 Edge 中运行浏览器用例。若浏览器安装在自定义路径，将 `CHROME_BIN` 设为可执行文件路径。两套测试均使用隔离的临时站点及锁文件中的依赖，浏览器用例通过回环地址访问测试站点。

需要复跑 Stage 2.5 联合验收时，先运行 `npm run clean` 和 `npm run build`，再运行 `npm run test:acceptance`。它使用真实构建，检查全部生成路由、双主题内容、首屏和移动节流性能。每次验收在 `artifacts/runs/06C/` 下创建独立目录，亦可通过 `THEME_EVIDENCE` 指定新的运行目录。

Glass 的 07G 审阅包保留实际页面、去图对照、光学事件、转场和性能证据。功能复核入口为 `npm run test:glass-visual`、`npm run test:glass-optics` 和 `npm run test:glass-continuity`，每次指定独立的验收目录。[历史审阅与复现](artifacts/07G/README.md)

精选报告与截图随源仓库维护。完整截图、录制帧和运行日志保存在本地运行目录。[证据索引](artifacts/README.md) · [06C 桌面预览](artifacts/06C/pages/rupture-home-1440.png) · [06C 手机预览](artifacts/06C/pages/rupture-home-390.png)

## 部署状态

`hexo-core/_config.yml` 的 `url` 目前为 `http://example.com`。正式计划地址为 `https://lab.for-nobody.com`，发布目标为 GitHub Pages 仓库 `for-nobody/for-nobody.github.io` 的 `main` 分支。Rupture 06E 设计已验收。Glass 实验已结束，原正式双主题切换计划随之取消。自定义 404、生产 URL、SEO、Sitemap、Robots、Pages 发布与公网验收仍待后续任务。[开发记录](tasks/README.md) · [06E 归档](tasks/archived_tasks/06E_RUPTURE_VISUAL_REINFORCEMENT.md) · [验收证据](artifacts/06E/README.md)

InputFlow 的独立详情页正在建设，正式目标为 `https://solutions.for-nobody.com/input-flow`。博客卡片提供 GitHub 仓库入口，首次正式发布前将核验详情页状态。

## 许可

网站源码依据 [MIT License](LICENSE) 授权。本站文章、博文、图片及文字内容按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh) 授权，转载与改作须署名、限非商业使用，并以相同协议共享衍生作品。
