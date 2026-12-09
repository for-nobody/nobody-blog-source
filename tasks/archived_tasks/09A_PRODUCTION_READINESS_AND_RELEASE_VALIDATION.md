# Task 09A — Production readiness and release validation

- 阶段：Stage 3 / 正式上线准备
- 状态：`COMPLETED`
- 结项日期：2026-12-09（Australia/Brisbane）
- 依赖：Task 08 已结项；Task 07 Glass 实验失败归档
- 后继：[Task 09B](09B_GITHUB_PAGES_CLOUDFLARE_DEPLOYMENT_AND_PUBLIC_ACCEPTANCE.md)
- 生产站点：`https://lab.for-nobody.com/`
- 源码仓库：`for-nobody/nobody-blog-source`
- 发布仓库：`for-nobody/for-nobody.github.io` / `main` / `/ (root)`

## 1. 目标与执行边界

将当前 Hexo 网站整理为可真实部署、可索引、可维护、可重复构建的生产版本。在本卡中完成代码、配置、测试、发布清单和本地验收；**不执行公网部署、不修改外部账户、不自动 push**。后继 09B 才执行已审阅的发布。先读取 `tasks/README.md`、根 README、08 归档、07G-A 结项、05 发布交接与当前源码，核对 `git status`，保留已有改动。最新交接快照为 `bf8cdc3792abf28fbd43cc9ebce14c096c57eed6`；实际 HEAD 优先，不强制回退。

保护 Rupture 已确认设计、入场动画、首页构图及字距、技能星图、项目和文章内容、favicon 四种发布格式及标签标题 `nobody-lab` / `ERR_000 // NO OBSERVER` / `OBSERVER DETECTED`（返回三秒后恢复）。Glass 保持失败归档，不重启实验、不新增用户可见切换入口；开发者控制台及既有存储偏好兼容按当前实现回归。不得删除历史资产、改写历史验收结论或以部署为由降低视觉标准。

## 2. 开工事实及基线

交接快照中：

- `hexo-core/_config.yml` 的 `url: http://example.com`，deploy 已指向 `https://github.com/for-nobody/for-nobody.github.io.git` 的 `main`；站点时区为 `Asia/Shanghai`，不擅改文章日期与永久链接。
- `hexo-core/themes/nobody-lab/layout/layout.ejs` 有静态 `<title>`、通用 description、OG/Twitter 标题与描述及 favicon，但未见逐页 canonical、og:url、文章专用类型等。`summary_large_image` 未配对应图片。
- `hexo-core/source/` 未见 CNAME、.nojekyll、robots.txt、sitemap.xml、404 页面；以实际构建再次核实。
- `hexo-core/source/_data/projects.yml` 的 InputFlow `website_status: planned`，Rupture 项目模板仍将计划中的地址输出为可点击“了解更多”。已有测试要求两条链接，需按生产链接策略精确更新。
- 现有 `theme-acceptance.cjs` 发布白名单只准 HTML、已登记 favicon 与主题 CSS/JS/WebP；新增四个控制文件需精确放行；现有浏览器及静态链接检查需正确区分本地、生产绝对链接和预期 404。
- 08 历史验收报告记录 57 个生成文件、36 项 Node 测试、130 个布局检查与 725 个链接；这些是历史结果，不是本卡测试结果。

在独立 `artifacts/runs/09A/<run-id>/` 中建立开工环境、构建产物清单、文件哈希、路由清单、核心页面截图和测试日志。Node/npm 使用锁文件兼容且受支持的版本，记录实际版本。`npm ci` 不得随意重写锁文件。

## 3. 生产配置与 SEO

1. 将生产 URL 设为 `https://lab.for-nobody.com`，站点 root 为 `/`（可以使用 Hexo 自动推导并测试）；保留现有日期路由和六篇文章的 permalink。开发服务器及 fixture 继续可在 localhost / 子路径正常运行。明确本地和生产构建方式，避免将 localhost 构建误部署。
2. 实现共享 head 元数据：每个可索引页面有准确静态标题、描述、唯一 canonical 和 `og:url`；首页、关于、项目、归档、分类、标签、分页和文章分别产生合适信息。文章描述优先 front matter 或安全清洗后的摘要，缺失使用站点描述；避免 HTML 注入、重复 meta、空值、`undefined`、占位域名；OG type 文章为 article，其他为 website；必要时提供真实发布时间和修改时间（不把每次构建时间假装成更新）。分页指向自身 canonical，不一律指向第一页。保留原语义标题与运行态观察者交互，不承诺爬虫一定忽略 JS 标题。
3. 如存在适合社交分享的真实、授权、已发布图片，提供绝对 HTTPS 的 `og:image`、`twitter:image` 与正确卡片类型；没有则使用普通 summary，不伪造分享图或将原始素材目录直接发布。不得擅自新增第三方追踪、分析脚本、验证代码或个人信息。搜索引擎验证 token 由维护者提供。
4. 生成 sitemap.xml：从真实可索引路由生成，完整绝对 HTTPS、URL 正确转义、去重；排除 404、非 HTML 文件、实验/测试页面和 noindex 页面。若引入生成器，说明原因、固定依赖并更新锁文件；亦可使用轻量本地生成逻辑。无可靠 lastmod 时省略。新增根 `robots.txt`，允许正式内容爬取并包含 `Sitemap: https://lab.for-nobody.com/sitemap.xml`。robots 不是隐私保护，不用它代替发布隔离。
5. 发布根目录须精确生成 `CNAME`（仅一行 `lab.for-nobody.com`，无协议和路径）及 `.nojekyll`（空文件即可）；使用 `source/` 或明确的 Hexo 生成方式，实测隐藏文件被复制。`public/` 清理重建后仍存在，不通过手工往 public 临时放文件来掩盖配置缺失。

## 4. 自定义 404

根产物必须为 `public/404.html`，不是只有 `404/index.html`。使用 Rupture 正式视觉语言，保持当前字体、色彩、favicon、导航与可读性；文案保持以下原样：

- `这里什么都没有喵。`
- `The page you are looking for has been eaten by meow.`

提供清晰的返回首页入口；未知深层路径下 CSS、脚本、字体、图片、favicon、首页链接均能正确解析。静态文档标题区分 404，设置 `noindex`，不加入 sitemap，不重定向未知 URL 至首页，不使用软 404。默认 Rupture，无 JS 仍可读、可返回；保留既有实验架构，不因此重新推进 Glass 设计，可使用简洁的实验兼容视图。桌面、移动、键盘操作均测试。使用可模拟 404 fallback 的本地 HTTP 服务验证状态码，最终 GitHub Pages 真实 404 由 09B 验证；不能拿 Hexo 本地 server 的行为冒充公网结果。

## 5. 内容、外链及发布安全

- 对六篇 Qt 文章和首页、关于、归档、项目执行内容完整性、标题、编码、时间、分类、代码块、锚点、移动布局与链接检查。扫描硬编码 `example.com`、错误生产 localhost、file://、本机绝对路径、私人身份数据、邮箱、凭证和密钥、调试日志、测试占位数据；同时检查正文、HTML、CSS、JS、XML、JSON 等实际发布内容及可能的源码映射，报告路径及类型不回显秘密。示例代码/合法 localhost 教程需人工分类，不误删原文。
- 核验 InputFlow GitHub 和 `https://solutions.for-nobody.com/input-flow`。后者若不可验证或仍未上线，保留 YAML 计划地址与 `planned` 状态，生产界面不输出指向未上线地址的可点击链接；显示“详情页建设中”，可由 GitHub 仓库链接替代；仅经真实 HTTPS、预期页面内容验证且维护者认可才标为 `live`。两套模板及测试的数据语义保持一致。这是本阶段提出的生产链接策略，若维护者明确要求保留计划链接，记入例外，不能假称目标可用。
- 校验外链安全属性、无混合内容、无意外第三方请求；依赖执行 `npm audit` 等可用检查，记录漏洞级别、实际生产影响、修复或例外，不盲目 `npm audit fix --force`，网络不可用须记录。
- 网站源码 MIT、文章及艺术内容 CC BY-NC-SA 4.0 维持当前许可政策；核对站点可发现的许可/归属说明，检查素材和文章授权，不擅改许可。注意源码仓库若本身公开，其历史文件不因部署隔离而变私密；可疑泄露单列报告，绝不擅自重写 Git 历史。
- 只允许当前主题生成文件、文章页面及明确批准的生产控制文件进入 `public/`；严格白名单新增 `404.html`、`CNAME`、`.nojekyll`、`robots.txt`、`sitemap.xml` 及经核验的必要新资源。保留已登记 Glass 发布衍生件和隐藏模板（并非私密资产），普通 Rupture 访问不得加载 Glass 专属脚本/样式/场景。禁止发布源稿、原图、任务、测试、证据、依赖目录、Git 元数据、环境变量、源 ZIP 等。生成文件清单、总大小和 SHA-256；无 symlink、路径穿越或未登记文件。

## 6. 构建、回归及发布契约

从仓库根目录按实际环境执行并记录真实退出码（PowerShell 可用 npm.cmd）：

```sh
npm --prefix hexo-core ci
npm --prefix hexo-core run clean
npm --prefix hexo-core run build
npm --prefix hexo-core test
node art_resources/verify.cjs
npm --prefix hexo-core run test:browser
npm --prefix hexo-core run test:rupture-visual
npm --prefix hexo-core run test:acceptance
```

另执行 08 标签页专项（按现有脚本参数传独立 evidence 及开工 public 基线）、隐藏 Glass continuity 回归与新增生产契约测试。必要时更新 `tests/site-fixture.cjs`、`theme-acceptance.cjs` 等既有断言，使它们识别新增合法路由和文件、canonical/sitemap 生产 origin、计划外链与有意的 404；严禁放宽成任意文件、任意外链、跳过所有错误或覆盖历史证据。旧视觉基线截图可比较非预期变化；新增 404 和必要项目链接状态是预期差异，记录对照。

新增 `npm run test:release` 或同等明确入口，至少覆盖：生产 URL、根及子路径测试、canonical/meta 唯一性、sitemap XML/真实路由集合、robots、CNAME/.nojekyll、404、相对资源、发布隔离、URL 及密钥扫描，含故意注入坏配置/缺文件/泄漏的反例。独立两次 clean/build 对比产物与哈希；任何时间戳等非确定性差异须解释并防止误发布。保留最终经过验收的构建产物和源 commit 对应关系；源码未提交状态需明确，不称为正式发布 SHA。

## 7. 验收与归档

每项按 `PASS` / `FAIL` / `NOT RUN` 回写实际命令、证据、结果；阻断项缺失不允许进入 09B。

| 编号 | 阻断验收 | 状态 | 证据 |
| --- | --- | --- | --- |
| 09A-01 | 工作树保护、基线和锁文件构建 | PASS | 开工 57 文件、15 路由及独立视觉基线，最终锁文件在 `npm ci` 前后字节相同。[开工清单][opening-public] · [候选复现][repro] |
| 09A-02 | 生产 URL 与现有路由兼容 | PASS | 六篇 Qt 永久链接与原始内容一致，现有 15 路由和静态标题保留。开发服务器 localhost、独立静态目录及 `/preview/blog/` 通过。[保护对照][protection] · [开发服务][dev-check] · [子路径][subpath] |
| 09A-03 | 全路由静态 SEO 与分享元数据 | PASS | 15 条可索引页面具备逐页 canonical 和 OG URL。目录、标签、分类与分页均有自身地址。文章时间、摘要安全转义及普通 Twitter summary 通过。[正式清单][manifest] · [子路径][subpath] |
| 09A-04 | Sitemap、Robots、CNAME、.nojekyll | PASS | XML 路由集合与 canonical 精确匹配，404 与通用 noindex 夹具排除。四个文件由 Hexo 干净构建生成。[发布契约][release-log] · [产物清单][manifest] |
| 09A-05 | Rupture 404、深路径、无 JS 与本地状态码 | PASS | 根及子路径的浅、深错误 URL 均实测 HTTP 404。桌面、移动视口和无 JS 各验证键盘返回与资源装载。[六组浏览器证据][error-check] · [截图][review] |
| 09A-06 | 内容与 InputFlow 外链、许可及隐私审计 | PASS | 六篇文章正文、路由、时间、分类与代码块复核通过。GitHub HTTPS 200，详情 DNS 无法解析，按计划状态展示。生产站点被动资源请求保持同源，扫描未发现需披露的候选内容。[外链实测与扫描摘要][verification] |
| 09A-07 | 发布白名单、依赖安全和产物哈希 | PASS | 62 文件逐个核验，无 symlink 或额外发布件。修复后官方 registry 审计为 0 告警。[审计][audit-final] · [SHA-256 清单][manifest] |
| 09A-08 | 既有测试、移动/桌面视觉、favicon 与标签页回归、Glass 隔离 | PASS | 36 项 Node 检查。联合验收 130 布局、761 引用、2,788 响应。Rupture 16 张非项目对照同哈希，四张项目变更仅涉及计划链接策略。真实桌面标签与 Glass 连续性通过。[联合验收][joint] · [对照][protection] · [状态机][tab-desktop] |
| 09A-09 | 新增发布契约和反例，重复构建 | PASS | 9 个故意注入的产物错误被拒绝。两次独立清理和构建的 62 文件逐个 SHA-256 一致。[反例][negative] · [重复构建][repro] |
| 09A-10 | 维护者审阅 404、项目状态、发布候选和未解决风险 | PASS | 维护者于 2026-12-09 确认接受 09A 并授权结项归档。归档前复核候选 62 个文件的 SHA-256，全部与审阅清单一致。[审阅入口][review] · [文件清单][manifest] |

记录在 `artifacts/runs/09A/<run-id>/`，精选报告存 `artifacts/09A/`。更新根 README、任务及证据索引，但在 09B 完成前明确“生产准备完成，未上线”。全部阻断项 PASS 且维护者确认后标 `COMPLETED` 并移动原任务到 `tasks/archived_tasks/`；否则保持 `IN_PROGRESS` / `BLOCKED`。不擅自 commit/push；交付可供审阅的变更和下一阶段明确输入。

## 8. 执行记录

### 8.1 开工环境与基线

2026-12-09（Australia/Brisbane），Windows、Node v26.13.1、npm 11.20.0、Hexo 8.1.2、Chrome 158.0.8127.108。开工 HEAD 为 `bf8cdc3792abf28fbd43cc9ebce14c096c57eed6`，只有维护者的 09A、09B 任务卡未跟踪。开工按原锁文件执行 `npm ci`、clean、build 和 36 项 Node 检查，退出均为 0。清洁基线有 57 个文件、15 条 HTML 路由。默认沙箱的 Chrome GPU 子进程退出，获准使用独立浏览器临时配置复跑后采集了 30 张页面图与 12 组入场时序。 [开工环境](../../artifacts/runs/09A/opening-20261209T024201230Z/opening.json) · [路由与文件哈希][opening-public] · [开工日志](../../artifacts/runs/09A/opening-20261209T024201230Z/results.txt) · [开工视觉](../../artifacts/runs/09A/opening-20261209T024201230Z/rupture-retry/rupture-visual/visual.json)

### 8.2 实施与保护

| 事项 | 实施结果 |
| --- | --- |
| 生产与开发配置 | `_config.yml` 采用 `https://lab.for-nobody.com`、根路径 `/` 和原 Asia/Shanghai 时区。开发服务合并 `_config.local.yml` 并绑定本机。首轮实机测试发现 Hexo 会从既有生产 `public/` 回退读取 CNAME，改用独立 `public-local/` 后，开发服务对 CNAME 和 .nojekyll 均返回 404。 |
| SEO | `scripts/seo.js` 和 `layout/shared/seo.ejs` 输出静态标题、逐页描述、canonical、Open Graph 和 Twitter summary。文章优先 front matter 描述或清洗后的摘要，发布时间使用文章日期。无独立适合分享的已登记封面，使用普通 summary。省略无明确内容更新记录的修改时间与 sitemap lastmod。 |
| 发布控制文件 | `scripts/publish.js` 从真实生成的 HTML head 读取可索引 canonical，去重并转义生成 XML。生产根生成 Robots、CNAME 与空 .nojekyll。开发预览使用禁止爬取的 robots，Pages 控制文件只由生产配置产生。 |
| 自定义 404 | `source/404.md` 与两主题 `not-found.ejs` 输出根级 `404.html`。复用 Rupture 字体、框架、按钮和主题启动逻辑，保留两句指定文案、可见键盘焦点、首页入口和静态 404 标题。Glass 继承现有安静阅读场景。404 标注 noindex，sitemap 只收录可索引页面。 |
| InputFlow | 保留 YAML 的 `planned` 及计划地址，两个模板仅显示 GitHub 链接和「详情页建设中」。GitHub 链接带 `noopener noreferrer`，状态与链接关联朗读。真实 HTTPS 请求验证 GitHub HTTP 200。独立详情 curl 退出 6，网页查询亦无法打开。 [GitHub 仓库](https://github.com/for-nobody/input-flow) |
| 许可、隐私与发布范围 | HTML 声明既有内容来源及 CC BY-NC-SA 4.0 许可；源码 MIT 和原图使用政策保持。保留素材清单、衍生件、双主题模板和实验归档。对实际产物按路径与类型扫描，候选无未登记文件、凭据、秘密本机路径、测试稿、源码映射或自动第三方 HTTP(S) 请求。源码历史检查未匹配常见敏感文件名。 |
| 构建依赖 | 初次可联网审计报告 1 严重、6 高、5 中。移除自定义主题未使用的 Stylus renderer 及其旧 glob 依赖，通过非强制 npm 审计修复更新 9 个传递依赖，包括 cross-spawn、DOMPurify、js-yaml 与 ws。干净安装复测不改锁文件，官方审计返回 0。生产包为静态站点，Node 依赖仅在开发、构建和测试环境使用。 |
| 视觉与内容保护 | 原有 42 个发布资源逐字节一致，14 个非项目页面 body 一致。项目 body 在剔除预期链接与关联属性差异后结构一致。六篇 Qt 原稿、永久链接、正文与代码块保留。20 张 Rupture 静态和 Art-off 实拍中 16 张同哈希，其余 4 张均为展开解决方案的项目页对照。12 组入场及两种浏览器运行模式的标签状态通过。 |

### 8.3 命令与证据

| 命令或检查 | 最终退出码与覆盖 |
| --- | --- |
| `npm.cmd --prefix hexo-core ci --no-audit --cache <本次 run 缓存>` | 0。默认主机缓存首次返回 EACCES；使用本轮独立缓存和获准的 registry 访问完成复跑。 [安装日志](../../artifacts/runs/09A/candidate-20261209T025935426Z/ci.log) |
| `npm.cmd --prefix hexo-core run clean`、`run build`，分别两次 | 0 / 0 / 0 / 0。两次产物同清单同哈希。 [退出码](../../artifacts/runs/09A/candidate-20261209T025935426Z/results.txt) · [可复现报告][repro] |
| `npm.cmd --prefix hexo-core test`、`node art_resources/verify.cjs` | 0 / 0。36 项 Node 测试通过，Rupture 28 原件、12 衍生件及 Glass 29 原件、4 衍生件通过。 [单测日志](../../artifacts/runs/09A/candidate-20261209T025935426Z/unit.log) · [素材日志](../../artifacts/runs/09A/candidate-20261209T025935426Z/assets.log) |
| `npm.cmd --prefix hexo-core run test:release` | 0。生产 62 文件、16 页面，子路径夹具 34 页面、分页自身 canonical、noindex XML 排除和 9 项反例验证通过。已保留首轮未兼容现有锚点 / noopener 语义及生成 CSS/JS 换行归一化的旧日志。 [最终日志][release-log] · [测试明细][verification] |
| `npm.cmd --prefix hexo-core run test:browser` | 0。首轮旧断言尝试聚焦已经移除的计划链接。已按同一交互场景改用 GitHub 链接，复跑通过 1,384 响应，站内意外 404 为 0。 [复验日志](../../artifacts/runs/09A/regression-recheck-20261209T030457299Z/stage1-browser.log) |
| `npm.cmd --prefix hexo-core run test:rupture-visual`、`run test:acceptance` | 0 / 0。30 张对照、12 组入场时序和 130 布局通过。2,788 联验响应，外部 HTTP(S) 请求、意外本地 404 和网络错误均为 0。 [视觉记录](../../artifacts/runs/09A/browser-20261209T030016967Z/rupture/rupture-visual/visual.json) · [联合验收][joint] |
| `npm.cmd --prefix hexo-core run test:rupture-tab-identity -- <证据目录> <09A 开工 public> <08 开工 public>`，有界面及 `--headless` | 0 / 0。15 个既有路由的标题元数据、两个方向的真实 BFCache、窗口最小化、同 profile 旧图标升级及四个图标格式通过。11 次原生返回为 3002.0–3014.9 ms。 [桌面][tab-desktop] · [无窗口模式](../../artifacts/runs/09A/browser-20261209T030016967Z/tab-headless/tab-states.json) |
| `npm.cmd --prefix hexo-core run test:glass-continuity -- <证据目录>` | 0。12 个转场、跨文档光学连续性、原生导航和生命周期通过。 [连续性](../../artifacts/runs/09A/browser-20261209T030016967Z/glass-continuity/continuity.json) |
| `npm.cmd --prefix hexo-core audit --json`、`git -c core.safecrlf=false diff --check` | 0 / 0。官方 registry 复审无告警。 [审计前结果](../../artifacts/runs/09A/opening-20261209T024201230Z/audit-network.json) · [锁文件修复](../../artifacts/runs/09A/opening-20261209T024201230Z/audit-fix.log) · [最终审计][audit-final] |

### 8.4 候选构建与哈希

候选包含 62 个文件，共 1,974,079 字节，含 16 个 HTML 路由和 15 个 sitemap URL。按路径排序的逐文件清单以 UTF-8 序列化后的 SHA-256 为 `fd8e143ed29bf4bd6dc1ed676002cdc4dec868aa21357ee0d955bd4270acf905`。实际构建使用开工 HEAD 和本轮未提交工作树，源输入集合 SHA-256 为 `a529e886bc28fefa9f2e9bd05b600443320526ffab5651550d7c192e8bab2ec2`。发布用 commit 与正式上线记录留待 09B。 [候选目录](../../artifacts/runs/09A/candidate-20261209T025935426Z/public/) · [文件清单][manifest] · [保护与源输入][protection]

### 8.5 遗留事项与维护者确认

- 独立 InputFlow 详情页按 `planned` 交付，公开仓库返回 HTTPS 200。详情页实际部署及内容尚不可验证。 [GitHub HTTP 记录](../../artifacts/runs/09A/candidate-20261209T025935426Z/inputflow-github.txt) · [详情页 DNS 记录](../../artifacts/runs/09A/candidate-20261209T025935426Z/inputflow-detail.txt)
- 联合验收里桌面正文有一次 264 ms Event Timing 采样。独立执行五次键鼠目录操作，全部准确命中、保持滚动位置，最高 16 ms。移动节流三条 Rupture 场景 LCP 中位数为 1,052–2,012 ms。运行态标签标题仍可能被执行 JavaScript 的爬虫或历史记录读取。 [联合性能](../../artifacts/runs/09A/browser-20261209T030016967Z/joint/performance.json) · [独立目录复测](../../artifacts/runs/09A/outline-20261209T030747496Z/outline.json)
- 真实移动系统切应用及现场公网 INP 为 `NOT RUN`。本地响应式和移动节流使用 Chromium 模拟。生产 DNS、TLS、实际 Pages 404 与公网性能仍属 09B。 [覆盖与实测][verification]
- **09A-10 已通过。** 维护者于 2026-12-09（Australia/Brisbane）确认接受 09A 并授权以 `COMPLETED` 结项和归档。本卡 10 项阻断验收全部通过。09B 仍为 `TODO`，发布操作等待单独授权。 [审阅记录][verification]

[audit-final]: ../../artifacts/runs/09A/candidate-20261209T025720752Z/audit.json
[dev-check]: ../../artifacts/runs/09A/candidate-20261209T025935426Z/development-server-recheck.json
[error-check]: ../../artifacts/runs/09A/release-final-20261209T030550819Z/release/404.json
[joint]: ../../artifacts/runs/09A/browser-20261209T030016967Z/theme-acceptance.log
[manifest]: ../../artifacts/09A/publication.json
[negative]: ../../artifacts/runs/09A/release-final-20261209T030550819Z/release/negative-fixtures.json
[opening-public]: ../../artifacts/runs/09A/opening-20261209T024201230Z/publication.json
[protection]: ../../artifacts/runs/09A/candidate-20261209T025935426Z/protection.json
[release-log]: ../../artifacts/runs/09A/release-final-20261209T030550819Z/release.log
[repro]: ../../artifacts/runs/09A/candidate-20261209T025935426Z/reproducibility.json
[review]: ../../artifacts/09A/README.md
[subpath]: ../../artifacts/runs/09A/release-final-20261209T030550819Z/release/subpath-publication.json
[tab-desktop]: ../../artifacts/runs/09A/browser-20261209T030016967Z/tab-desktop/tab-states.json
[verification]: ../../artifacts/09A/verification.json
