# Navs 修改记录

> 按时间正序记录，自项目第一次修改（`a622d19`，2026-03-15）起至本次依赖清理（2026-12-24）。
> 依据 Git 提交历史（共 145 次提交，`a622d19` → `eff3609`）与工作日志整理；括号内为对应提交短哈希。
> 项目名称沿革：YuNest（2026-03 ～ 2026-10）→ Navs（2026-10 起）。

---

## 2026-03-15 ～ 2026-03-21　项目初始化与云同步奠基（YuNest）

### 2026-03-15
- **首次提交**，建立 YuNest 个人导航主页基础工程：`a622d19`
  - 技术栈：React + TypeScript + Vite + Tailwind CSS，HashRouter 路由。
  - 初始文件：`src/App.tsx`、`src/context/DataContext.tsx`（localStorage 持久化 + 密码认证）、`src/pages/Home.tsx`、后台管理页（`AdminLayout`、`Backup`、`Bookmarks`、`Settings`、`Wallpaper`）、`src/index.css`（毛玻璃风格）、`vite.config.ts`、`tsconfig.json`、`.env.example`、`.gitignore`、`metadata.json`、`README.md`、`package.json`。
  - 附截图 `screenshots/Home.png`、`screenshots/set1.png`。
- 更新 README 截图路径并替换首页截图（`Home.png` → `homepage.png`）：`21cbc4e`

### 2026-03-16
- 新增 `yunest_data.json` 数据快照（云端同步数据源）：`8e9a610`
- **新增基于 GitHub 仓库的云端数据同步**：`f7d16f2`
  - `DataContext` 接入 Token / 仓库配置、推拉同步；`Backup.tsx` 增加云端同步操作区；更新 README 与依赖。
- 合并远端 `main` 分支：`9c276ee`

### 2026-03-17
- 优化 UI 设计并增强数据同步功能；移除仓库根目录临时 `yunest_data.json`，新增 `public/favicon.svg`，调整首页、备份页、壁纸页与样式：`55716e0`
- `DataContext`：确保 `data` 分支存在后再执行同步：`7483d82`
- **书签分组布局与可见性控制**：`d6e7c9b`
  - 首页支持分组展示与隐藏分组；后台支持分组布局、可见性编辑；README 同步更新。
- **新增 GitHub 自动同步支持**（`.env.example` 增加配置说明）：`2c88147`
- 更新 README 数据同步机制说明：`23db653`

### 2026-03-19
- 修复：GitHub 同步分支由 `data` 改为 `main`：`8e76839`
- 云端数据快照同步 3 次：`3cf70b5`、`4641a1f`、`e1c0da8`、`e035a84`
- **书签支持内外网双地址（内网地址）并优化图标加载**：`5ea622f`
  - 首页右键可切换访问链路；后台书签表单新增内网地址字段。
- 合并 `YuNest-Data` 远端分支：`8d2668b`

### 2026-03-20
- 切换 favicon 服务、更新 GitHub 同步分支，移除根目录 `yunest_data.json`：`6a756c2`
- 合并 `YuNest-Data` 远端分支：`46811bb`
- `DataContext`：新增从主分支回退拉取数据的逻辑：`e589478`
- 优化背景加载体验与认证密码输入：`245d3dc`

### 2026-03-21
- 文档：优化部署指南与 Cloudflare 同步说明：`6cb4dc6`；补充 GitHub 环境变量说明：`c4a84ba`
- 文档：README 中英双语化，新增 `README.zh.md`：`df9adc3`；精简准备条件与部署章节：`3307ab7`
- 更新默认书签与分类：`7206e33`；默认壁纸改为固定图片：`1822139`
- **重构核心应用结构**：`3902aae`
  - 补充 GPL-3.0 `LICENSE`；新增中英国际化 `src/i18n/translations.ts`；新增后台「关于与反馈」页 `Feedback.tsx`；重构首页、后台布局、备份、书签、设置、壁纸页。

---

## 2026-04-30 ～ 2026-05-05　状态管理完善与版本迭代（v1.1.0 ～ v1.4.0）

### 2026-04-30
- 完善 `DataContext` 状态管理，补全基础页面与本地化结构，替换完整 GPL-3.0 协议文本：`b186c93`
- 版本号 1.0.0 → 1.1.0：`746d98a`

### 2026-05-01
- `.gitignore` 增加 `.vitepress/`：`622c547`
- README 增加官网链接并更新技术栈版本：`88ccbc6`
- 清理 `package-lock.json` 中过期包，移除 `public/_redirects`：`166acb8`

### 2026-05-02
- 首页 UI：实时时钟、搜索、书签管理与后台认证面板优化：`39a5cd3`

### 2026-05-04
- 设置页个性化配置与确认弹窗相关调整：`665da1e`
- **升级 v1.3.0**：自动同步、favicon 修复与 UI 优化；新增 `src/components/ConfirmModal.tsx`：`6351a90`
- 建立 `public/data/default_data.json` 默认数据文件，精简 `DataContext`：`6d0e9a4`
- 版本 1.3.0 → 1.3.1：`dcac1dc`

### 2026-05-05
- **LocalStorage 持久化与 GitHub 同步架构**：`ff01695`
  - 新增 `scripts/fetch-default-data.ts`（构建前从 GitHub 拉取默认数据到 `public/data/default_data.json`）；`prebuild` 脚本接入 `tsx`。
- 版本 1.3.1 → 1.4.0：`94eba85`
- 新增反馈页，开启 `resolveJsonModule`：`bbed20c`

---

## 2026-06-29 ～ 2026-07-10　玻璃拟态 UI、小组件系统与搜索（v1.5.0）

### 2026-06-29
- 版本 1.5.0：首页、后台书签视图与 i18n 支持：`2ac3ce8`
- **玻璃拟态首页与小组件渲染系统**：`d9cb514`
  - 新增 `ClockWidget`、`SearchWidget`、`WeatherWidget`、`WidgetRenderer`；设置页增加小组件配置；`index.css` 增加玻璃风格样式。
- 完善全局 `DataContext` 与 `WidgetRenderer`，支持持久化状态与动态小组件管理：`081aec6`
- 补充默认设置、分类与小组件配置：`eb1a687`

### 2026-07-06
- 设置页支持主题定制与小组件管理：`a6f4c72`

### 2026-07-10
- 新增 `SearchWidget`：多搜索引擎切换与弹窗界面：`f3f7f7f`
- 恢复首页基于搜索组件的书签实时过滤：`1037cf5`

---

## 2026-08-27 ～ 2026-09-07　边缘代理同步与图标加载优化

### 2026-08-27
- 后台书签管理支持拖拽排序：`374d9b0`
- 首页、后台布局、反馈模块与国际化配置重构：`2c7ba03`

### 2026-08-28
- **边缘代理同步架构**：`75290c1`
  - 新增 `server/syncCore.ts`、`api/sync.ts`（Vercel）、`functions/api/sync.ts`（Cloudflare Pages）、`vite.config.ts` 本地 `/api/sync` 中间件，实现 GitHub Token 服务端机密隔离；更新 `.env.example` 与中英 README。
- 优化环境变量、备份页与构建前同步脚本：`685ae73`

### 2026-08-29
- 搜索组件图标、备份页与壁纸页改造：`3f637d5`
- 默认管理密码改为 `admin1234`，完善环境变量文档：`2c3a6b0`
- `syncCore` 数据持久化与备份页增强：`f1d9438`
- 首页仪表盘与后台书签管理优化：`76f5d25`、`bec3d71`

### 2026-09-01
- 重写 `SearchWidget`（全局书签检索）并补充多语言词条：`5348ba7`

### 2026-09-07（图标加载专项）
- 新增 Cloudflare Pages 图标代理 `functions/api/icon-proxy.ts`，解决弱网下 favicon 加载慢/失败：`5bfdd53`、`8ccbc87`、`835e221`
- 移除 `lru-cache`（不兼容 Node.js），改用 Cloudflare Cache API；统一图标加载失败兜底：`43d41b3`
- 新增 `src/lib/favicon.ts` 统一图标加载方案：`de05f6f`
- 新增 `src/components/FaviconImg.tsx`，解决图标加载速度问题：`c47910a`

---

## 2026-10-11 ～ 2026-10-27　Iconify 支持与项目更名 Navs

### 2026-10-11
- 更新 `index.html` 描述与标题、`package.json` 描述改为 Passage：`bde2d76`、`db00c42`
- 新增 Iconify 图标名识别与 URL 生成函数，`FaviconImg` 格式修正：`1464f68`、`0d007db`、`11d7fce`
- 后台书签表单支持 Iconify 图标输入与重构：`cb6dc4e`、`161d86c`

### 2026-10-12
- 首页大幅重构：图标、布局、侧栏移动端支持、响应式类名、书签卡片高度调优（90px → 70px → 80px）、博客与 GitHub 链接更新：`c326a04`、`a59f6c7`、`848523e`、`28dcb35`、`928057a`、`1b02c0c`、`2b9abe2`、`1f1e136`、`54c1deb`、`e2f8fcf`、`3f046c3`
- **更名**：README 中 YuNest → Navs，删除旧 README/截图并新建 Navs README、替换首页截图：`73dce4f`、`91ed6c1`、`72638a7`、`526f910`、`7c1ab09`、`e2e2359`、`f9466eb`、`0e2a8f2`、`59465bc`

### 2026-10-13
- 首页、后台导航、设置页、CSS 与国际化文案持续重构：`ec08a00`、`7eb4950`、`0812577`、`8023d6c`、`fdc100a`、`412a6d0`、`f2077be`、`875876f`、`d2bb718`
- 反馈页与国际化中的项目署名更新为 Navs：`28ff81f`、`52428f7`、`c570e34`
- `package.json` 名称与版本规范化为 `navs` / `1.0.0`：`05884bf`、`542883f`

### 2026-10-14
- 后台分类标签横向滚动、管理区自定义滚动条：`a804f27`、`00d3f91`、`1525f42`、`c1601e8`
- `DataContext` 新增 `moveBookmark`（书签跨分类移动）：`09d6577`
- 书签管理、首页与词条更新：`cace726`、`3ba848a`、`d43592f`、`554aa43`

### 2026-10-15 ～ 2026-10-17
- 图标盒与图标尺寸微调：`fc3a3e5`
- 项目引用由 YuNest 统一改为 Navs，反馈页链接修正：`5b767e9`、`cfef9f4`
- 书签管理布局与样式重构：`2e171df`

### 2026-10-19 ～ 2026-10-20
- 路由 `defaultView` 参数、`DataContext` 属性补充、后台分类管理入口：`31f23b3`、`403232b`、`272d75d`、`a2958a0`、`552816b`
- **书签管理页大幅重写**：恢复拖拽排序、去掉复选框、表单双列布局（提交信息为占位文本）：`c4a9147`
- README 精简：`67ed0fa`

### 2026-10-26 ～ 2026-10-27
- 首页 UI 改进与路由注释更新：`b52a8a0`、`3d4ad8b`、`ea7c45e`

---

## 2026-11-14 ～ 2026-11-21　图标选择器、设置页拆分、天气组件与实时预览

### 2026-11-14（首页美化与 Iconify 接入）
- 首页静态壁纸（移除晃动动画）、顶部实时过滤搜索栏、分组标题徽章与橙色强调条、右上角悬浮设置按钮；第二轮按反馈移除顶部搜索栏与悬浮按钮，改为分类图标支持 emoji 并调校玻璃透明度：`27de5df`
- **接入 Iconify 图标集**：新增依赖 `@iconify/react`；新增 `src/lib/icon.ts`、`src/components/IconPicker.tsx`（emoji 快捷 + Iconify 在线搜索）；首页与后台支持 Iconify 图标渲染：`27de5df`
- **后台设置页拆分**：`Settings.tsx` 改为基本设置，新增 `Personalization.tsx`（壁纸/玻璃/遮罩/卡片尺寸/小组件），`/admin/wallpaper` 重定向兼容，删除 `Wallpaper.tsx`；重置逻辑按域隔离：`ca20e0c`
- **新增右上角天气组件**：数据模型增加天气字段，重写 `WeatherWidget`（Open-Meteo 免密钥、WMO 中文映射、30 分钟自动刷新、透明/玻璃两种模式），个性化页增加天气配置区：`10d4484`

### 2026-11-15（天气稳定性 + 手机端折叠 + 后台设置）
- 修复天气获取失败：改为三源并行竞速（同源 `/api/weather` → wttr.in 直连 → Open-Meteo 兜底），新增 `src/lib/weather.ts`（中文天气映射、内置城市表、localStorage 1 小时缓存）、`functions/api/weather.ts` 与 `vite.config.ts` 同源天气代理：`4ecdb0b`
- 手机端天气折叠为 44px 圆形按钮，桌面端滚动后自动收起防遮挡，后台小组件归类整合：`4ecdb0b`、`220e895`

### 2026-11-16
- **后台「个性化设置」新增前台实时预览窗口**：`6495fd2`
  - 新增 `src/components/HomePreview.tsx`，同源 iframe `?preview=1` + `postMessage` 握手协议（`NAVS_PREVIEW_READY` / `NAVS_PREVIEW_SETTINGS`），支持桌面/手机视图切换与等比缩放；`DataContext` 增加 `previewOverride` 不写 localStorage。

### 2026-11-18
- 首页、设置页、预览与小组件交互细节调整，补充国际化词条：`dd0e76b`

### 2026-11-19（个性化页多轮重构）
- 预览固定到右侧（`sticky`），个性化页改两列布局，移除个性化页 `main` 的 `overflow-auto`：`dc46795`
- 顶部标签切换（壁纸与背景 / 外观设置 / 小组件设置）：`dc46795`
- 按参考图重构为一体化大卡片，保存/重置移动至标题行，移动端专用底部操作栏：`dc46795`
- 小组件取消点阵画布与编辑弹窗，改为每行下拉框设置，移除画布预览逻辑：`dc46795`
- 独立天气设置合并进小组件列表紧凑行：`dc46795`

### 2026-11-21
- 首页侧边栏分类点击由过滤改为平滑滚动定位，所有分类始终全部展示：`6f310e0`

---

## 2026-11-30 ～ 2026-12-01　分页与紧凑布局

- 后台书签管理支持用户自定义每页显示数量：`3c29270`
- 首页新增紧凑宫格布局，后台书签管理配套调整；补充 EdgeOne 部署推荐文档：`b425f7e`

---

## 2026-12-10　首页分组快捷管理与玻璃一体化布局

- **首页分组右键快捷管理链接**：`b7758af`
  - 管理员登录后右键分组（移动端长按 550ms）可「快速添加链接」「删除链接」；书签卡片右键新增「删除此链接」；新增 `ConfirmModal` 二次确认与中英国际化词条。
  - 修正「留空自动抓取」提示位置，新增「图标（可选）」输入框。
- 默认站点名由 YuNest 改为 Navs（默认数据与首页兜底文案）：`b7758af`
- 首页玻璃一体化：新增 `.glass-shell`，侧边栏与主内容共用同一块毛玻璃；修复右侧毛玻璃不到边（100vw/100vh + 防横向溢出）：`b7758af`

---

## 2026-12-16　后台侧边栏固定与菜单垂直居中

- 首次尝试修复侧边栏随滚动移动（去掉 `lg:sticky` 改 `fixed`，主区加 `lg:ml-64`）：`6f89f75`
- 用户反馈未解决，返工为视口锁定外壳 `flex h-screen overflow-hidden` + 侧边栏桌面端回归 flex 流 + `main` 作为唯一滚动容器；菜单文字垂直居中；新增临时验证脚本 `_shot.mjs`：`4137999`

---

## 2026-12-23　分类书签合并与双向自动同步

- **后台分类管理与书签管理合并为「分类书签管理」**：`5719800`
  - `Bookmarks.tsx` 重写为分类折叠视图；分类用 motion 拖拽排序，书签用 HTML5 拖拽支持同分类排序与跨分类移动（含蓝色插入线、上移/下移按钮）；搜索同时过滤分类与书签并自动展开命中项；导航合并，`/admin/bookmarks` 重定向兼容旧链接。
- 后台导航栏文字垂直居中：`5719800`
- 合并远端 `main` 分支：`0bfd102`
- **修复 GitHub 自动同步不生效（改为双向自动同步）**：`eff3609`
  - 统一 `getAuthPassword()` / `mergeRemoteState()` / `pushState()`；新增自动推送（状态变更后防抖 1200ms，失败 30s 内不重试）与自动拉取（60s 定时 + 页面可见时，本地有未推送改动不覆盖）；`Backup.tsx` 展示自动同步状态；国际化文案更新为双向。

---

## 2026-12-24　依赖清理（本次修改）

- 移除无用依赖：`autoprefixer`（Tailwind v4 由 `@tailwindcss/vite` 内置 Lightning CSS 处理，无需 PostCSS 自动前缀）、`clsx`、`tailwind-merge`（仅被未使用的 `src/lib/utils.ts` 引用）。
- 消除 `vite` 在 `dependencies` 与 `devDependencies` 中的重复声明，将构建期依赖 `@tailwindcss/vite`、`@vitejs/plugin-react`、`vite` 统一归入 `devDependencies`。
- 删除不再需要的临时验证脚本 `_shot.mjs`（依赖未声明的 `puppeteer-core` 与硬编码本机 Chrome 路径）及死代码 `src/lib/utils.ts`。
- 重新执行 `npm install` 同步 `package-lock.json`（移除 5 个包），`npm run build` 通过且产物哈希与清理前完全一致；`npm run lint` 仅剩原有 `functions/api/sync.ts` 的 `PagesFunction` 类型报错。

### 最终依赖清单

| 类型 | 依赖 | 用途 |
| --- | --- | --- |
| dependencies | `@iconify/react` | Iconify 在线图标渲染（`IconPicker`、`Home`） |
| dependencies | `lucide-react` | 界面图标集 |
| dependencies | `motion` | 书签/分类拖拽排序（`motion/react`） |
| dependencies | `react` / `react-dom` | React 运行时 |
| dependencies | `react-router-dom` | HashRouter 路由 |
| devDependencies | `@tailwindcss/vite` / `tailwindcss` | Tailwind CSS v4 构建 |
| devDependencies | `@vitejs/plugin-react` | React 插件 |
| devDependencies | `vite` | 构建工具与本地开发代理 |
| devDependencies | `@types/node` | Node 类型（`vite.config.ts`、构建脚本） |
| devDependencies | `tsx` | 执行 `prebuild` 数据同步脚本 |
| devDependencies | `typescript` | 类型检查（`npm run lint`） |
