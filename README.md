<!--
  README refresh: project overview, quick links, feature tour, setup and architecture.
-->

<div align="center">

  <img src="icons/app-192.png" alt="GitHub Trending logo" width="96" height="96">

  # GitHub Trending 每日归档

  **把每日热门仓库变成可搜索、可回顾、可理解的开源项目档案。**

  <p>
    <a href="https://offddo.github.io/github-trending/"><strong>🚀 打开在线网站</strong></a>
    ·
    <a href="#-功能特性">功能介绍</a>
    ·
    <a href="#-快速开始">快速开始</a>
    ·
    <a href="#-ai-功能配置可选">AI 配置</a>
  </p>

  <p>
    <a href="https://github.com/offddo/github-trending/stargazers"><img src="https://img.shields.io/github/stars/offddo/github-trending?style=flat-square&logo=github&label=Stars" alt="GitHub stars"></a>
    <a href="https://github.com/offddo/github-trending/network/members"><img src="https://img.shields.io/github/forks/offddo/github-trending?style=flat-square&logo=github&label=Forks" alt="GitHub forks"></a>
    <a href="https://github.com/offddo/github-trending/actions/workflows/sync-upstream.yml"><img src="https://img.shields.io/github/actions/workflow/status/offddo/github-trending/sync-upstream.yml?branch=master&style=flat-square&label=Archive%20Sync" alt="Archive sync status"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/offddo/github-trending?style=flat-square&label=License" alt="MIT license"></a>
    <img src="https://img.shields.io/badge/platform-Web%20%7C%20PWA-2563eb?style=flat-square" alt="Web and PWA">
  </p>

  <sub>每日归档 · 历史浏览 · GitHub 全网搜索 · AI 中文总结</sub>

</div>

---

## 📖 项目简介

GitHub Trending 每日归档是一个轻量级的开源项目浏览器。它整理 GitHub 每日热门仓库数据，并提供网页端历史浏览、关键词筛选、GitHub 全网仓库搜索和可选的 AI 中文总结。

无需安装桌面软件，打开网页即可使用；也可以将网站添加到手机或平板主屏幕，以 PWA 应用方式运行。

> **在线体验：** [https://offddo.github.io/github-trending/](https://offddo.github.io/github-trending/)

## ✨ 功能特性

| 功能 | 说明 |
| --- | --- |
| 📅 **每日历史归档** | 默认显示北京时间昨天的榜单，可按日期跳转或打开最新归档 |
| 🔎 **归档内容筛选** | 按语言和多个关键词筛选，同名仓库去重。两天数据来源一致时，可只看较前一天新增的仓库 |
| 🔖 **稍后读** | 点击书签保存在当前浏览器，清除站点数据会移除记录 |
| 🌐 **GitHub 全网搜索** | 提供电力电子、控制系统、仿真等专题入口，可按语言、创建/更新时间和最低 Star 数筛选 |
| ⭐ **仓库数据** | 展示 Star、Fork、主要语言和最近更新时间等信息 |
| 🤖 **AI 中文总结** | 为单个项目或搜索结果生成中文摘要，帮助快速理解项目用途和特点 |
| 📱 **PWA 支持** | 可安装到手机、平板或桌面，支持独立窗口体验 |
| 🌙 **明暗主题** | 跟随设备的浅色/深色外观偏好 |
| 🔄 **自动同步** | GitHub Actions 定时从上游同步归档数据，无需本地电脑运行 |

## 🚀 快速开始

### 在线使用

直接打开：

**[https://offddo.github.io/github-trending/](https://offddo.github.io/github-trending/)**

1. 在「每日榜单」中选择日期，浏览当天收录的仓库。
2. 使用顶部搜索框筛选仓库名称、描述或语言。
3. 切换到「全网搜索」，输入关键词并设置筛选条件。
4. 点击项目卡片中的「AI 中文总结」，查看项目摘要。

### 安装到手机或平板

使用支持 PWA 的浏览器打开在线网站，在浏览器菜单中选择「安装应用」或「添加到主屏幕」。不同浏览器显示的入口名称可能不同。

## 🤖 AI 功能配置（可选）

默认代理为 `https://github-trending.offddo.workers.dev`。由 `offddo/github-trending` 的 `master` 分支部署 Worker，两个页面在同一浏览器、同一来源和相同代理地址下共享最长 8 小时的验证会话。切换地址时不转发已有会话。旧版单次验证请求仍可使用。

- `GET /health` 仅显示部署版本、模型名与配置是否齐备，不调用模型，不代表密钥、余额或 Turnstile 验证已通过。
- `POST /session` 校验 Turnstile，随后用会话调用摘要接口。服务端使用 `deepseek-flash` 非思考模式。页面“测试连接”会实际调用一次 AI。
- 运行 `node tests/ai-session.mjs` 离线测试新旧请求兼容和会话复用，无需密钥。修改共享客户端和 Worker 时，请同步两仓库的对应文件。

AI 功能通过 **Cloudflare Worker + DeepSeek API** 提供。普通归档浏览和关键词筛选不需要配置 AI。

首次使用 AI 时：

1. 部署自己的 Cloudflare Worker 代理。
2. 在 Worker 的 Runtime Variables and Secrets 中配置以下 Secret：
   - `DEEPSEEK_API_KEY`
   - `TURNSTILE_SECRET`
3. 配置 Rate Limiter binding，变量名为 `AI_RATE_LIMITER`。
4. 在 Cloudflare Turnstile 中添加网站域名，并将 Site Key 配置到前端。
5. 打开网站的「AI 设置」，填入 Worker 的公开访问地址，保存并测试连接。
6. 点击 AI 中文总结时优先复用会话。需要交互时按提示操作，验证通过后自动继续。单个仓库的摘要缓存在本机。

**安全说明：**
- DeepSeek API Key 和 Turnstile Secret 只应保存在 Cloudflare Worker Secrets 中。
- 不要将任何 Secret、API Token 或私密密钥写入前端代码、README 或公开仓库。
- Worker 校验请求来源和 Turnstile 验证结果，并通过 Rate Limiter 限制请求频率。
- GitHub 全网搜索使用 GitHub Repository Search API，未登录请求可能受到 GitHub API 速率限制。

## 🧩 项目结构

```text
.
├── .github/
│   └── workflows/
│       └── sync-upstream.yml  # 定时同步上游归档
├── icons/                     # PWA 应用图标
├── 2026-*.md                  # 最新年份的每日归档
├── 2025/                      # 历史年份归档
├── index.html                 # 页面结构
├── trending.css               # 自适应布局和浅色、深色主题
├── trending.js                # 归档、搜索、稍后读与 AI 摘要
├── manifest.json              # PWA 应用配置
├── sw.js                      # Service Worker 与缓存策略
├── worker.js                  # Cloudflare AI 代理 Worker
├── wrangler.toml              # Worker 部署配置
└── README.md
```

## ⚙️ 数据同步机制

本项目基于 [bonfy/github-trending](https://github.com/bonfy/github-trending) 的每日归档数据。

GitHub Actions 按计划自动运行：

- **执行时间：** 计划于每天 UTC 00:00（北京时间 08:00）运行，实际启动时间取决于 Actions 调度。
- **数据来源：** 上游仓库 `bonfy/github-trending`。
- **同步范围：** 每日 Markdown 归档文件及年份目录。
- **同步策略：** 只更新归档数据，保留本项目自定义的网站、Worker 和配置文件。

若本站暂时没有对应日期的数据，浏览器会尝试从上游读取同一天的公开 Markdown。此时页面会提示来源，临时读取不会回写仓库。新增标记只表示前一天的榜单没有收录该仓库，与仓库创建时间及 Star 增长无关。

也可以在仓库的 **Actions → Sync archive data from upstream → Run workflow** 中手动触发同步。

## 🏗️ 工作原理

```mermaid
flowchart TD
    A[上游 bonfy/github-trending] -->|每日归档 Markdown| B[GitHub Actions]
    B --> C[本仓库 master 分支]
    C --> D[GitHub Pages 网站]
    D --> E[浏览归档 / 本地筛选]
    D --> F[GitHub Repository Search API]
    D --> G[Cloudflare Worker]
    G --> H[Turnstile 安全验证]
    G --> I[DeepSeek API]
    I --> J[AI 中文总结]
```

## 🛠️ 本地运行

本项目是静态网页，可直接使用本地静态服务器预览。克隆仓库后，在项目目录启动任意静态文件服务器，并访问其本地地址即可。

```bash
git clone https://github.com/offddo/github-trending.git
cd github-trending
python -m http.server 8000
```

然后打开 [http://localhost:8000](http://localhost:8000)。

> AI 功能需要单独部署并配置 Cloudflare Worker；仅运行静态网页不会自动提供 AI 服务。

## 🙌 致谢

- [bonfy/github-trending](https://github.com/bonfy/github-trending)：每日 GitHub Trending 数据归档的上游项目。
- [DeepSeek](https://www.deepseek.com/)：提供 AI 总结能力。
- [Cloudflare Workers](https://workers.cloudflare.com/) 与 [Turnstile](https://www.cloudflare.com/products/turnstile/)：提供 AI 请求代理与人机验证基础设施。

## 📄 License

本项目采用 [MIT License](LICENSE)。上游数据与原始项目的版权及许可信息请同时遵循其原仓库说明。

---

<div align="center">

  **如果这个项目对你有帮助，欢迎点亮 ⭐ Star。**

  <a href="https://github.com/offddo/github-trending">GitHub Repository</a>
  ·
  <a href="https://offddo.github.io/github-trending/">Live Demo</a>

  <sub>Built for discovering and revisiting great open-source projects.</sub>

</div>
