# 手写文稿对齐验收记录

2026-12-13，续接会话 `01a26e60-4ec0-7073-bf9f-60e39f44146c`。

## 范围

按用户确认，使用手写鸭公开功能和项目已有素材继续。当前实现支持字体选择、上传字体、纸张、光影与褶皱、横线与逐格排版、隐藏实线、三项独立拟真滑杆、Word 正文导入、多页 PNG/PDF 和打印尺寸/DPI。

纸纹和褶皱包含程序绘制，随机涂改、位置变化和笔画扰动也是独立算法。已有公开版对照样张不构成所有字体、参数或会员功能的逐像素一致证明。不能将当前版本标记为“全套 1:1 复刻完成”。

## 本次复核

- 使用本机 Node 22.22.2。系统默认 Homebrew Node 因缺少 `libada.3.dylib` 无法启动，未修改系统安装。
- `npm run typecheck` 通过。
- `npm run test:run` 通过，145 个测试文件，1526 项通过、2 项跳过。
- `git diff --check` 通过。
- `npm run build`、`npm run build:ghpages`、`npm run build:single` 均通过。单文件包为 62.52 MB，位于 `dist-single/DevToolbox.html`。
- 本地开发页面设置三项推荐值为 3%、10%、5%，生成成功，PNG 下载已触发，控制台无错误。
- 原会话生成的单文件 HTML 在 `file://` 下进入手写工具、设置推荐值、生成图片并触发 PDF 下载成功。
- 单文件启动时存在其他模块的资源定位控制台错误，消息为 `Can't use relative paths to specify assets location`。本次手写生成与 PDF 下载未被阻断，不能据此宣称整个离线工具箱控制台无错误。

## 供复核的产物

原会话产物目录为 `/Users/ych/.codex/visualizations/2026/12/13/01a26e60-4ec0-7073-bf9f-60e39f44146c/`。

- `handwriting-comparison.html` 包含 15 项公开版参考图对照和 4 项本地拟真开关对照。最后四项没有会员版参考图。
- `realism.png` 展示方格、揉皱与拟真叠加。
- `DevToolbox.html` 为可直接打开的离线包。

提交与推送状态以 Git 历史和远端分支为准。
