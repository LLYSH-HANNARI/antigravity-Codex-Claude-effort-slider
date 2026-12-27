# AGENTS.md — Antigravity Effort Slider 工程协作与按需索引指南

本文件为本仓库 AI Agent 与开发者的最高层级项目约定。正文采用**零行号漂移设计**：不在此处硬编码易过时的行号，所有精确行范围统一由本地动态索引生成器 `scripts/code-index.mjs` 实时维护。

---

## 1. 项目全景与架构边界

本项目是为 Google Antigravity（Desktop Electron 与 IDE Webview 双端）打造的推理等级滑条原生插件：

- **客户端主脚本**（`lib/client.js`）：零外部运行时依赖的单文件 UMD（约 1.2 万行），负责 7 语 i18n、连续物理滑条、Codex 星尘 / Claude 点阵 / Gemini「星穹」Canvas+SVG 渲染、右键设置面板、单一宿主桥接状态中心、React Fiber 深度桥接与拖动期零回流回正。
- **原生 Plugins Sidecar 面板**（`lib/sidecar-panel.html`）：嵌入 Antigravity 原生 Plugins 侧边栏的独立 HTML/JS 控制面板，与主窗口通过 `state.json` 双向热同步。
- **原生安装 / 更新 / Sidecar 引擎**（`installer/src/*.rs`）：零 Node.js 依赖的 Rust 单文件二进制 `ag-effort-slider`（Win32 GUI + CLI + Sidecar HTTP Server + Electron ASAR 重打包 + IDE 代理补丁 + GitHub Release 自更新）。
- **单页观星台演示生成器**（`preview/make-preview.mjs`）：将真实 `lib/client.js` 内联生成 `preview/panel.html` 与 `dist/index.html`。

---

## 2. 代码库按需索引与标准查找链路

### 2.1 动态索引产物约定（不上传 Git）

- 生成脚本：`scripts/code-index.mjs`（入库，零外部依赖）。
- 本地产物目录：`.code-index/`（**已列入 `.gitignore`，严禁强制提交至远程仓库**）：
  - `.code-index/index.md`：人类与 Agent 可直接速览的紧凑 Markdown 索引表（含全文件总览、`lib/client.js` 大区块地图、`loader.rs` 注入模板与路由表、各文件符号及测试编号范围）。
  - `.code-index/index.json`：含文件 `size` / `mtimeMs` / `sha1` 与精确 `startLine`–`endLine` 的结构化索引，供新鲜度比对与快速查询使用。
- 自动排除生成物与非代码目录：`preview/panel.html`、`dist/`、`installer/target/`、`docs/`、`video/`、`node_modules/`。

### 2.2 标准查找链路（所有 Agent 必须遵循）

**严禁对超长文件（`lib/client.js`、`test/client.test.mjs`、`preview/panel.html`）执行无目标全量读取。** 每次定位代码严格按以下 4 步推进：

1. **按任务映射定文件**：先查第 3 节「任务 → 核心模块索引表」锁定 1–3 个目标文件。
2. **用动态索引定精确行号**（查询前自动检测文件改动并即时刷新行号）：
   - 按符号 / 区块 / IPC 频道 / HTTP 路由 / 测试名精确检索：
     ```powershell
     node scripts/code-index.mjs --find <关键词>
     node scripts/code-index.mjs --find <关键词> --file client.js
     ```
   - 查看指定文件的完整大区块与行号范围：
     ```powershell
     node scripts/code-index.mjs --section client.js
     node scripts/code-index.mjs --section loader.rs
     ```
   - 或直接读取 `.code-index/index.md` 顶部的大区块总览（先确保索引已存在或跑过 `npm run index:sync`）。
3. **切片按需读取源码**：使用工具按索引返回的精确 `StartLine` / `EndLine` 区间读取目标代码，禁止整文件通读。
4. **改码后保鲜索引**：修改源码后运行 `npm run index:sync`（或直接运行 `npm test`，其已自动前置 `--sync`，无改动 <10ms 跳过，有改动 ~80ms 自动更新行号）。

### 2.3 索引工具命令速查

| 命令 | 行为 |
| --- | --- |
| `npm run index` | 强制全量重建 `.code-index/index.md` 与 `index.json` |
| `npm run index:sync` | 仅当源码增删改时刷新索引（未变动 <10ms 跳过） |
| `npm run index:check` | 校验索引是否过时（过时退出码 `1`，可用于排查） |
| `npm run index:watch` | 后台监听核心源码目录并自动防抖更新行号 |
| `node scripts/code-index.mjs --find <kw> [--file <subpath>] [--json]` | 查前自动保鲜并返回 `path:Lstart-Lend [kind] name` |
| `node scripts/code-index.mjs --section <file> [--json]` | 查前自动保鲜并列出目标文件的区块大纲 |

---

## 3. 任务 → 核心模块索引表

| 任务场景 | 主责文件 | 优先检索关键词 (`--find`) |
| --- | --- | --- |
| 滑条拖拽手感、1/3 迟滞棘轮、物理补间、刻度点 | `lib/client.js` | `mountCodexEffortSlider`, `detentTargetIndex`, `motionStep`, `endDrag` |
| Gemini 星穹画布、3 款高定按钮、明暗色盘、60fps 零空转 | `lib/client.js` | `GEMINI_PALETTES`, `createGeminiThumbController`, `createGeminiRailRenderer`, `paintGeminiFrame` |
| Claude Ultracode 点阵抖动特效与颜色 | `lib/client.js` | `paintDither`, `claudeIntensityFor`, `valueColorFor` |
| Antigravity 原生模型解析、Fiber 提取、Orchestrator 规划器 | `lib/client.js` | `readAntigravityFiberContext`, `resolveModelEffortProfile`, `resolveOrchestratorPlannerProfile`, `findOrchestratorPickerEffortSpan` |
| 拖动至 `Extra` 未松手期回显 `Extra High` 即时回正 | `lib/client.js` | `repairDecorationsWhileDragging`, `dragDecorTarget`, `isOwnCesNode`, `isOwnMutationRecord` |
| 底部触发按钮着色与宿主机深浅色主题联动 | `lib/client.js` | `syncTriggerColor`, `observeHostThemeChanges`, `surfaceIsDark`, `fastThemeAttrIsDark` |
| 右键 / 长按设置面板 `.ces-set` 定位、保活与事件护盾 | `lib/client.js` | `openSettingsPanel`, `installSettingsUi`, `onDocSettingsCaptureGuard`, `positionPanel` |
| 跨端热同步（单一桥接状态中心、聚焦/下拉主动对账、内存兜底） | `lib/client.js` | `getHostStateHub`, `resolveHostBridge`, `subscribeSharedIdeState`, `readSettings`, `installCodexEffortSlider` |
| Plugins Sidecar 面板 UI、轮询代际防竞态、本地 API | `lib/sidecar-panel.html`, `installer/src/sidecar.rs` | `pullState`, `pushSettings`, `stateMutationSeq`, `handle_client_stream` |
| Desktop `main.js` / `preload.js` 与 IDE `extension.js` 动态引导器 | `installer/src/loader.rs`, `installer/src/state.rs` | `LOADER_VERSION`, `broadcastToAllWindows`, `__agChannelSubscribers`, `ensureProxy`, `readStateFromDisk` |
| ASAR 解析重打包、多插件共存、延时换包、彻底卸载 | `installer/src/asar.rs`, `installer/src/patcher.rs`, `installer/src/paths.rs` | `repack_asar`, `install_all`, `uninstall_all`, `run_deferred_op` |
| GitHub Release 自更新、镜像前缀、SessionStart 钩子与通知 | `installer/src/updater.rs`, `installer/src/hook.rs`, `installer/src/notify.rs`, `scripts/generate-manifest.mjs` | `check_and_update`, `handle_session_start`, `send_system_notification` |
| 单页观星台演示主页与 GitHub Pages 产物 | `preview/make-preview.mjs` | `applyThemeClasses`, `openOrchSubmenu`, `startWishShower`, `pauseObservatoryLoop` |
| JS 回归测试 / Rust 引擎测试 / 索引解析器测试 | `test/client.test.mjs`, `installer/src/tests.rs`, `test/code-index.test.mjs` | `--section client.test.mjs`, `--section tests.rs` |

---

## 4. 关键安全与不变量避坑指针（六大红线）

### 红线 1：60fps 渲染与拖动热路径铁律
- **零回流 / 零 Fiber / 零存储读取**：星穹（`stepGeminiCanvas` / `paintGeminiFrame`）与 Claude 点阵 60fps 循环内，以及连续拖动 `pointermove` 期间，**严禁**调用 `getBoundingClientRect`、`offsetWidth`、`getComputedStyle`、`localStorage.getItem` 或遍历 React Fiber（受 `test/client.test.mjs` 第 13、15、29、31、33 组强断言保护）。
- **5 大零空转停帧边界**：停在首档 Low（`pos <= 0.001`）、`motion === "quick"`、页面隐藏 / 窗口失焦（`document.hidden` / `blur`）、切出星穹或单档锁定（`.is-locked`）、元素脱离文档或 `unmount()` 时，必须立即取消全部 `requestAnimationFrame` 实现 0 空转。
- **拖动期回正必须保持轻量**：`isSliderDragging === true` 时维持延迟完整 `scan()` 直到 `pointerup` 收口；宿主 React 异步回写（如将 `Extra` 回写为 `Extra High`）仅通过 `repairDecorationsWhileDragging` 对已缓存的目标 DOM 引用做 O(1) 零 Fiber、零回流纠正，且面板卸载（`unmountActiveSection`）与 `stop()` 时必须清空所有缓存 DOM/Fiber 引用防内存泄漏。

### 红线 2：跨端状态同步与 Loader 协议不变量
- **单一桥接状态中心**：主入口 `installCodexEffortSlider` 与右键面板 `openSettingsPanel` 必须共享 `getHostStateHub(win, bridge)`；`.ces-set` 关闭时**绝不可**解除底层 `bridge.onStateChanged` 订阅，也不得丢失主世界回调强引用。
- **双向防竞态**：客户端 `hostHub.pullState` 使用 `pullSeq`（`force: true` 发起新代际，实时推送递增代际以丢弃过期在途响应）；Sidecar `lib/sidecar-panel.html` 使用 `stateMutationSeq` + `activeMutations` 拦截陈旧 `pullState` 与乱序 POST；客户端拉取须保留 `boot`、`panel-open`、`window-focus`、`visibility-visible` 主动对账通道。
- **Loader 升级协议同步**：凡改动 Desktop `main.js` / `preload.js` 或 IDE `extension.js` 注入模板，**必须**同步递增 `installer/src/state.rs` 中的 `LOADER_VERSION` 并更新 Rust 对应测试。
  - Desktop `main.js` 广播必须去重覆盖 `webContents.getAllWebContents()`、`BrowserWindow.getAllWindows()` 及 `mainFrame.framesInSubtree` 子帧，并保持 `readStateFromDisk()` 瞬态读盘保护与 `mtimeMs:size:ctimeMs` 文件指纹。
  - Desktop `preload.js` 必须维持模块级共享 IPC 分发器（`__agChannelSubscribers`），禁止单个订阅者直接对 `ipcRenderer` 执行 `removeListener` 破坏共享通道。
  - 外观配置白名单（`geminiStyle` / `geminiThumb` / `motion` / `ticks`）必须在 `lib/client.js`、`lib/sidecar-panel.html`、`installer/src/state.rs`、`installer/src/loader.rs`（Desktop 与 IDE 两端）五处保持一致。

### 红线 3：多插件共存与严禁擅动本机环境
- **手术刀式补丁原则**：Desktop `app.asar` 与 IDE `extension.js` 可能共存第三方插件（如 `什亭之匣`、`对话头像` 等）。所有安装、修复与卸载仅允许精准替换本插件起止标记块，**严禁**整文件覆盖、**严禁**回滚或依赖历史 `.bak` 备份、**严禁**触碰其他插件的目录与附加条目。
- **开发期环境隔离红线**：除非用户明确要求，**严禁**在开发/排查过程中运行 `ag-effort-slider.exe install` / `uninstall` 或修改本机真实的 `~/.gemini/config/plugins/`、`app.asar`、`extension.js`。Rust 集成测试必须通过 `ENV_LOCK` + 临时目录环境变量（`AG_SLIDER_PLUGIN_ROOT`、`ANTIGRAVITY_ASAR_PATH`、`ANTIGRAVITY_IDE_PATH`）完全隔离。

### 红线 4：宿主 DOM / Fiber 隔离与事件护盾不变量
- **自身节点判定放行宿主档位节点**：`isOwnCesNode` 必须放行宿主挂载点与拆分节点（`trigger-effort`、`trigger-orch-name`、`trigger-orch-effort`、`orch-model-name`、`orch-effort`、`orch-picker-effort`），否则宿主 React 覆写文本会被误判为自身变更而漏拦截；`isOwnMutationRecord` 在 `childList` 的 `addedNodes` / `removedNodes` 均为空时必须返回 `false`。
- **内部写入必走 `runInternalMutation`**：所有主动修改宿主 DOM 的路径必须包裹在 `runInternalMutation` 中经 `drainObservers()` 排空变更记录，杜绝 MutationObserver 死循环自激。
- **`.ces-set` 捕获护盾不截断 `click`**：`window`/`document` 捕获级护盾（`onDocSettingsCaptureGuard`）仅拦截 `pointerdown`/`mousedown` 阻止宿主 Popover outside-press 误关模型菜单，**严禁**在捕获阶段拦截 `click`（会阻断按钮点击下发），且对 `<input>`/`<textarea>`/`contentEditable` 禁止 `preventDefault()` 以免无法聚焦。
- **无框选与 View Usage 防误触**：滑条根节点维持 `tabindex="-1"` 防止 Radix/Base UI FocusScope 打开菜单时框选抢焦点；模型菜单保留 `View Usage` 0.3s 停留展开延迟机制。

### 红线 5：Windows 平台与构建产物避坑
- **GUI 子系统 exe 的 stdout 捕获**：`installer/src/main.rs` 在 Windows 非测试编译下启用 `#![cfg_attr(all(windows, not(test)), windows_subsystem = "windows")]`，在 PowerShell 中直接调用可能捕获不到管道输出；排查 CLI 输出时请用 `cmd /c "\"<exe>\" status --json"`。
- **Windows 原子写盘与并发锁**：Rust 写 `state.json` 必须经 `STATE_IO_LOCK` 串行化并通过临时文件 + `MoveFileExW` 原子替换；JS 侧无 `localStorage` 或写盘抛错时由按 `window` 隔离的内存备份兜底。
- **禁止手改生成产物**：`preview/panel.html` 与 `dist/index.html` 均由 `npm run build:demo` 从 `preview/make-preview.mjs` + `lib/client.js` 生成，切勿直接编辑。
- **二进制内嵌同步**：`installer/src/patcher.rs` 通过 `include_str!` 在编译期打包 `lib/client.js`、`lib/sidecar-panel.html` 与 `assets/logo.svg`；改动前端源码后若要交付安装器，必须重新运行 `npm run build:installer`。

### 红线 6：版本号冻结、编码与零依赖纪律
- **版本冻结约定**：常规 Bug 修复默认保持代码内版本号不变（如沿用 `1.6.0`），未经用户明确指示发版，**不要**擅自改动 `package.json`、`installer/Cargo.toml`、`PLUGIN_VERSION`、`lib/sidecar-panel.html` 显示版本、各语言 `README` 徽章，也不要自动新建 `docs/*Ver.*.md`。
- **零外部 npm 依赖与编码规范**：`lib/`、`scripts/`、`tools/`、`test/` 保持零第三方 npm 依赖（仅使用 Node.js 内置模块与浏览器标准 API）；所有源码与文档统一使用 **UTF-8（无 BOM）**。

---

## 5. 改动类型 → 必跑验证命令矩阵

| 改动范围 | 必跑验证命令 | 说明 |
| --- | --- | --- |
| 修改 `lib/client.js` / `lib/sidecar-panel.html` | `npm test` + `npm run build:demo` | `npm test` 自动同步 `.code-index/` 并执行全部 JS 回归测试；`build:demo` 同步更新 `preview/panel.html` 与 `dist/index.html` |
| 修改 `installer/src/*.rs` | `npm run test:installer` | 隔离临时目录跑完全部 Rust 单元测试与多插件共存 / Sidecar HTTP / Loader 契约测试 |
| 需要交付最新 Windows 安装器 | `npm run build:installer` | 编译 release 版 `installer/target/release/ag-effort-slider.exe`（同步内嵌最新前端文件） |
| 修改 `scripts/code-index.mjs` | `npm run test:index` + `npm run index:check` | 校验 JS / HTML / Rust 模板解析与行号自动跟随更新 |
| 跨端综合改动（客户端 + Loader） | `npm test` → `npm run test:index` → `npm run test:installer` → `npm run build:demo` → `npm run build:installer` | 全链路验收闭环 |
