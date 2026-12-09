# 08 · Rupture 图标与标签页验收

Rupture 的图标来自维护者批准的 V3 SVG。维护者于 2026-12-09 完成最终审阅并接受图标和标签页交互，08-11 通过。Task 08 已结项归档。[归档任务](../../tasks/archived_tasks/08_RUPTURE_FAVICON_AND_TAB_VISIBILITY.md)

## 审阅本地构建

1. 在桌面 Chrome 或 Edge 打开本地首页和一篇文章，查看两页的绿色断裂 n、红橙三角和两个切角。[本地首页](http://127.0.0.1:4080/) · [本地文章](http://127.0.0.1:4080/2026/01/28/qt-01-first-project/)
2. 切到另一标签页，查看原标签页的 `ERR_000 // NO OBSERVER`。等待超过三秒后切回，观察 `OBSERVER DETECTED` 约三秒并恢复 `nobody-lab`。再次快速切走和返回，核对每次返回均重新起算，图标保持相同。
3. 如审阅服务已停止，在仓库根运行 `npm.cmd --prefix hexo-core run build`，再运行 `npm.cmd --prefix hexo-core run server -- --static --ip 127.0.0.1 --port 4080`。

## 证据

- 预览的每组左侧为 1:1 像素，右侧为最近邻放大检查。两行使用浅色和深色衬底。PNG 由 Chrome Canvas 实际渲染，是独立小尺寸证据。[图标预览](favicon-preview.png) · [SHA-256、alpha、ICO 帧与像素采样](asset-verification.json)
- 开工标题、旧图标、无 JS 默认页面和真实 Glass 选择已采集。开工清单保存路径哈希，原 06E 对照图及产物保留。[开工基线](../runs/08/opening-20261209T014456837Z/opening.json) · [旧版 Chrome 结果](../runs/08/opening-20261209T014456837Z/browser-opening.json)
- 完整原生标签专项、Windows 窗口测试和可控时钟记录已齐。实测 11 次恢复为 3001.7–3016.4 ms，覆盖快速切换、后台打开、窗口恢复和 BFCache。[标签页时序](tab-states.json) · [命令和结果](verification.json)
- 双主题通过 15 条路由、130 项布局及 2,747 次本地响应，站内 404 为零。20 张 Rupture 截图与冻结基线逐张同哈希。发布清单保留实施时的文件路径与哈希。[发布物与保留清单](publication.json)

## 复验

在仓库根运行 `npm.cmd --prefix hexo-core test` 检查可控时钟、资源反例及站点生成。需复验真实浏览器时，使用已生成的 08 开工静态目录或从父版本构建的同等目录。为每次运行创建独立的证据位置。

```powershell
$id = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmssfff'Z'")
$run = (New-Item -ItemType Directory -Path "artifacts/runs/08/recheck-$id").FullName
$baseline = (Resolve-Path -LiteralPath 'artifacts/runs/08/opening-20261209T014456837Z/public').Path
npm.cmd --prefix hexo-core run test:rupture-tab-identity -- "$run/tab" "$baseline"
```

当桌面窗口无法稳定获得前台时，可在命令末尾增加 `--headless`，继续通过 Chromium 原生标签选择验证可见性、BFCache 和时序。窗口失焦及最小化使用可见模式。本文的图标预览记录独立像素渲染。
