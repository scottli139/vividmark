# VividMark

一款基于 Tauri 2.0 和 React 构建的现代化轻量级 Markdown 编辑器。灵感来源于 Typora，提供简洁、无干扰的写作体验和实时预览功能。

**MkDocs 完美适配**: 完整支持 MkDocs 特殊语法，包括提示框（Admonitions）、PlantUML 图表、KaTeX 数学公式和高级表格 —— 是编写和预览 MkDocs 文档的理想编辑器。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Tauri](https://img.shields.io/badge/Tauri-2.0-blue.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)
![AI-Built](https://img.shields.io/badge/100%25%20AI-Built-purple.svg)

**[English](README.md) | 简体中文**

## 🌐 官网

访问项目网站: **[https://scottli139.github.io/vividmark](https://scottli139.github.io/vividmark)**

## 界面截图

<p align="center">
  <img src="docs/images/screenshot-wysiwyg-light.png" alt="所见即所得编辑 — 浅色主题" width="49%">
  <img src="docs/images/screenshot-wysiwyg-dark.png" alt="所见即所得编辑 — 深色主题" width="49%">
</p>
<p align="center">
  <img src="docs/images/screenshot-split-light.png" alt="分屏模式 — 源码与实时预览" width="49%">
  <img src="docs/images/screenshot-viewer-dark.png" alt="图表/图片全屏查看器（支持缩放）" width="49%">
</p>

## 功能特性

### 核心编辑器

- **四种视图模式** - 所见即所得（默认，实时渲染编辑）、源码、预览（只读）、分屏（同步滚动）
- **CodeMirror 6 编辑内核** - Markdown 语法高亮、列表智能续行、括号自动配对、Tab 缩进
- **实时 Markdown 预览** - 即时查看格式化后的内容
- **查找替换** - 内置搜索面板，Cmd/Ctrl + F 唤起
- **状态栏** - 字数统计、光标位置、缩放级别一目了然
- **代码语法高亮** - 基于 highlight.js，预览与所见即所得编辑同步生效

### 文件操作

- **打开/保存/另存为** - 完整的文件管理，支持原生对话框
- **键盘快捷键** - Cmd/Ctrl + O、S、N 快速访问
- **拖拽打开** - 直接拖拽 Markdown 文件即可打开
- **自动保存** - 无操作 2 秒后自动保存
- **文件变更监控** - 外部修改在缓冲区干净时自动重载；有未保存更改时由你选择重新加载或保留（抉择期间自动保存暂停）；外部删除保留内容、下次保存重建文件
- **最近文件** - 快速访问最近打开的文件
- **原生菜单** - 完整系统菜单栏（文件/编辑/段落/格式/视图），本地化菜单文案、动态最近打开列表、系统级快捷键
- **macOS Dock 菜单** - 右键 Dock 图标快速新建/打开文件与最近文件
- **文件关联** - 安装后可通过 Finder「打开方式」或双击打开 .md 文件
- **多窗口** - Typora 式 SDI：每个文档在独立窗口中打开；打开已打开的文件会聚焦其窗口，干净的空窗口会被复用
- **右键菜单** - 文件树与编辑器各区域（源码/所见即所得/预览）全覆盖；所见即所得模式按上下文感知（表格行列编辑、链接、图片、代码块）
- **撤销/重做** - 完整的历史记录支持，Cmd/Ctrl + Z / Shift+Z

### 文档站点导出

把打开的文件夹一键变成可部署的文档网站——无需 Python、无需安装 mkdocs、无任何外部工具：

- **mkdocs 风格布局** - 吸顶标题栏、可折叠侧边导航、每页内置浅/深色切换
- **导航自动推导** - 目录树即导航；数字前缀（`01-intro.md`）控制排序并从显示名剥离；`README.md`/`index.md` 自动成为所在章节的首页
- **感知 MkDocs 配置** - 目录中存在 `mkdocs.yml` 时按配置导出：`site_name` 作站点名、`docs_dir` 收敛内容范围、`nav` 原文驱动侧边导航（含外链条目）——未收录进 nav 的页面照常导出，只是不进侧栏。YAML frontmatter 自动剥离不渲染，其 `title` 用作页面标题
- **感知 VuePress 项目（尽力而为）** - 目录中存在 `.vuepress/` 时：正则提取 config 的 `title` 作站点名，`.vuepress/public/*` 原样镜像到站点根；sidebar 是可执行 JS 不做解析，导航退回目录结构推导
- **链接安全可靠** - 跨页 `.md` 互链自动重写为 `.html`，标题生成 GitHub 风格锚点；图片与附件按原位置镜像复制，相对路径零改动可用
- **随处可部署** - GitHub Pages（内置 `.nojekyll`）、Netlify、Nginx，或直接双击 `index.html` 本地浏览——输出是与应用内预览同一渲染引擎产出的纯静态 HTML

### 格式化工具

- **行内格式** - 粗体、斜体、删除线、行内代码、链接（Cmd/Ctrl + B / I / K）
- **块级格式** - 标题（H1-H6）、引用、列表、代码块
- **任务列表** - `- [ ]` / `- [x]` 复选框列表项（格式菜单或 Cmd/Ctrl + Alt + X 插入）；预览中点击复选框可切换状态并写回源码
- **图片插入** - 菜单、粘贴或拖拽插入，自动资产管理
- **表格编辑** - 可视化表格创建，可自定义行列数
- **提示框插入** - 从段落菜单插入提示框（提示、警告、说明等），支持自定义标题

### MkDocs 就绪: 扩展 Markdown 支持

- **表格** - 完整的 GFM 表格支持，包括对齐

  ```markdown
  | 姓名  | 年龄 | 城市 |
  | :---- | :--: | ---: |
  | Alice |  25  |  NYC |
  | Bob   |  30  |   LA |
  ```

- **提示框** - 精美的提示框，用于提示、警告、说明等

  ```markdown
  ::: tip
  这是一个有用的提示！
  :::

  ::: warning 重要
  这是带有自定义标题的警告。
  :::
  ```

  支持类型: `tip`, `warning`, `info`, `note`, `danger`, `success`, `hint`, `important`, `caution`

  同时双端支持 MkDocs 风格的 `!!!` 提示框（预览与 WYSIWYG）——在 WYSIWYG 中编辑后保存，源码围栏保持 `!!!` 不变：

  ```markdown
  !!! note "自定义标题"
      内容行缩进 4 个空格（无需结束围栏）。
  ```

  MkDocs 风格的 `???` 可折叠提示框在预览和导出中使用相同的提示框样式；目前尚不支持在 WYSIWYG 中编辑：

  ```markdown
  ??? note "可选标题"
      内容默认折叠，点击标题即可展开。
  ```

  同时支持 GitHub 风格警示框（`> [!NOTE]` / `[!TIP]` / `[!IMPORTANT]` / `[!WARNING]` / `[!CAUTION]`），复用同一套提示框配色——WYSIWYG 中标记行保持可见可编辑（把 `[!NOTE]` 改成 `[!TIP]` 即换主题色），不改写源码：

  ```markdown
  > [!WARNING]
  > 需要立即注意的紧急信息。
  ```

- **脚注** - GFM 风格 `[^id]` 引用，定义集中渲染到文末并带双向回链；编号按引用首现顺序，WYSIWYG 与预览一致（同一定义的多次引用共享编号）：

  ```markdown
  正文引用[^1]。

  [^1]: 脚注定义，渲染时集中到文末。
  ```

- **排版增强** - `==高亮==`、`^上标^`、`~下标~` 与 emoji 短码（`:smile:`）；高亮/上标/下标在 WYSIWYG 中是真实行内格式（键入闭合分隔符自动转换，保存后源码不变），emoji 短码在 WYSIWYG 保持字面文本、预览与导出中渲染（单 `~` 是下标，删除线需用 `~~`）：

  ```markdown
  ==高亮==，E = mc^2^，H~2~O，:rocket:
  ```

- **PlantUML 图表** - 内置本地引擎（@plantuml/core）直接在文档中渲染 UML 图表 —— 完全离线、暗色自适应，PDF/站点导出内联 SVG（仅本地渲染失败时回退在线服务）
- **Mermaid 图表** - 内置 mermaid.js 渲染流程图、时序图、甘特图等 —— 首个图表按需懒加载、完全离线、暗色自适应，PDF/站点导出内联 SVG（语法错误显示内联错误态，无在线回退）

  ```markdown
  @startuml
  Alice -> Bob: 你好
  Bob --> Alice: 嗨！
  @enduml
  ```

- **图表/图片查看器** - 预览中点击 Mermaid/PlantUML 图表或图片打开全屏查看器 —— 滚轮以光标为锚点缩放、拖拽平移、双击重置、Esc 关闭（WYSIWYG 中图表与图片带悬停放大按钮）

- **数学公式** - KaTeX 渲染 LaTeX 公式，WYSIWYG 模式下可直接点击编辑

  ```markdown
  行内: $e=mc^2$

  $$
  \frac{1}{2}
  $$
  ```

- **YAML Frontmatter** - 文档顶部的元数据块：预览 / PDF / 站点导出中自动剥离，WYSIWYG 显示为只读卡片（编辑请用源码模式），站点导出时 `title` 作为页面标题

### 用户界面

- **多语言支持** - 英文和简体中文，易于扩展到更多语言
- **主题模式** - 亮色 / 暗色 / 自动（跟随系统外观）
- **设置面板** - 外观、语言与侧栏偏好集中管理
- **侧边栏大纲导航** - 可折叠的大纲树，当前位置高亮跟随，点击标题快速跳转（适用于所有视图模式）
- **文件树与文件管理** - 浏览文件夹、按名称过滤，右键菜单支持打开/新建/创建副本/重命名/删除/复制路径/在 Finder 中显示
- **简洁的界面** - 极简设计，专注写作
- **同步滚动** - 分屏模式下双向同步滚动

## 技术栈

- **前端**: React 19 + TypeScript + Tailwind CSS 4
- **后端**: Tauri 2.0 (Rust)
- **构建工具**: Vite 7
- **状态管理**: Zustand 5
- **国际化**: i18next + react-i18next
- **Markdown**: markdown-it 及自定义插件
- **扩展语法**: markdown-it-container, @plantuml/core（离线 UML 引擎）, mermaid（离线图表）, KaTeX
- **语法高亮**: highlight.js
- **测试**: Vitest + React Testing Library + Playwright

## AI 开发

本项目**完全由 AI 编程助手构建**：

| 工具                                                         | 模型       |
| ------------------------------------------------------------ | ---------- |
| [Claude Code CLI](https://github.com/anthropics/claude-code) | GLM model  |
| [Kimi CLI](https://www.kimi.com/)                            | Kimi model |

> 🤖 没有人工编写的代码。每一行代码都是通过 AI 协作生成、审查和优化的。

## 快速开始

### 环境要求

- Node.js 20+
- pnpm（推荐）或 npm
- Rust（用于 Tauri）

### 安装

```bash
# 克隆仓库
git clone https://github.com/scottli139/vividmark.git
cd vividmark

# 安装依赖
pnpm install

# 启动开发服务器
pnpm tauri dev
```

### 构建

```bash
# 构建生产版本
pnpm tauri build
```

## 键盘快捷键

| 快捷键                         | 功能                      |
| ------------------------------ | ------------------------- |
| `Cmd/Ctrl + O`                 | 打开文件                  |
| `Cmd/Ctrl + S`                 | 保存文件                  |
| `Cmd/Ctrl + Shift + S`         | 另存为                    |
| `Cmd/Ctrl + N`                 | 新建文件                  |
| `Cmd/Ctrl + B`                 | 粗体                      |
| `Cmd/Ctrl + I`                 | 斜体                      |
| `Cmd/Ctrl + K`                 | 插入链接                  |
| `Cmd/Ctrl + 1 / 2 / 3`         | 标题 1 / 2 / 3            |
| `Cmd/Ctrl + F`                 | 查找替换                  |
| `Cmd/Ctrl + Z`                 | 撤销                      |
| `Cmd/Ctrl + Shift + Z`         | 重做                      |
| `Cmd/Ctrl + /`                 | 所见即所得 / 源码切换     |
| `Cmd/Ctrl + = / - / Shift + 0` | 放大 / 缩小 / 重置缩放    |
| `Escape`                       | 关闭对话框 / 退出内联编辑 |

## 项目结构

```
vividmark/
├── src/                      # React 前端
│   ├── components/           # Editor/ Sidebar/ Toolbar/ FileTree/ StatusBar/
│   │                         # Menu/（Dropdown/ContextMenu 菜单原语）Settings/
│   ├── hooks/                # useAutoSave, useFileDragDrop, useKeyboardShortcuts,
│   │                         # useResizable, useDebouncedValue, useContextMenu
│   ├── stores/editorStore.ts # Zustand 主 store
│   ├── lib/                  # markdown/ markdownEditing textStats plantuml mermaid imageSrc
│   │                         # fileOps logger imageUtils theme（主题解析）platform（平台检测）
│   │                         # editorActions（菜单/工具栏共享动作）openWith（文件关联）...
│   ├── i18n/                 # i18next 配置 + locales/{en,zh-CN}.json
│   ├── styles/globals.css    # Tailwind + 主题 CSS 变量
│   ├── test/                 # Vitest setup + Tauri mocks
│   └── App.tsx / main.tsx
├── src-tauri/                # Rust 后端
│   ├── src/lib.rs            # Tauri 命令 + 插件 + RunEvent::Opened
│   ├── src/menu.rs           # 系统菜单栏构建（段落/格式/视图等）
│   ├── src/dock_menu.rs      # macOS Dock 右键菜单（objc2，仅 macOS 编译）
│   ├── capabilities/         # 权限声明
│   └── tauri.conf.json
├── e2e/                      # Playwright 用例（sourceMode.ts 预置源码模式）
├── scripts/                  # 工具脚本（take-screenshots.mjs 生成 README 截图，需 dev server）
└── docs/                     # 计划、需求文档与 GitHub Pages 站点
```

## 开发状态

查看 [PLAN.zh-CN.md](./PLAN.zh-CN.md) 了解详细的开发进度。

### 已完成

- [x] 第一阶段: 基础框架
- [x] 第二阶段: 核心编辑器
- [x] 第三阶段: 文件操作
- [x] 第四阶段: 编辑增强（视图模式、图片插入、撤销/重做、MkDocs 扩展、表格编辑、数学公式（KaTeX）、多语言支持、大纲导航）
- [x] 第五阶段: 文件管理（文件树、多窗口（Typora 式 SDI）、文件变更监控）
- [x] 第八阶段: 代码规范（ESLint、Prettier、TypeScript 严格模式）
- [x] 第九阶段: 测试基础设施（Vitest、Playwright、CI/CD）
- [x] 第十阶段: 品牌设计（Logo、图标）
- [x] 第十一阶段: 日志系统

### 进行中 / 计划中

- [ ] 第六阶段: 高级功能（PDF 导出 ✅、搜索替换 ✅、CSS 主题、HTML/Word 导出）
- [ ] 第七阶段: 完善与优化（性能、偏好设置 ✅）
- [x] 第十二阶段: 测试增强（部分完成）
- [ ] 第十三阶段: UX 改进（Typora 对标，P0-P6，进行中）

## 贡献

欢迎各种形式的贡献——bug 报告、新功能、文档、测试、翻译。开发环境搭建与 PR 检查清单见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

- 初次参与？从 [`good first issue`](https://github.com/scottli139/vividmark/labels/good%20first%20issue) 标签下的 issue 开始
- 💬 有疑问？到 [GitHub Discussions（问答区）](https://github.com/scottli139/vividmark/discussions/categories/q-a) 提问；报告 bug 或提新功能请开 [Issue](https://github.com/scottli139/vividmark/issues)
- 🪟🐧 **Windows / Linux 用户**：我们需要真机测试志愿者，见 [#1](https://github.com/scottli139/vividmark/issues/1)
- 🤖 本项目 100% 由 AI 构建，**欢迎 AI 辅助贡献**——`AGENTS.zh-CN.md` 是为你的 AI 编程助手准备好的中文上下文文件（工具默认读取英文主版本 `AGENTS.md`）
- 参与请遵守 [行为准则](CODE_OF_CONDUCT.md)

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 致谢

- 灵感来源于 [Typora](https://typora.io/)
- 使用 [Tauri](https://tauri.app/) 构建
- UI 组件使用 [Tailwind CSS](https://tailwindcss.com/) 设计
