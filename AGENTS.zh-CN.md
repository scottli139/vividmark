# VividMark - Agent 指南

**[English](AGENTS.md) | 简体中文**

这是 AI 编程代理的入口文档，只保留跨任务规则与导航。修改代码前应阅读对应的领域笔记；任务进度记录在 `PLAN.md`，实现细节记录在 `docs/implementation-notes.zh-CN.md`。

## 项目概览

**VividMark** 是一个类 Typora 的 Markdown 编辑器，基于 **Tauri 2 + React 19 + TypeScript**。它提供四种视图：WYSIWYG（Milkdown/ProseMirror）、Source 与 Split（CodeMirror 6）、Preview（markdown-it）。Markdown 源码是唯一事实来源。

- `src/components/`：编辑器、侧栏、工具栏、菜单、对话框与共享 UI
- `src/hooks/`、`src/stores/`、`src/lib/`：应用行为、Zustand 状态、纯函数与领域逻辑
- `src/i18n/`、`src/styles/`、`src/test/`：语言资源、设计 Token/全局样式与测试支持
- `src-tauri/`：Rust 命令、原生菜单/窗口、权限与平台集成
- `e2e/`：Playwright 用例；`examples/`：语法样例与手动验收文档
- `docs/`：实现知识、需求、计划与项目网站

版本与当前行为分别以 `package.json`、`src-tauri/Cargo.toml` 和源代码为准。

## 常用命令

```bash
pnpm dev             # 仅启动 Vite 开发服务器
pnpm tauri:dev       # 完整 Tauri 开发（前端 + Rust）
pnpm build           # 前端生产构建
pnpm tauri:build     # 完整应用构建

pnpm test            # Vitest 监听模式
pnpm test:run        # 单次运行单元测试
pnpm test:coverage   # 覆盖率报告
pnpm test:e2e        # Playwright E2E（Vite 浏览器环境，不是 Tauri）

pnpm lint / lint:fix # ESLint
pnpm format / format:check  # 源文件的 Prettier 格式化/检查
```

提交前依次运行 `pnpm tsc -b` → `pnpm lint` → `pnpm format` → `pnpm test:run`。必须使用 `tsc -b`，**不能用** `tsc --noEmit`：根 tsconfig 使用 solution 式引用，后者不会检查任何文件。UI/编辑器改动应运行相关 E2E；仅在原生环境出现的行为需要做桌面端实测。

## 全局工作规则

- 遵循现有命名、导入顺序与结构惯例。格式由 Prettier/ESLint 强制约束；测试放在代码旁的 `__tests__/` 或 `*.test.ts(x)` 中。
- Source 与 WYSIWYG 之间的 Markdown 往返必须无损。未知语法降级时不得破坏源码；解析器/序列化器改动应添加回归覆盖。
- 两个编辑内核保持常驻挂载，编辑器事件以及 `canUndo`/`canRedo` 写入必须按 `viewMode` 门控，避免非激活编辑器覆盖当前状态。
- 主状态位于 `src/stores/editorStore.ts`。持久化与迁移定义以代码为准，不要在文档中复制易过期的字段清单。
- Tauri 单测使用 `src/test/mocks/tauri.ts`；浏览器 Source 模式用例使用 `e2e/sourceMode.ts`。有意未使用的 TypeScript 变量添加 `_` 前缀。
- 遵循 `docs/DESIGN_SYSTEM.zh-CN.md`：使用 `src/styles/tokens.css` 的语义 Tailwind 工具类与 `src/components/ui/` 原语。禁止硬编码颜色、任意 px/`var()` 值、组件级 `dark:` 分支或在组件里直接引用旧 CSS 变量。暗色模式跟随 `documentElement` 上的 `.dark` class；渲染后的 Markdown 使用 `.markdown-body`。平台探测统一走 `src/lib/platform.ts`；平台专属外观使用根类（`is-macos`/`is-windows`/`is-linux`）与 `tokens.css` 中的平台 Token。
- UI 文案必须同步更新 `src/i18n/locales/en.json` 与 `zh-CN.json`。新增语言在 `src/i18n/index.ts` 注册；语言选择器使用文字标签，不使用 emoji 旗帜。
- 前端使用 `src/lib/logger.ts` 的 `createLogger('Module')`，Rust 使用 `tauri-plugin-log`，不要另建临时日志方式。
- 不要把任务专属细节追加到本文件。只有适用于多数任务、无法直接从代码/配置发现、且能防止大范围回归的规则才放入这里；其余内容更新到实现笔记的对应章节。

## 任务路由

修改对应领域前必须阅读链接章节。带日期的笔记用于解释实现历史，当前行为仍以代码为准。

| 领域                                             | 必读内容与关键约束                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Markdown 语法、Alerts、脚注、数学、排版、Mermaid | [Markdown 扩展实现](docs/implementation-notes.zh-CN.md#markdown-扩展实现)。预览/导出与 WYSIWYG 的语义保持一致；新语法必须增加 `examples/` 样例。                                                                                                                                                                                                        |
| PlantUML 与离线图表渲染                          | [PlantUML 本地渲染](docs/implementation-notes.zh-CN.md#2026-08-14-plantuml-本地渲染plantumlcore-teavm-引擎替代在线服务)及上方的 Mermaid 小节。引擎内部状态共享，必须串行渲染；jsdom 使用注入的假引擎。                                                                                                                                                  |
| Source/WYSIWYG 内核、Enter、IME、格式化          | [当前 CodeMirror 地基](docs/implementation-notes.zh-CN.md#2026-08-04-codemirror-6-编辑器地基ux-改进-p0p1)、[当前 WYSIWYG 实现](docs/implementation-notes.zh-CN.md#2026-08-04-wysiwyg-落地milkdownux-改进-p2)及其后的 IME 章节。保留源码并防止 store/编辑器同步回环。                                                                                    |
| Preview DOM、滚动、大纲、组件事件                | [编辑器架构](docs/implementation-notes.zh-CN.md#编辑器架构)，尤其是跨组件事件路由与 [React 19 innerHTML 重置](docs/implementation-notes.zh-CN.md#react-19无关重渲染会重置-dangerouslysetinnerhtml2026-08-17)。预览 HTML prop 必须 memo 化，ref 必须挂在滚动容器上。                                                                                     |
| 菜单、快捷键、右键菜单、剪贴板                   | [键盘快捷键](docs/implementation-notes.zh-CN.md#键盘快捷键一览)、[菜单/Dock/文件关联](docs/implementation-notes.zh-CN.md#2026-08-07-p5菜单补全--dock-菜单--文件关联--拖拽修复)与[编辑器右键菜单](docs/implementation-notes.zh-CN.md#2026-08-06-编辑器右键菜单source--preview--wysiwyg-三区域)。macOS/Linux 走原生菜单路由；Windows 与浏览器走前端处理。 |
| 多窗口、Open With、标题栏、窗口权限              | [多窗口路由](docs/implementation-notes.zh-CN.md#2026-08-13-多窗口typora-式-sdi与菜单重建风暴排查)与[已知问题](docs/implementation-notes.zh-CN.md#已知问题)。使用 `set_window_title`、定向 Tauri 事件和各平台既定的建窗路径。                                                                                                                            |
| 文件监控与跨平台路径                             | [文件变更监控](docs/implementation-notes.zh-CN.md#2026-08-18-文件变更监控外部修改自动重载phase-5-收尾)与 [Windows 路径处理](docs/implementation-notes.zh-CN.md#windows-路径处理)。抑制保存回声，冲突未决时暂停自动保存，路径计算前将 `\` 归一化为 `/`。                                                                                                 |
| PDF 或静态站点导出                               | [Export PDF 详解](docs/implementation-notes.zh-CN.md#export-pdf-详解)与[网站导出](docs/implementation-notes.zh-CN.md#2026-08-13-导出为网站静态站点包)。保留相对资源并使用异步图表内联，不得破坏平台回退路径。                                                                                                                                           |
| UI、主题、菜单原语、标题栏布局                   | [设计系统](docs/DESIGN_SYSTEM.zh-CN.md)与[侧栏/工具栏优化](docs/implementation-notes.zh-CN.md#2026-08-05-p4-侧栏工具栏优化与-p3-关联项主题菜单标题栏文件树)。复用 `src/components/Menu/` 与 `src/components/ui/` 原语；保持 `docs/DESIGN_SYSTEM.zh-CN.md` 中的平台约定与守卫测试。                                                                                                                                 |
| Tauri 命令或日志                                 | [Tauri Commands](docs/implementation-notes.zh-CN.md#tauri-commands-一览)与 [Logging](docs/implementation-notes.zh-CN.md#logging)。命令注册进 `generate_handler![]`，跨桥字段显式映射为 camelCase。                                                                                                                                                      |
| CI、发布、版本号、玲珑                           | [CI/CD 与发布](docs/implementation-notes.zh-CN.md#cicd-与发布)及 `linglong/README.md`。保持各版本文件同步，并遵守各平台签名/公证规则。                                                                                                                                                                                                                  |

## 文档与交付约定

- `PLAN.md` / `PLAN.zh-CN.md`：唯一任务看板，不要在其他文档重复维护任务。
- `docs/implementation-notes.md` / `.zh-CN.md`：架构细节、踩坑、命令、快捷键、已知问题与发布流程。
- `docs/REQUIREMENTS.md`：需求；`docs/DESIGN_SYSTEM.md` / `.zh-CN.md`：UI 规范。
- `docs/session-log.md`：历史 session 记录。已被取代的调研和暂停方案仅作参考，不是当前指南。
- `CONTRIBUTING.md` / `.zh-CN.md`：面向人类贡献者的环境搭建、检查、PR 流程与提交政策。

以下内容变化时必须同步对应双语文件：`README.md`、`PLAN.md`、`AGENTS.md`、`CONTRIBUTING.md`、`docs/implementation-notes.md`、`docs/DESIGN_SYSTEM.md` 与各自的 `.zh-CN` 版本；同时保持 `docs/index.html` 与 `docs/index.zh-CN.html` 同步。

用户可见功能必须同步更新两个 README。新语法/渲染能力必须在 `examples/` 添加 kebab-case 示例，覆盖变体与边界情况。命令、结构或工作流约定变化时，更新对应文档，不要把完整细节重新复制到本入口文件。

Commit message 使用英文和 Conventional Commits 前缀。AI 协助的提交在末尾添加 `Model: <模型名>`，以当次实际使用的模型为准；纯人工提交不添加该 trailer。
