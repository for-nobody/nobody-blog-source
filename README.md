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

页脚可在 glass 与 acid 间切换，首次访问默认使用 acid。浏览器在 `nobody-lab-version` 中保存界面偏好，既有值 `v2` 对应 glass，`v3` 对应 acid。主导航的主题按钮或 `T` 键可独立切换明暗模式，首次访问跟随系统，手动选择保存在 `nobody-lab-theme`。主题位于 `hexo-core/themes/nobody-lab/`，其中 `layout/` 存放模板，`source/` 存放前端资源。`_design_backup/` 保存迁移前的静态原型，供视觉与交互参考。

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

## 部署状态

`hexo-core/_config.yml` 的 `url` 目前为 `http://example.com`。正式计划地址为 `https://lab.for-nobody.com`，发布目标为 GitHub Pages 仓库 `for-nobody/for-nobody.github.io`，现有部署配置指向 `main`。Task 06 负责生产 URL、SEO、Sitemap、Robots 和自定义 404，Task 07 负责发布并验收域名、HTTPS 和 Pages 配置。开发记录见 [tasks/README.md](tasks/README.md)。

InputFlow 的独立详情页正在建设，正式目标为 `https://solutions.for-nobody.com/input-flow`。博客卡片提供 GitHub 仓库入口，首次正式发布前将核验详情页状态。

## 许可

网站源码依据 [MIT License](LICENSE) 授权。本站文章、博文、图片及文字内容按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh) 授权，转载与改作须署名、限非商业使用，并以相同协议共享衍生作品。
