# DevToolbox · Free Online Developer Tools (在线开发者工具箱)

[![Deploy to GitHub Pages](https://github.com/YuChuanhui3/devtoolbox/actions/workflows/deploy.yml/badge.svg)](https://github.com/YuChuanhui3/devtoolbox/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
![Tools](https://img.shields.io/badge/tools-36-blue)
![PRs%20Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

**Live site: <https://YuChuanhui3.github.io/devtoolbox/>**

DevToolbox is a free, open-source online toolbox for developers: **38 tool pages** for JSON formatting, encoding & encryption, hashing, regex testing, image compression, QR codes, timestamps, UUIDs, Markdown, local file transfer and more. Local conversions keep your content on your device. No account or backend is required for local tools. The optional LAN pairing service relays WebRTC setup messages. The interface is fully bilingual (English / 中文) with instant switching.

## Why DevToolbox

- **Privacy-first, local processing** — all conversion, hashing and image tools run in your browser via Web Crypto, Canvas and Web Workers. Sensitive tools (AES, JWT, hashing) never save drafts.
- **Free online developer tools, zero install** — open a page and work; results copy/download/clear with one click.
- **Full English / 中文 bilingual UI** — every tool label, error message and reference dataset is translated; search works in both languages. Non-Chinese browsers default to English.
- **Peer-to-peer LAN file transfer** — WebRTC DataChannel file/transfer between phone and desktop on the same Wi-Fi, no server in between.
- **Built for daily use** — global search (`⌘/Ctrl + K`), favorites, recent tools, auto-saved drafts, light/dark/system theme, per-tool code splitting.

## Tool Categories (38 pages)

| Category | Count | Representative tools |
|---|---|---|
| Encoding & Encryption 编码加密 | 4 | Codec Toolkit (Base64/URL/Unicode/Hex/JS-escape/Base32-62/Gzip/Morse on one shared input), Hash & Password Toolkit (MD5/SHA, bcrypt/scrypt, htpasswd), Cipher Toolkit (AES, DES/3DES/RC4, RSA, JWT), 2FA Authenticator (TOTP codes and setup QR codes) |
| Developer Utilities 开发调试 | 12 | Frontend Design Toolkit (radius, gradient + 180 presets, clip path, divider, neumorphism, color conversion, palette + 161 traditional colors, WCAG contrast, color-blindness simulation), Developer Reference handbook (status codes/headers/methods/ports/MIME/Linux/MQTT), Random Toolkit (UUID/number/password), Regex Toolkit, Link Parser Toolkit (vmess/thunder/magnet/Type7), Dev Calc Toolkit (radix/size/CRC/PPI), Code Formatter Toolkit, Identity Generator (including Chinese names, phone numbers, credit codes and sample paragraphs), plus timestamp, URL parser, cron, diff, SSL cert, API Workbench (collections and environments, parameter table, GraphQL and multipart, OAuth 2.0, scripts and test assertions, WebSocket and SSE, OpenAPI / Postman / HAR exchange, code generation, local mock, load test), curl-to-code, text & code diff toolkit |
| Data Formats 数据格式 | 1 | JSON & Code Toolkit (Java, Python, Rust, C, C++ and Go formatting + JSON format/minify/validate + JSONPath query + Schema + structural diff + nine-format converter JSON/XML/YAML/CSV/NDJSON/Markdown/SQL/Properties/Query with batch file conversion, all on one shared input), JSON to Java/TS/Go entities |
| Network Tools 网络工具 | 9 | Nginx Config Generator, IP Toolkit (egress IP, geo lookup, subnet mask, IP↔number, random IP/MAC), Site Diagnosis Toolkit (DNS/NS/links/SEO/headers/WebCheck on one shared URL), Webmaster Toolkit (robots.txt + shields badge), Browser Toolkit (environment info, cookies, UA generation, library, parsing, local environment scoring and opt-in DNS checks), API Workbench (including curl to code), File Transfer Toolkit (LAN WebRTC drop, phone-as-QR-scanner, air-gapped QR send / receive / direct scan) |
| Image Tools 图像处理 | 8 | Image compressor, format converter (JPG/PNG/WebP/ICO/GIF/AVIF/BMP/TIFF), image ↔ Base64, image to ASCII, Favicon Generator, QR Toolkit (generate, scan, batch ZIP, templates), stamp generator, Text to Handwriting (DOCX text import, adjustable handwriting, print-ready PNG and PDF) |
| Text Tools 文本处理 | 1 | Text Toolkit: simplified/traditional conversion, pinyin, counter, occurrence ranking, sort, dedupe, case converter, multi-line processor, diff, and a Text to ASCII Art tab with FIGlet fonts, filters, TXT and PNG exports |
| Markdown, Mermaid & LaTeX | 3 | Live Markdown editor, Mermaid diagrams with SVG/PNG export, and LaTeX equations with Word export |

Full tool lists per category are in the [中文说明](#中文说明) section below and on the live site.

## Quick Start

Requires Node.js 20+ (22 recommended).

```bash
npm install
npm run dev          # dev server at http://localhost:5173
npm run build        # typecheck + production build
npm run test:run     # 1200+ unit tests (Vitest + Testing Library)
```

## Tech Stack

React 19 + TypeScript + Vite 6 + Tailwind CSS 4 + Zustand + React Router 7. Purely static output — deployable to GitHub Pages, Netlify, Vercel, or any static host. See the [中文说明](#技术栈) for the full dependency table.

## Deployment

- **GitHub Actions → GitHub Pages**: push to `main` triggers `.github/workflows/deploy.yml`, which runs `npm run build:ghpages` (subpath base `/devtoolbox/` + sitemap generation) and publishes `dist/`.
- SPA deep links on GitHub Pages are handled by `public/404.html` + a URL-restore script in `index.html`; Netlify/Vercel use `_redirects` / `vercel.json` rewrites.
- `sitemap.xml` is generated from the tool registry via `npm run sitemap`.
- **SEO prerender**: `scripts/render-routes.ts` (vite-node) stamps every route with a static `index.html` shell — per-route `<title>` (在线XX工具 keyword pattern), meta description/keywords/OG and crawlable h1/intro/link body inside `#root`. Real users never see it (React's `createRoot` replaces the children), so crawlers without JS (Bing, Baidu, AI engines) get full content.
- **Search engine submission**: Google verified in Search Console with the sitemap submitted; for Bing use <https://www.bing.com/webmasters> (import the GSC property, then submit `sitemap.xml`); for Baidu submit via <https://ziyuan.baidu.com> — note github.io subpaths are indexed slowly by Baidu, a custom domain is the long-term fix.

## Contributing

PRs welcome. Adding a tool takes four steps: register metadata (with `nameEn`/`descriptionEn` — enforced by a guard test), build the component from the shared `TransformTool`/`EditorPanels` primitives, lazy-register it, and add pure-function tests under `src/lib/`. Details in 中文说明 → 新增一个工具.

Distributed under the **MIT License**. See [LICENSE](./LICENSE).

---

# 中文说明

一个纯前端、本地优先的开发者在线工具箱。覆盖编码加密、开发调试、Markdown、数据格式、图像处理、网络工具与文本处理，共 **38 个高频工具箱**。分类与分类内工具均按名称拼音首字母自动排序。界面支持中文 / English 双语切换。

没有账号、没有后端、没有第三方统计脚本。文本、JSON、图片等内容默认在浏览器内处理，不会上传服务器；收藏、最近使用与草稿仅保存在本机 `localStorage`。

## 功能特性

- **全局搜索**：`⌘ / Ctrl + K` 唤起，支持名称、别名、标签与描述搜索，键盘上下选择、Enter 打开。
- **中英双语**：设置或顶栏一键切换 中文 / English，即时生效无需刷新；38 个工具页、错误提示、参考数据（端口、HTTP 状态码、Linux 命令等）全量双语，搜索中英互通；选择持久化到本机并同步 `<html lang>`，非中文浏览器首次访问默认英文。
- **工具分类**：编码加密、开发调试、Markdown、数据格式、图像处理、网络工具、文本处理七大分类，按名称拼音首字母排序。
- **工具箱合并**：功能相似的工具已合并为工具箱页（顶部标签切换、共享输入、Keep-alive 不丢状态），38 个页面吸收原 70+ 独立工具，旧链接 `/tools/*` 自动重定向。
- **手写文稿生成**：本地导入 DOCX 正文（不保留 Word 样式和图片），可选白纸蓝墨、米色信纸或自定义字体与纸张。手写拟真支持位置、字形、旋转、墨色和汉字涂改。打印模式支持 A3–A6、自定义毫米尺寸及 150 / 300 / 600 DPI，支持逐页图片和合并 PDF。高精度大幅面输出需要更多内存。
- **收藏与最近使用**：收藏工具、记录最近访问，刷新后仍然保留。
- **主题模式**：浅色 / 深色 / 跟随系统，首次绘制前应用主题，避免闪烁。
- **统一工具页模板**：输入、参数、操作、结果、错误、相关工具保持一致交互。
- **复制 / 下载 / 清空 / 示例**：所有工具遵循同一套操作规范。
- **自动保存草稿**：普通文本工具自动保存输入草稿，可一键清除；加密、JWT 等敏感工具不保存。
- **安全渲染**：Markdown 预览经 DOMPurify 过滤，禁止脚本、iframe、事件属性与 `javascript:` 链接。
- **本地设置中心**：主题、语言（中文 / English）、草稿开关、本地匿名统计开关、本地数据清空、快捷键入口。
- **按需加载**：每个工具独立分包，首页不加载全部工具代码。
- **API 工作台**：Postman 式集合 / 环境与变量继承、参数表格与 URL 双向绑定、GraphQL 与 multipart 请求体、API Key 与 OAuth 2.0、Pre-request 脚本与 Tests 断言（内联 Worker 沙箱，失控脚本会被终止而不拖住页面）、响应多视图与差异对比、WebSocket 与 SSE、OpenAPI / Postman / HAR 等格式互转导入、curl / fetch / axios / Python / Go / Java / PHP 代码生成、本地 Mock 挡板与可部署 Worker、并发压测与延迟分位统计。集合与环境只存本机。
- **文件传输工具箱**：同一 Wi-Fi 下基于 WebRTC DataChannel 点对点互传文件与文本；内网信令部署时手机只扫一次即可自动配对，静态托管自动回退离线配对。手机可充当电脑的扫码器实时回传二维码内容，主机也能直接生成原文二维码；二维码发送 / 接收合并在同一页签，DQX 帧集齐后自动显示原文；物理隔离网络支持逐帧发送、连续接收，短文本支持微信直扫。文件和内容不经过服务器。

## 工具清单

分类与分类内工具均按名称拼音首字母自动排序（详见 `src/data/tools.ts` 的派生排序），新增工具无需手工调整顺序。

### 编码加密（4）

编码解码工具箱（Base64、URL、Unicode、Hex、JS 转义、Base32/58/62/100、Gzip、莫斯电码，共享一份输入）、哈希与口令工具箱（MD5/SHA 摘要、Bcrypt/Scrypt、htpasswd）、加解密工具箱（AES、DES/3DES/Rabbit/RC4、RSA 密钥对与签名、JWT 解析）、2FA 验证（通过 Base32 密钥或 otpauth 链接生成动态验证码，可扫码导入身份验证器）。

### 开发调试（12）

开发速查手册（HTTP 状态码 / 请求头 / 方法 / 常用端口 / MIME / Linux 命令 / MQTT 七类合一）、随机生成工具箱（UUID / 随机数 / 密码）、正则工具箱（测试 + 转义）、链接解析工具箱（VMess/SS/SSR / 迅雷 / 种子磁力 / Cisco Type7）、开发换算计算工具箱（进制 / 文件大小 / CRC / PPI）、代码格式化工具箱（SQL + HTML/CSS/JS/TS/JSON/YAML/Markdown 格式化，含 HTML 实体转义与标签清理）、虚拟身份生成（银行卡 / 多国地址），以及时间戳转换、URL 地址解析、Cron 解析、自签名证书、API 工作台（集合与环境 / 参数表格 / GraphQL / multipart / OAuth 2.0 / 脚本与断言 / 响应多视图 / OpenAPI·Postman·HAR 等互转 / 代码生成 / Mock / 压测 / WebSocket 与 SSE）。

前端设计工具箱包含异形圆角、CSS 渐变、CSS 裁剪、SVG 分隔线、新拟态与颜色转换，支持实时预览、精确数值和 HEX 输入、代码导出及配置分享。

### Markdown 与 Mermaid（2）

Markdown 实时渲染：编辑 / 分栏 / 预览三种模式、同步滚动、语法高亮、自动保存、复制 Markdown / HTML、下载 `.md` / `.html`、移动端编辑 / 预览切换。`mermaid` 代码块可直接预览，HTML 导出会嵌入图表。

Mermaid 编辑器提供示例模板、实时预览、语法错误提示和本地草稿，支持自定义主题、节点和连线配色，以及背景、文件名和 PNG 倍率。可复制 Markdown 代码块及下载 MMD、SVG、PNG。

### 数据格式（1）

JSON 与代码工具箱（Java、Python、Rust、C、C++、Go 代码格式化 + JSON 格式化/压缩/校验 + JSONPath 查询 + Schema 校验生成 + JSON 结构化对比 + 九种格式互转（JSON/XML/YAML/CSV/NDJSON/Markdown 表格/SQL INSERT/Properties/Query），共享同一份输入，并可拖入文件批量转换后逐个或打包下载）、JSON 转多语言实体类。

### 图像处理（7）

二维码生成、图片 Base64 互转、图片压缩（质量 / 目标大小双模式，智能择优 WebP/JPG/PNG 输出最小结果）、图片格式转换。图片处理通过 Canvas 在本地完成，支持批量处理、并排 / 拖动对比线预览、单张 / 批量下载。

图片工作台还提供黑白 ASCII 与彩色 HTML 字符画，支持本地图片和允许跨域读取的图片链接。

印章生成器支持 1–4 个字符的一键篆印、36 种自定义印章模板、文字排版及做旧，提供实时预览和透明 PNG 下载。

### 网络工具（9）

IP 与网络地址工具箱（出口 IP / 归属地 / 定位地图 / IP↔数字 / 子网掩码 / 随机 IP / MAC，共享一个 IP 输入）、网站诊断工具箱（DNS 记录 / NS 与注册 / 内外链 / SEO / 响应头 / WebCheck，共享一个 URL 输入）、站长工具（robots.txt + 徽章）、浏览器检测工具箱（环境信息 / Cookie / 随机 UA / UA 大全 / UA 解析 / 环境自检，DNS 连通性仅在点击后查询），以及 API 工作台、MCP 调试工具（Streamable HTTP / SSE，支持工具、资源与提示词）、网页自动刷新、文件传输工具箱（局域网互传含手机充当扫码器与文本二维码回传 / 二维码发送与接收合并页签 / 微信直扫，两个页签）。

Nginx 配置生成器支持多站点、HTTPS、反向代理、PHP / Django 等预设，提供配置预览、ZIP 打包、分享链接和部署命令。生成逻辑改编自 [DigitalOcean NGINXConfig](https://github.com/digitalocean/nginxconfig.io/tree/dd290c0b706b8a8c2f86cfbffaae9c17715b431d)，保留 [MIT 许可](src/tools/nginx-config/upstream/LICENSE)。

在线查询类工具依赖公开 API（ipify、Cloudflare DoH、WebSocket 测试服务等），部分需经 CORS 代理转发，页面内已标注数据来源与限制；文件传输工具箱的局域网页签为 WebRTC 点对点直连，数据不经过任何服务器。

### 文本处理（1）

文本工具箱（字数统计 / 出现次数 / 排序 / 去重 / 大小写与命名风格 / 多行批量处理 / 文本对比 / Unicode 编解码，八项共享同一份输入，另设文字转字符画页签，支持 FIGlet 字体、排版与滤镜及 TXT / PNG 导出）、Markdown 实时渲染。

## 技术栈

| 类型 | 选型 |
|---|---|
| 框架 | React 19 + TypeScript |
| 构建 | Vite 6 |
| 路由 | React Router 7 |
| 状态 | Zustand（持久化到 localStorage） |
| i18n | 轻量自建 L10n 值对象（`src/i18n/`，零第三方依赖） |
| 样式 | Tailwind CSS 4 + 自定义 CSS Token |
| Markdown | marked + DOMPurify + highlight.js |
| 数据转换 | js-yaml、fast-xml-parser、PapaParse、jsonpath-plus、jsonc-parser |
| 代码能力 | sql-formatter、js-beautify、terser、Web Worker |
| 加密哈希 | @noble/hashes、crypto-js、bcryptjs、node-forge |
| 网络与传输 | WebRTC DataChannel、@zxing/browser（扫码）、ua-parser-js、cron-parser、diff、qrcode |
| 测试 | Vitest + Testing Library + jsdom |

## 快速开始

要求 Node.js 20+（推荐 22）。

```bash
npm install
npm run dev          # 开发服务器，默认 http://localhost:5173
npm run build        # 类型检查 + 生产构建
npm run check:bundle # 在线构建后检查入口 JS/CSS（gzip 合计上限 180 KiB）和 AVIF 资源
npm run build:single # 打包成单个可双击打开的离线 HTML（dist-single/DevToolbox.html）
npm run build:ghpages # 生成 sitemap + 以 /devtoolbox/ 子路径构建（GitHub Pages 用）
npm run preview      # 预览生产构建
npm run test         # 监听模式运行单元测试
npm run test:run     # 单次运行全部测试
npm run coverage     # 生成覆盖率报告（coverage/）
```

## 项目结构

```text
src/
├── components/
│   ├── layout/          # 顶栏、侧栏、页脚、设置、快捷键
│   ├── search/          # 全局搜索弹层
│   ├── tool/            # 工具页通用面板、操作、错误、草稿等
│   └── ui/              # Button、Input、Dialog、Toast 等基础组件
├── data/                # 工具注册表、分类、静态参考数据与示例
├── hooks/               # 主题、快捷键、防抖、草稿、图片队列、SEO 标签等
├── i18n/                # 语言检测、L10n 值对象、useI18n 与语言切换
├── lib/                 # 纯函数与浏览器能力封装（JSON、编码、转换、图片等）
├── pages/               # 首页、全部工具、分类、收藏、最近、关于、隐私
├── store/               # Zustand 全局状态
├── tools/               # 38 个工具箱页组件，按工具独立分包
└── workers/             # JSON 转代码 Web Worker
```

### 新增一个工具

1. 在 `src/data/tools.ts` 增加工具元数据（`id`、名称、分类、描述、标签、别名、图标），**并同时提供 `nameEn` 与 `descriptionEn`**——完整性守卫测试会强制检查。
2. 在 `src/tools/` 创建组件，复用 `TransformTool`、`InputPanel`、`OutputPanel`、`ToolActions`、`ToolAlert` 等通用组件。
3. 在 `src/tools/registry.tsx` 注册 `lazy(() => import('./YourTool'))`。
4. 如需纯函数能力，放在 `src/lib/` 并补充对应测试。

工具页路由统一为 `/tools/:toolId`，收藏、最近使用、搜索与相关工具会自动生效。展示顺序（分类 + 分类内工具）由 `src/data/tools.ts` 按名称拼音首字母自动派生；若新工具以汉字开头且首字未收录在 `CJK_INITIAL_PINYIN` 表中，排序守卫测试会提示补一行拼音。英文界面下工具与分类改按 `nameEn` 字母序排列（分类分组不变），`ReferenceListTool`、`TransformTool`、`ToolError`（`{ zh, en }` 消息）等通用组件可直接复用，无需重复实现双语逻辑。

## 在工具间传递结果

JSON 格式化后，选择「发送到… → 文本对比 · 原文与结果」，左侧显示输入，右侧显示格式化结果。也可以只发送到左侧或右侧，与另一段内容比较。「撤销导入」可以恢复导入前的内容。API 响应、JSONPath 查询、格式转换、排序和去重等结果也可通过同一菜单继续处理。

传递过程在当前标签页内完成，正文不会进入 URL 或浏览器历史。接收后遵循目标工具的草稿设置。开启自动保存时，JSON 和文本工具超过 200,000 个字符的序列化草稿只保存在内存中，刷新或关闭页面后会丢失。处理敏感响应前可在设置中关闭草稿。

大文本对比在后台线程运行，超过 15 秒会停止并提示分段处理。差异视图每页最多显示 500 行，复制与下载仍使用完整对比结果。

## 数据与隐私

- 大部分工具在浏览器本地运行，文本、JSON、YAML、XML、CSV、图片等内容默认不上传服务器。
- 网络工具中的在线查询类（IP 信息、DNS、SEO、网页抓取等）会调用第三方公开 API 或经 CORS 代理转发目标地址，输入的目标 URL / 域名会离开本机，页面内已标注数据来源；请勿查询敏感内网地址。
- 文件传输工具箱的局域网页签基于 WebRTC 点对点直连，文件与扫码内容只在两台设备间传输，不经过服务器，也不落盘保存会话记录。一次扫码配对所用的内网信令仅中继一次性房间内的 SDP 连接信息，通道建立后立即断开。
- 收藏、最近使用、搜索历史、Markdown 草稿、工具草稿与本地统计保存在 `localStorage`。
- 本地统计仅记录工具访问 / 执行次数，不记录输入内容，不使用第三方脚本，可在设置中关闭并清除。
- 加密类工具（Hash、JWT、AES 等）标记为敏感工具，不自动保存输入草稿。
- 请勿在加密、JWT、AES 等工具中输入生产环境的敏感密钥。

更多说明见站内「隐私说明」页面。

## 测试与质量

- 单元测试覆盖 `src/lib/` 下的核心纯函数：JSON 解析与错误定位、JSON Schema 校验、编码解码、格式转换、颜色、Cron、Diff、Markdown 安全过滤、图片处理、SDP 压缩信封、分块传输协议等；另有 i18n 内核（`tl` / `detectLocale` / 语言切换渲染）与双语元数据完整性守卫测试。
- 测试规模以 `npm run test:run` 实际输出为准（另有工具注册表完整性守卫：每个工具有组件、注册表无孤儿、README 工具数与元数据一致）。
- `src/lib/**` 覆盖率：**语句 96%+、分支 89%+、函数 98%+**。
- 已通过 `tsc -b` 类型检查与 `vite build` 生产构建。
- 已对全部工具路由做浏览器冒烟检查，并在英文界面下重跑；文件传输工具箱另有双页 WebRTC 端到端测试（配对、文本、5MB 文件字节一致性、拒绝流程），中文与英文模式均已覆盖。

```bash
npm run test:run
npm run test:native:pdf
npm run test:native:whiteboard
npx playwright install chromium
npm run check:offline  # 重新构建单文件，在断网浏览器验证格式化、传递、分页与撤销
npm run coverage
npm run typecheck
npm run build
```

## 部署

构建产物位于 `dist/`，可直接部署到任意静态托管服务。GitHub Pages 上线由 `.github/workflows/deploy.yml` 自动完成（`main` 分支推送触发，`npm run build:ghpages` + `actions/deploy-pages`）。

### 内网部署与一次扫码配对

静态托管无法替两台设备交换 WebRTC 回执，因此会保留双向离线配对。若希望电脑显示二维码、手机只扫一次就连接，使用附带的同源内网服务：

```bash
npm run build
npm run start:lan
```

终端会打印 `http://<电脑局域网 IP>:4173`；电脑通过该地址打开本站，再进入文件传输工具箱发起配对。手机扫描的是一次性配对链接，打开后自动交换 offer / answer。信令只用于配对，文件、文本和扫码内容仍走 WebRTC 点对点通道。开发模式可使用 `npm run dev:lan`。

手机页面内调用摄像头通常要求 HTTPS 安全上下文。可在内网服务前配置 HTTPS 反向代理，或设置 `LAN_HTTPS_KEY` / `LAN_HTTPS_CERT` 后运行 `npm run start:lan`；仅 HTTP 时配对和文本/文件互传可用，但浏览器可能禁止摄像头。

项目使用 `BrowserRouter` 的 History 路由，部署时需要将未知路径回退到 `index.html`：

- **GitHub Pages（子路径 `/devtoolbox/`）**：已提供 `public/404.html` + `index.html` 头部恢复脚本的 SPA 深链方案，构建需用 `--base=/devtoolbox/`（即 `npm run build:ghpages`）。
- **Netlify / Cloudflare Pages**：已提供 `public/_redirects`（`/* /index.html 200`）。
- **Vercel**：已提供根目录 `vercel.json` 的 rewrite 配置。
- **Nginx**：`try_files $uri $uri/ /index.html;`
- **其他静态服务器**：配置 SPA fallback 即可。

如使用其他子路径部署，需要同步调整 Vite `base`、`homepage` 与 sitemap 生成脚本中的路径前缀。

构建期会由 `scripts/render-routes.ts` 为每个路由生成带「在线XX工具」关键词标题、描述与简介正文的静态 `index.html` 壳（目录 index），供不执行 JS 的搜索引擎抓取；真实用户由 React 接管，看到的仍是完整应用。搜索引擎提交：Google 已完成站长验证并提交 `sitemap.xml`；Bing 在 <https://www.bing.com/webmasters> 导入 Google 属性后提交同一 sitemap；百度在 <https://ziyuan.baidu.com> 提交（github.io 子路径收录慢，长期建议自定义域名）。

### MCP 调试工具连接本机服务

当本地 Streamable HTTP MCP 服务未配置 CORS 时，可让 Vite 开发服务器同源转发该地址。

```bash
MCP_LOCAL_ENDPOINT=http://127.0.0.1:8766/mcp npm run dev
```

从终端显示的本机地址打开 MCP 调试工具，选择 Streamable HTTP，点击「使用本地 MCP」，再连接。也可将 `MCP_LOCAL_ENDPOINT` 写入 `.env.local`，然后重启开发服务器。转发仅接收本机同源请求，目标由启动配置固定。GitHub Pages、单文件离线版和旧版 SSE 连接继续使用浏览器直连，需要服务端配置 CORS。

### 单文件离线包（放进目录双击就能用）

```bash
npm run build:single   # 产物 dist-single/DevToolbox.html，目录下不留其他文件
npm run zip:single     # 独立执行即可，重新构建并校验 DevToolbox-offline.zip，输出 SHA-256
```

把这个 HTML 拷到内网共享目录、NAS 或 U 盘，双击即可打开；要经过网盘 / IM / 邮件传输就先 zip，压缩率随内置资源变化。`vite.config.single.ts` 关掉代码分割（`inlineDynamicImports`）、`base` 改为相对路径、字体与图片全部转 data URI；`scripts/inline-single.ts` 再把唯一的一个 JS 与 CSS 写进 HTML，并清掉目录里的其余中间产物。

离线包会合并各工具的依赖、字体、图像与 AVIF 编码 WASM，体积随内置资源更新而变化；可用 `npm run zip:single` 压缩后分发。新增的图片转换、配色、繁简与拼音、Favicon 和二维码工具均可在本地使用。手写字体替换目前仅在网站构建提供本地英文 OCR，单文件版会禁用 OCR 按钮；照片叠加不受影响。

不能直接把 `dist/` 拷进去双击：`file://` 下浏览器以 `origin=null` 拒绝加载外链 `<script type="module">`，也不允许 `new Worker('file://…')`。因此正则匹配与代码生成两个 Worker 改用 `?worker&inline` 打包成 blob 线程，入口在 `file://` 下自动切换 `HashRouter`（深链形如 `DevToolbox.html#/tools/json-formatter`）。

- Chrome / Edge 实测 `file://` 属于安全上下文（`isSecureContext=true`），摄像头、剪贴板、localStorage 均可用；Safari 对 `file://` 调用摄像头可能直接拒绝，要扫码请改用上面 HTTPS 部署的地址。
- 依赖同源信令的「局域网互传 / 一次扫码配对」在离线包里不可用（没有服务器，会自动回退为双向离线配对）；二维码离线传输与其余纯前端工具不受影响。

## 浏览器兼容性

- Chrome / Edge / Safari / Firefox 最近两个大版本。
- 依赖 Web Crypto 的工具（SHA、AES）需要 HTTPS 或 localhost 安全上下文。
- 双语切换为纯客户端行为，URL 不变；`document.title` 与 `<html lang>` 随语言同步。工具内示例数据与部分标签（如检索用中文关键词）保持中文。
- 图片压缩 / 转换依赖 Canvas 与 `createImageBitmap`，不支持时会自动回退或给出提示。
- 移动端布局优化为单列与编辑 / 预览切换。

## 已知限制

- 环境评分描述浏览器公开信号，不预测封禁。WebRTC 仅比较用户提供的同协议出口地址；无自有 DNS 探测域名时只提供 DoH 连通性诊断，无法据此证明 DNS 泄露。
- TIFF 输出为无压缩 RGBA，需下载后用支持 TIFF 的软件查看；ICO 输入限 PNG 内嵌式。
- 繁简与拼音字典在构建时按需裁剪并无损压缩，`npm run check:text-budget` 检查 800 KB 的 B4 预算和压缩后官方 golden 用例。

- 在线查询类网络工具依赖第三方公开 API 与 CORS 代理，可用性与速率受上游影响，页面内已标注；路由追踪、SSL 套件检测、证书链查询、网页截图等需要服务端能力，不在纯前端范围内。
- 文件传输工具箱的局域网页签要求两台设备在同一 Wi-Fi / 局域网（仅 host 候选，不穿 NAT），配对信息一次性有效；断线后未完成的文件需重新发送，不支持续传。
- 一次扫码配对需要 `npm run start:lan` / `npm run dev:lan` 提供同源内网信令；纯静态托管会自动回退为交换回执的离线配对。配对链接一次性有效，房间 5 分钟过期。
- 本地统计为设备维度，不做跨设备汇总。

## 文档

- [产品需求文档（合并版）](./docs/prd.md)

## 许可

本项目基于 [MIT License](./LICENSE) 开源。

### 本地 API 工作台

API 工作台是纯本地实现：REST、GraphQL、WebSocket、SSE、Socket.IO、MQTT、集合运行器、脚本和测试都在浏览器里跑，无需账号、后端、数据库或邮件服务，也不依赖任何 Hoppscotch 服务或官方前端。集合、环境与历史只存在本机浏览器，直接 `npm run dev` 即可使用。

curl 转代码已合并到 API 工作台，旧地址自动跳转。

### 原生白板与 PDF 工作区

- `/tools/whiteboard`：完整白板库与编辑器，模板、便签、连接线、表格、思维导图、任务、评论、版本恢复及多格式导出。
- `/tools/pdf-toolkit`：完整 PDF 编辑器，正文与图片编辑、批注、表单、签名、OCR、脱敏、保护、页面整理、比较和导出。

两套工作区的源码位于 `src/native-workspaces/`，在当前路由中直接运行原生 DOM。
白板保存在当前浏览器，PDF 编辑后可下载到本地。
页面内部离开再返回会保留未保存文档；刷新或关闭前请保存或下载 PDF。
白板会在 IndexedDB 自动保存。

`npm run dev` 和常规构建会自动准备本地字体、PDF.js 解码器、OCR Worker 与英文模型，部署无需访问原始 everything 目录。
完整工作区以 HTTP 网站构建为验收目标；单 HTML 离线包的资源内联尚未适配。
引入的两个工作区使用 AGPL-3.0-only，详见 [第三方源码声明](THIRD_PARTY_NOTICES.md)，其许可不由根 MIT 文本替代。

白板和 PDF 工作区支持中文 / English，跟随工具箱语言设置，也可使用工作区顶部的语言菜单切换。界面翻译覆盖菜单、工具栏、提示和动态弹窗，不翻译用户的文档内容。

小人举牌：访问 `/tools/hold-up-sign`，输入文字即可生成斜向小人队列，支持随机造型、换行、透明背景及 PNG 下载。

LaTeX 公式编辑器：访问 `/tools/latex-editor`，可编辑和预览公式、插入数学符号、导出图片与 Word 公式、转换代码。
