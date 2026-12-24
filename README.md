# Navs - 个人导航中心

一个**无数据库、无需服务器**的纯静态私人导航主页：数据默认保存在浏览器本地，需要跨设备同步时通过边缘函数将 GitHub Token 留在服务端，兼顾美观、隐私与零运维。

## 👀 预览 (Preview)

- 🌐 **在线预览地址**：[https://navs.wgt.dpdns.org](https://navs.wgt.dpdns.org)

![Navs 首页预览](screenshots/preview.jpg)

## ✨ 特性 (Features)

- 🎨 **优雅的起始页设计**：毛玻璃（Glassmorphism）与弥散光风格，配合平滑的入场与悬浮微动效，适配桌面 / 平板 / 手机。
- 🖼️ **壁纸与背景管理**：支持纯色、固定静态图片、随机图片 API、本地图片上传四种模式；可独立开关玻璃拟态模糊与深色遮罩，并自由调节模糊度、遮罩透明度与前台卡片宽高。
- 🔍 **多引擎搜索 + 本地书签实时检索**：支持 Google / Bing / 百度切换；输入关键词时即时过滤本地书签，无需回车即可定位站点。
- 🔖 **灵活的书签管理与展示**：
  - 每个分组可独立选择 **展开卡片**（含描述与外链图标）或 **紧凑宫格**（类应用抽屉的高密度排列）。
  - 图标支持自动抓取站点 Favicon，也可手动填写图片 URL、使用 Lucide / Iconify 图标或 Emoji。
  - **内外网双地址**：可为站点同时配置默认地址与内网地址，在首页右键菜单一键切换访问链路，适合 NAS / HomeLab 用户。
  - 首页分组右键快捷管理：登录后可直接新增、删除书签或跳转后台编辑。
- 🕒 **首页小组件**：实时时钟与天气组件（支持中文地名或 `纬度,经度`），天气通过同源边缘代理 + 多数据源自动切换，解决直连超时问题。
- 🗂️ **易用的管理后台**：侧边栏固定不随滚动漂移，分类与书签管理合并为「分类书签管理」，支持增删改查、拖拽排序、双列编辑表单与自定义每页显示数量；另有备份导入导出、个性化设置和反馈页。
- 🔐 **首页级隐私保护**：分类可设为**隐藏分组**，单个书签可设为**私密链接**。未通过管理员认证时，这些内容**不会渲染到 DOM**，F12 查看源码也找不到标题与链接；后台入口受密码保护，密码可通过环境变量定制。
- 💾 **本地优先 + 跨设备双向同步**：
  - 默认存储于浏览器 `localStorage`，离线可用，支持 JSON 文件一键导入导出。
  - 通过边缘函数 `/api/sync` 代理读写 GitHub 仓库中的 `data/yunest_data.json`，**GitHub Token 仅作为服务端机密变量存储，不进入前端源码与网络请求**。
  - 任何设备输入管理密码登录后即可双向自动同步，无需在客户端填写 Token；推送前自动清洗数据中的 Token 字段。
  - 图标代理 `/api/icon-proxy` 多来源并行竞速并缓存 24h，减少图标空白与等待。

## 🛠️ 技术栈 (Tech Stack)

| 类别 | 技术 |
| --- | --- |
| 框架 | [React 19](https://react.dev/) |
| 语言 | [TypeScript](https://www.typescriptlang.org/) |
| 构建工具 | [Vite 6](https://vitejs.dev/) + [Tailwind CSS v4](https://tailwindcss.com/) |
| 路由 | [React Router v7](https://reactrouter.com/)（HashRouter，静态托管免重定向配置） |
| 图标 / 动效 | [Lucide React](https://lucide.dev/)、[Iconify](https://iconify.design/)、[Motion](https://motion.dev/) |
| 边缘函数 | Cloudflare Pages Functions / 腾讯云 EdgeOne Pages 函数（`functions/api/`） |

### 部署相关目录

```text
├── functions/api/          # 边缘函数：sync.ts（数据同步）、weather.ts（天气代理）、icon-proxy.ts（图标代理）
├── server/syncCore.ts      # 同步核心逻辑（本地 dev 与边缘函数共用）
├── scripts/                # prebuild：构建前从 GitHub 拉取云端数据写入 public/data/default_data.json
├── public/data/            # 首屏默认数据
├── screenshots/            # README 预览图
└── dist/                   # 构建产物（部署目录）
```

---

## 📋 准备工作 (Prerequisites)

如需启用跨设备云端同步，请先准备 GitHub 凭证（仅使用本地存储可跳过）：

1. **获取 GitHub Token**：前往 GitHub [Settings → Developer settings → Personal access tokens](https://github.com/settings/tokens)，生成 classic 或 fine-grained Token。
   - 权限（Scopes）：私有仓库勾选 **`repo`**，公开仓库勾选 **`public_repo`**。
2. **准备数据仓库**：格式为 `用户名/仓库名`（例如 `Smile-wa/Navs-data`）。
   - **隐私建议**：代码仓库可以公开，但建议单独创建一个 **Private 私有仓库**存放书签数据 `data/yunest_data.json`。
3. **设置管理密码**：将默认密码 `admin1234` 换成自己的强密码（对应环境变量 `ADMIN_PASSWORD`）。

---

## 🚀 部署与构建 (Deployment & Build)

### ☁️ 方案一：Cloudflare Pages（推荐）

免费、全球节点，自动识别 `functions/` 目录下的边缘函数。

1. **导入仓库**：登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，选择你的 GitHub 仓库。
2. **构建配置**：
   - **Framework preset**：`Vite`（或 `None`）
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
3. **配置机密环境变量**（**Settings → Environment Variables**，勾选 **Encrypt / Secret**）：

   | 变量名 | 说明 |
   | --- | --- |
   | `ADMIN_PASSWORD` | 管理后台认证密码；未设置时默认为 `admin1234` |
   | `GITHUB_TOKEN` | 上一步生成的 GitHub Token（服务端机密，前端不可见） |
   | `GITHUB_REPO` | 同步仓库名，格式 `用户名/仓库名` |

4. **排除数据提交引起的重复构建**（可选但推荐）：进入 **Settings → Builds & deployments → Build watch paths**，在 **Excluded paths** 中填入 `data/*` 并保存。这样书签同步推送到数据仓库时不会触发源站反复重建。
5. 点击 **Save and Deploy**。部署完成后，边缘函数会自动提供 `/api/sync`、`/api/weather`、`/api/icon-proxy`。

> 若配置了 `GITHUB_TOKEN` 与 `GITHUB_REPO`，`prebuild` 脚本会在构建前尝试从数据仓库拉取 `data/yunest_data.json` 生成 `public/data/default_data.json`，作为访客首屏的默认数据；拉取失败时自动沿用项目内置数据。

### ☁️ 方案二：腾讯云 EdgeOne Pages（国内访问友好）

适合主要面向国内网络环境，同样支持 `dist` 静态产物与边缘函数。

1. 登录 [腾讯云 EdgeOne Pages 控制台](https://console.cloud.tencent.com/edgeone/pages)，选择 **新建项目 → 导入 Git 仓库**。
2. **构建配置**：
   - **构建命令**：`npm run build`
   - **输出目录**：`dist`
3. **环境变量 / 机密变量**：添加 `ADMIN_PASSWORD`、`GITHUB_TOKEN`、`GITHUB_REPO`，并将 `GITHUB_TOKEN` 设为加密项（Encrypted / Secret）。
4. 确认边缘函数目录包含 `functions/api/`（项目已内置），点击部署即可。

> 各平台控制台入口与函数名可能随版本调整，具体以平台当前文档为准；只需保证构建产物为 `dist`、三个环境变量与 `functions/api/` 生效即可。

### 💻 方案三：本地开发与构建

适用于二次开发、局域网私有化运行，或先在本地验证功能。

1. **环境准备**：安装 [Node.js](https://nodejs.org/)（推荐 v18+）与 npm。
2. **克隆并安装依赖**：
   ```bash
   git clone https://github.com/Smile-wa/Navs.git
   cd Navs
   npm install
   ```
3. **配置环境变量**（可选）：复制根目录 `.env.example` 为 `.env`，按需填写：
   ```ini
   ADMIN_PASSWORD=admin1234
   GITHUB_TOKEN=ghp_你的_token
   GITHUB_REPO=你的用户名/你的数据仓库
   ```
   > `.env` 已被 `.gitignore` 忽略，不会上传到仓库。
4. **启动开发服务器**：
   ```bash
   npm run dev
   ```
   访问 `http://localhost:5173`。开发服务器已内置 `/api/sync` 与 `/api/weather` 中间件，本地即可调试云端同步与天气代理。
5. **本地构建与预览**：
   ```bash
   npm run build      # 自动先执行 prebuild，再输出纯静态文件到 dist/
   npm run preview    # 本地预览 dist/ 构建产物
   ```
   `dist/` 可直接交给任意静态文件服务器托管；如需跨设备同步，则需部署到支持边缘函数的平台（Cloudflare Pages / EdgeOne Pages）。

---

## 🔐 环境变量说明

| 变量 | 必填 | 作用 | 配置位置 |
| --- | --- | --- | --- |
| `ADMIN_PASSWORD` | 否 | 管理后台与 `/api/sync` 的认证口令，默认 `admin1234` | 平台 Secret / 本地 `.env` |
| `GITHUB_TOKEN` | 同步时必填 | 读写 GitHub 数据仓库的令牌，**仅服务端使用** | 平台 Secret / 本地 `.env` |
| `GITHUB_REPO` | 同步时必填 | 数据仓库 `用户名/仓库名` | 平台 Secret / 本地 `.env` |

> 安全提示：上线后请务必修改默认密码；`GITHUB_TOKEN` 只应配置在平台加密环境变量中，切勿写入前端代码或提交到仓库。

## 🛡️ 数据安全与权限设计

- **Token 零泄露**：Token 仅存于边缘函数服务端环境，浏览器仅凭管理密码请求 `/api/sync`，抓包与查看前端源码均无法获取。
- **敏感字段清洗**：推送到 GitHub 前自动清空数据中的 `githubToken` 字段。
- **本地优先**：即使离线或云端未配置，书签与设置仍安全保存在浏览器 `localStorage`，并支持 JSON 导入导出备份。

## 📄 开源协议与致谢

本项目基于 **GNU General Public License v3.0 (GPL-3.0)** 开源，详情见 [LICENSE](LICENSE)。你可以自由运行、研究、修改与分发，分发修改后的版本需同样采用 GPL-3.0。

本项目基于开源项目 [YuNest](https://github.com/YUME-0721/YuNest) 二次开发，感谢原作者的开源贡献。
