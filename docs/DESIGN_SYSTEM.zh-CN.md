# VividMark 设计系统

**[English](DESIGN_SYSTEM.md) | 简体中文**

VividMark 使用一套零新增依赖的轻量设计系统：**Tailwind CSS 4 + CSS 设计 Token + React 共享组件**。目标是在保留 Typora 式克制、高密度桌面界面的同时，让颜色、排版、尺寸、平台窗口外观和组件行为拥有唯一来源。

本文档采用面向 Agent 的 `DESIGN.md` 结构：概览、Token、布局、平台行为、组件规格与状态、Do/Don't、迭代指南和已知缺口。当前代码仍是最终权威。

## 概览

VividMark 是桌面 Markdown 编辑器，不是营销站点。视觉语言是**界面安静、内容突出**：编辑区保持中性、低对比度，色彩主要由 Markdown 渲染（标题、链接、Admonition、代码、图表、公式）承担。应用界面使用平面底色、细边框、紧凑控件和极少的阴影；只有模态框与浮层菜单离开页面。

**关键特征：**

- 中性灰阶界面 + 单一强调色（蓝色），用于操作、选中、聚焦与激活标签页。
- 通过语义 Token 实现完整的亮暗对等；业务组件不写 `.dark` 分支。
- 紧凑桌面密度：状态栏 24px、标题栏/工具栏 48px、控件高度 24/28/32/36px。
- 通用原语位于 `src/components/ui/`；专用交互角色（菜单、窗口控制）保留在 `src/components/Menu/` 与平台外观组件中。
- 保留平台习惯：macOS 使用原生红绿灯与原生菜单；Windows 使用自绘标题栏按钮与内嵌菜单栏；Linux 使用无边框标题栏 + 原生菜单。
- Markdown/代码高亮/Admonition 等领域样式隔离在 `globals.css`，并复用同一套语义变量。

## 文件职责

| 位置 | 职责 |
| --- | --- |
| `src/styles/tokens.css` | 唯一设计 Token 来源：Tailwind 主题映射、原始语义值、排版、间距、圆角、控件高度、动效、阴影、z-index、平台窗口 Token、Token 工具类 |
| `src/styles/globals.css` | 全局基础样式、选区、减少动态效果处理，以及 Markdown、代码高亮、Admonition、图片查看器等领域的样式 |
| `src/components/ui/` | 无业务语义的通用组件 |
| `src/components/Menu/` | 下拉、右键、菜单栏专用菜单原语 |
| `src/lib/platform.ts` | 平台探测工具（`isMacOS`、`isWindows`、`isLinux` 及桌面端变体） |
| `src/components/__tests__/designGuard.test.ts` | 静态拦截硬编码样式、原始 CSS 变量、dark 分支与原生交互控件 |
| `src/components/__tests__/designTokens.test.ts` | Token 一致性校验：主题映射可解析、亮暗显式定义、旧别名指向语义 Token、平台覆盖存在 |

## 颜色

组件中使用语义化 Tailwind 工具类。原始 CSS 变量是实现层；旧变量名仅作为 `globals.css`、编辑器主题与导出站点的兼容别名。

| 语义 | Tailwind 工具类 | 原始 Token | 亮色 | 暗色 |
| --- | --- | --- | --- | --- |
| 页面 / 编辑器背景 | `bg-background` | `--app-bg` | `#ffffff` | `#1a1a1a` |
| 侧栏 / 一级表面 | `bg-surface` | `--app-surface` | `#f8f8f8` | `#141414` |
| 工具栏背景 | `bg-toolbar` | `--app-toolbar` | `#fafafa` | `#1f1f1f` |
| 边框 / 分隔线 | `border-border` | `--app-border` | `#e5e5e5` | `#333333` |
| 强调边框 | `border-border-strong` | `--app-border-strong` | `#d1d5db` | `#4a4a4a` |
| 主要文字 | `text-foreground` | `--text-primary` | `#1a1a1a` | `#e5e5e5` |
| 次级文字 | `text-secondary` | `--text-secondary` | `#6b7280` | `#9ca3af` |
| 占位 / 弱化文字 | `text-muted` | `--text-muted` | `#9ca3af` | `#6b7280` |
| 强调 / 聚焦 / 选中 | `bg-accent`、`text-accent`、`border-accent` | `--accent-color` | `#0066cc` | `#4da6ff` |
| 强调悬停 | `hover:bg-accent-hover` | `--accent-hover` | `#0057b3` | `#66b5ff` |
| 强调浅底 | `bg-accent-soft` | `--accent-soft` | `rgb(0 102 204 / 15%)` | `rgb(77 166 255 / 18%)` |
| 强调色上的文字 | `text-on-accent` | `--on-accent` | `#ffffff` | `#ffffff` |
| 中性悬停 / 激活 | `bg-hover`、`bg-active` | `--hover-bg`、`--active-bg` | `#e5e7eb`、`#ffffff` | `#2c3846`、`#374151` |
| 危险操作 | `bg-danger`、`text-danger` | `--danger-color` | `#e81123` | `#e81123` |
| 危险悬停 | `hover:bg-danger-hover` | `--danger-hover` | `#c90e1e` | `#f03444` |
| 危险浅底 | `bg-danger-soft` | `--danger-soft` | `rgb(232 17 35 / 12%)` | `rgb(232 17 35 / 20%)` |
| 成功 / 警告 / 信息 | `text-success`、`text-warning`、`text-info` | `--success-color`、`--warning-color`、`--info-color` | `#1a7f37`、`#9a6700`、`#0969da` | `#3fb950`、`#d4a72c`、`#58a6ff` |
| 模态遮罩 | `bg-overlay` | `--overlay-color` | `rgb(0 0 0 / 50%)` | `rgb(0 0 0 / 50%)` |
| 聚焦环 | `ring-focus`、`border-focus` | `--focus-ring-color` | `#0066cc` | `#4da6ff` |
| 文本选区 | 全局 `::selection` | `--selection-bg` | `rgb(0 102 204 / 20%)` | `rgb(77 166 255 / 25%)` |
| 高亮 ==mark== | 领域 CSS | `--mark-bg`、`--mark-text` | `#fff3a3`、`#1a1a1a` | `#7c6408`、`#f5f5f5` |

规则：

- 语义 Token 在 `:root` 与 `.dark` 双侧显式定义；业务组件不为主题色添加 `.dark` 分支。
- 旧变量别名（`--editor-bg`、`--editor-text`、`--editor-border`、`--sidebar-bg`、`--toolbar-bg`、`--color-text`、`--color-text-secondary`、`--color-text-muted`）只在 `:root` 中以 `var(--语义)` 声明一次，暗色下动态解析；新组件代码不得直接使用。
- 允许对语义 Token 使用透明度修饰来表达浅色叠加（如 `bg-border/30`、`hover:bg-border/50`）；若浅色叠加成为重复模式，应新增专用 Token。

### 阴影与层级

| Token | Tailwind 工具类 | 值 | 用途 |
| --- | --- | --- | --- |
| `--elevation-control` | `shadow-control` | 亮色 `0 1px 2px rgb(0 0 0 / 10%)`；暗色 30% | 分段控件选中块、小型浮起控件 |
| `--elevation-menu` | `shadow-menu` | 亮色 `0 4px 12px rgb(0 0 0 / 15%)`；暗色 `0 4px 16px rgb(0 0 0 / 40%)` | 菜单、拖放覆盖卡片、图片查看器工具栏 |
| `--elevation-modal` | `shadow-overlay` | 双层柔和阴影（暗色更深） | 模态面板 |

z-index Token（`z-menu`、`z-modal`、`z-resize`、`z-lightbox`）依次对应 50 / 50 / 40 / 60。模态框通过 portal 渲染到 `document.body`；图片查看器位于模态框之上。

## 排版

- `--font-ui` → Tailwind `font-sans`：`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Noto Sans CJK SC', 'Source Han Sans SC', ...`
- `--font-code` → Tailwind `font-mono`：`'Courier New', 'Courier', 'Noto Sans Mono CJK SC', 'DejaVu Sans Mono', monospace`
- Tailwind 默认字号与 Token 对齐：`text-xs` 12、`text-sm` 14、`text-base` 16、`text-lg` 18、`text-xl` 20。自定义字号：`text-2xs`（11px，行高 1.5）与 `text-compact`（13px，行高 1.5）。

| Token | 字号 | 字重 | 典型用途 |
| --- | --- | --- | --- |
| `text-2xs` | 11px | 500 | 大写分组标签（侧栏「最近文件」、文件夹标题），配合 tracking-wider |
| `text-xs` | 12px | 400–500 | 状态栏、菜单快捷键、标签页、缩放比例、紧凑按钮 |
| `text-compact` | 13px | 400–500 | 文件树/大纲/最近文件行、紧凑输入框 |
| `text-sm` | 14px | 400–500 | 默认正文/控件文字、菜单项、对话框、标准按钮 |
| `text-base` | 16px | 500 | 设置对话框标题 |
| `text-lg` | 18px | 600 | 插入对话框标题、关于标题 |
| `text-xl` | 20px | 400+ | 预留给 Markdown/领域内容，不用于应用界面 |

编辑器缩放（`WysiwygEditor`、`CodeMirrorEditor`）根据缩放级别动态计算字号；编辑器内容与几何尺寸的动态内联样式属于有意的例外。

## 布局与密度

- 间距遵循 4px 网格（`--space-1`…`--space-8` 对应 Tailwind `p-1`…`p-8`）。
- 控件高度（`--control-height-*`）映射为 Tailwind 间距 Token `h-control-xs` / `h-control-sm` / `h-control-md` / `h-control-lg` 与 `w-control-*`：
  - `xs` 24px：状态栏控件、紧凑图标按钮
  - `sm` 28px：紧凑按钮/输入框、侧栏与树行
  - `md` 32px：标准按钮、输入框、图片查看器工具栏
  - `lg` 36px：宽松控件（预留）
- 标题栏/工具栏高 48px（`h-titlebar`）；状态栏高 24px（`h-6`）；侧栏宽 180–400px，默认 224px（持久化并在 store 中钳制）；缩放热区 1px，配合光标反馈。
- 断点 Token `compact: 760px`（`--breakpoint-compact`）：窗口更窄时隐藏居中文档标题，避免与控件重叠。
- 圆角：`rounded-xs` 2px、`rounded-sm` 4px、`rounded-md` 6px（按钮/输入框/行）、`rounded-lg` 8px（菜单/模态框）、`rounded-xl` 10px；`rounded` 使用默认 4px。
- 动效：`duration-fast` 150ms（悬停/颜色过渡默认），`duration-normal` 200ms。全局 `prefers-reduced-motion: reduce` 会压缩动画与过渡。

## 平台行为

平台差异是产品需求，而不是要抹平的不一致。平台探测统一放在 `src/lib/platform.ts`；不要在组件中临时读取 `navigator.platform`。

`App` 在 Tauri 桌面窗口运行时为 `documentElement` 添加 `is-macos`、`is-windows` 或 `is-linux`。浏览器 dev/E2E 不加平台类，使用默认值。平台窗口 Token 在 `:root.is-windows` 下覆盖。

| 界面区域 | macOS 桌面 | Windows 桌面 | Linux 桌面 | 浏览器 dev / E2E |
| --- | --- | --- | --- | --- |
| 窗口边框 | 原生装饰；融合标题栏（`hiddenTitle` + 自绘居中文件名） | 无边框；工具栏兼作标题栏 | 无边框；工具栏兼作标题栏 | 浏览器自身 |
| 标题栏留白 | `pl-titlebar-mac` 为原生红绿灯预留 78px | 居中文件名占据剩余空间 | 居中文件名 flex-1 basis-0 且 `max-w-[50%]`，在两侧按钮组之间保持居中 | 不显示居中标题 |
| 菜单栏 | 原生系统菜单（不渲染内置 MenuBar） | 工具栏内嵌自绘 `MenuBar` | 原生系统菜单（快捷键由 OS 处理） | 自绘 `MenuBar` |
| 窗口控制 | 原生红绿灯（应用不渲染） | 自绘 `WindowControls`：最小化/最大化/关闭，46×32px 按钮、10px 图标，关闭悬停危险红 | 自绘 `WindowControls`：紧凑 36×28px、12px 图标，关闭悬停危险红 | 不渲染 |
| 缩放 | 原生窗口边框 | `WindowResizeHandles` 边缘/四角热区（`startResizeDragging`） | 同 Windows（由 GTK 窗口管理器接管） | 不渲染 |
| 快捷键文案 | `Cmd` | `Ctrl` | `Ctrl` | macOS UA 为 `Cmd`，其余 `Ctrl` |
| 文件管理器文案 | “在访达中显示” | “在文件管理器中显示” | “在文件管理器中显示” | 浏览器默认 |
| 标题栏拖拽 | `data-tauri-drag-region`；Rust `set_window_title` 重排红绿灯 | `data-tauri-drag-region`；双击最大化由 Tauri drag 脚本处理 | 同 Windows | 不生效 |

规则：

- 保留 macOS 原生红绿灯与菜单栏，不要模拟；保留 Windows/Linux 无边框自绘窗口按钮，不要改回系统装饰。
- 保留平台控件习惯：Windows 标题栏按钮更宽（46px）且图标更小；Linux 使用紧凑按钮。关闭按钮悬停使用 `bg-danger` + `text-on-accent`，明确表达破坏性。
- 关闭统一走 `window.close()`，保证未保存确认与系统关闭按钮同一条路径。
- 居中标题布局需在窄窗口继续成立；使用 `compact` 断点与最大宽度约束。
- 平台专属外观只出现在 `Toolbar`、`WindowControls`、`WindowResizeHandles`、`MenuBar`；共享原语保持平台无关。标题与 aria 文案通过双语 i18n 提供。
- 当前平台尺寸 Token 仅包含窗口控制按钮（`--window-control-width/height/icon-size`）；新增平台测量值应添加 Token，而不是在组件中分叉。
- 高对比度/forced-colors 与 Linux 各桌面环境差异记录在「已知缺口」。

## 通用组件

从 `src/components/ui` 统一导入。这些是浏览器/DOM 原语；`src/components/Menu/` 仍是专用菜单层。

### Button

```tsx
<Button onClick={handleSave}>Save</Button>
<Button variant="secondary" onClick={onClose}>Cancel</Button>
<Button variant="ghost" size="xs">Clear</Button>
<Button variant="danger">Delete</Button>
<Button variant="link" onClick={openWebsite}>GitHub</Button>
<Button variant="secondary" size="icon" aria-label="Add">+</Button>
```

- 变体：`primary`（默认，强调色填充）、`secondary`（边框 + 背景）、`ghost`（文字 + 悬停底色）、`danger`（危险填充）、`link`（强调色文字链接，无固定高度/内边距）。
- 尺寸：`xs` 24px、`sm` 28px、`md` 32px（默认）、`icon` 32×32px；`link` 忽略尺寸。
- 状态：悬停切换底色/文字；可用时使用按压 Token；`focus-visible` 显示 2px `ring-focus`（背景偏移）；禁用为 `opacity-50` + `cursor-not-allowed`。
- 默认 `type="button"`，支持 `ref` 与原生 button 属性。

### IconButton

```tsx
<IconButton aria-label={t('sidebar.clear')} onClick={onClear}>
  <svg className="h-4 w-4">…</svg>
</IconButton>
<IconButton size="xs" active={showSidebar} aria-label="Toggle sidebar">…</IconButton>
```

- 类型层强制 `aria-label`；需要 tooltip 时同时传 `title`。
- 变体：`ghost`（默认）、`secondary`、`danger`（静默态中性色，悬停为危险底色 + 白色图标，用于关闭类操作）。
- 尺寸：`xs` 24px、`sm` 28px（默认）、`md` 32px。
- `active` 将图标文字切换为强调色，用于开关类按钮（状态栏侧栏开关）。

### TextField

```tsx
<TextField value={title} onChange={(event) => setTitle(event.target.value)} />
<TextField inputSize="sm" leadingIcon={<SearchIcon />} placeholder={t('fileTree.filterPlaceholder')} />
<TextField invalid aria-label={t('dialog.rows')} type="number" />
```

- 尺寸：`sm` 28px 配 `text-compact`；`md` 32px 配 `text-sm`。
- `inputSize` 避免与原生 `size` 属性冲突。
- `invalid` 设置 `aria-invalid` 并使用危险色边框。
- `leadingIcon` 在相对定位容器内渲染前置图标并自动增加左内边距；`ref` 仍指向 input。
- 聚焦：强调色边框 + 柔和强调环；禁用降低透明度；占位文字使用 `text-muted`。

### Checkbox 与 Radio

```tsx
<Checkbox checked={showSidebar} onChange={toggleSidebar} label={t('settings.showSidebar')} />
<Radio name="settings-language" checked={language === 'en'} onChange={selectEnglish} label="English" />
```

二者把原生输入框与标签包在可悬停的一行中（`text-sm`、`rounded`、`hover:bg-hover`），使用 `accent-accent` 作为控件填充色，并提供 focus-visible 环；保留原生键盘与无障碍语义。

### SegmentedControl

```tsx
<SegmentedControl
  options={themeOptions}
  value={themeMode}
  onChange={setThemeMode}
  aria-label={t('settings.appearance')}
/>
```

选项为 `{ value, label }`；选中段使用 `bg-active text-foreground shadow-control`，未选中使用次级文字与悬停底色。按钮暴露 `aria-pressed`，容器为 `role="group"`。

### Tabs

```tsx
<Tabs
  options={[{ value: 'files', label: t('sidebar.files') }, { value: 'outline', label: t('sidebar.outline') }]}
  value={sidebarTab}
  onChange={setSidebarTab}
  aria-label={t('sidebar.tabs')}
  className="border-b border-border"
/>
```

下划线式标签页：`role="tablist"` / `role="tab"`、`aria-selected`，激活项为强调色文字 + 2px 强调色下边框。侧栏文件/大纲切换使用。

### Modal

```tsx
<Modal onClose={close} className="w-96" aria-label={t('settings.title')}>
  <ModalContent />
</Modal>
```

- 通过 `createPortal` 渲染到 `document.body`；仅在打开时挂载。
- 统一遮罩（`bg-overlay`）、面板底色/边框/圆角/阴影、`role="dialog"`、`aria-modal`、焦点陷阱（Tab/Shift+Tab 在对话框内循环）、初始聚焦对话框、关闭时恢复焦点、Esc 关闭与点击遮罩关闭。
- 调用方负责标题、内容与底部操作；业务快捷键（Enter 确认、Mod+Enter 插入）仍留在调用方（`Dialog`、`TableDialog`、`AdmonitionDialog`）。
- 简单对话框使用 `aria-label`；有可见标题时使用 `aria-labelledby`。

### 专用组件

- **菜单原语**（`src/components/Menu/`）：`MenuPanel`、`Dropdown`、`ContextMenu`、`MenuBar`。菜单项使用语义 Token（`bg-background`、`border-border`、`hover:bg-border/50`、`shadow-menu`、`z-menu`），支持勾选/禁用/平台快捷键文案、一层子菜单与视口感知定位。由于菜单语义（`role="menu"`、`menuitem`、`menuitemcheckbox`）不同于普通按钮，这里允许原生按钮。
- **WindowControls**（`src/components/Toolbar/WindowControls.tsx`）：平台专属最小化/最大化/关闭；使用平台 Token，关闭经 `window.close()` 走脏确认流程。
- **AdmonitionDialog 类型网格**：使用领域 CSS 渲染迷你 `.admonition` 预览；原生预览按钮在白名单中。
- **ImageLightbox 工具栏**：由 `IconButton` 与语义工具类构成；遮罩/视口/内容几何留在 `globals.css` 作为领域样式，并使用 `--z-lightbox`。

## 领域样式

Markdown 渲染、代码高亮、Admonition 调色板与图片查看器几何保留在 `src/styles/globals.css`（领域样式隔离原则）。它们复用同一套原始语义 Token（通过稳定的旧别名），并随 `.dark` 切换。不要把领域调色板 hex 搬进应用控件组件；新应用 UI 必须使用上述语义 Tailwind 工具类。

## Do's and Don'ts

### Do

- 使用语义工具类：`bg-background`、`bg-surface`、`bg-toolbar`、`border-border`、`text-foreground`、`text-secondary`、`text-muted`、`text-accent`、`bg-hover`、`bg-active`、`bg-danger`、`text-danger`、`ring-focus`。
- 密集 13px 列表/树使用 `text-compact`；11px 大写分组标签使用 `text-2xs`；其余使用 `text-xs` / `text-sm`。
- 控件尺寸使用 `h-control-*` / `w-control-*`；悬停过渡使用 `duration-fast`。
- 写原生元素前先使用共享原语（`Button`、`IconButton`、`TextField`、`Checkbox`、`Radio`、`SegmentedControl`、`Tabs`、`Modal`）。
- 平台窗口外观保持在平台感知组件与 Token 中；同时验证 macOS 红绿灯、Windows 菜单栏 + 标题栏按钮、Linux 居中标题布局。
- 确需新颜色、阴影、圆角或平台测量值时增加语义 Token，并同步更新 `tokens.css`、测试与双语文档。
- 为新原语补行为测试；每次 UI 改动运行 `designGuard.test.ts` 与 `designTokens.test.ts`。

### Don't

- 不硬编码 hex/rgb/hsl 颜色、Tailwind 调色板色（`gray-500`、`red-500` 等）或静态内联 `fontSize` / `fontFamily`。
- 不在组件中使用任意值，如 `text-[13px]`、`h-[var(--control-height-md)]`、`[var(--...)]`；改用 Token 工具类。
- 不在组件中引用原始 CSS 变量（`var(--editor-bg)` 等）；仅白名单的 CodeMirror 主题对象与领域 CSS 可使用。
- 不在业务组件中写 `.dark` / `dark:` 颜色分支；主题切换在 Token 层完成。
- 不把强调色用于大面积背景或正文；它只用于操作、聚焦、选中与激活态。
- 不在 Windows/Linux 模拟 macOS 红绿灯，也不用自绘菜单栏替换 macOS/Linux 原生菜单。
- 不在 `src/components/ui/`、菜单原语、WindowControls 与白名单的 Admonition 预览之外使用原生 `<button>` / `<input>` / `<select>` / `<textarea>`。
- 不把组件样式复制进业务组件；通过 `className` 只传布局类，视觉状态由变体负责。

## 新增 UI / 迭代指南

1. 先查 `src/components/ui/` 与 `src/components/Menu/` 是否已有组件；写样式前先查 `tokens.css`。
2. 先决定平台行为：这是共享界面还是平台专属（macOS/Windows/Linux）？探测逻辑放 `src/lib/platform.ts`，测量值放 Token。
3. 可复用的值新增语义 Token；不在组件中写原始颜色。
4. 组合原语并用仅布局的 `className` 扩展；不要用 `className` 覆盖变体视觉类。
5. 补行为测试（含可访问角色/标签与浮层键盘/焦点）；Token、组件或约定变化时同步更新 `docs/DESIGN_SYSTEM.md` 与 `.zh-CN.md`。
6. 提交前运行 `pnpm tsc -b`、`pnpm lint`、`pnpm format`、`pnpm test:run`。UI 改动需在浏览器/dev 运行时实际验证，检查亮暗主题与可用的平台行为。

## 迁移范围与约束

已迁移的应用界面：`App`、`Toolbar`、`MoreMenu`、`WindowControls`、`WindowResizeHandles`、`Sidebar`、`OutlineTree`、`StatusBar`、`FileTree`、`FileTreeItem`、`InlineNameInput`、`SettingsDialog`、`Dialog`、`AboutDialog`、`TableDialog`、`AdmonitionDialog`、`OpenFolderButton`、`ImageLightbox` 工具栏、`Menu/*` 以及编辑器外壳（`Editor`、`WysiwygEditor` 错误 UI）。

仍有意保留旧变量：`CodeMirrorEditor.tsx` 主题对象（白名单；将 `var(--editor-*)` 注入 CodeMirror 主题）与 `globals.css` 中的领域 CSS。

强制检查：

- `designGuard.test.ts`：扫描 `src/components/**/*.tsx` 与 `src/App.tsx`；禁止十六进制颜色、Tailwind 调色板色、静态内联字号/字体、静态内联颜色字面量、任意 px/var/hex 值、组件级 `dark:` 类、原始 `var(--*)`（白名单：CodeMirrorEditor）、原生交互元素（白名单：`ui/` 原语、菜单原语、WindowControls、AdmonitionDialog 预览）。
- `designTokens.test.ts`：校验每个 `@theme inline` 的 `var()` 引用可解析、所有语义颜色/阴影在 `:root` 与 `.dark` 双侧存在、旧别名动态解析且不在 `.dark` 分叉、Windows 标题栏按钮覆盖存在。
- 单元测试覆盖 `Button`、`IconButton`、`TextField`、`Checkbox`、`Radio`、`SegmentedControl`、`Tabs`、`Modal`（portal、焦点陷阱/恢复、关闭路径）。

## 已知缺口

- 尚无组件目录/预览页或视觉回归快照；亮暗与平台验收仍依赖人工/浏览器检查。
- 未实现 CSS 主题包 / 自定义主题编辑；主题仅亮色/暗色/跟随系统。
- 菜单键盘导航（方向键 / Alt 助记符）尚未在 MenuPanel/MenuBar/Dropdown/ContextMenu 中实现。
- Windows 高对比度 / `forced-colors` 与 Linux 各桌面环境差异尚未专门适配或测试。
- `globals.css` 领域样式仍包含局部 hex 值（代码高亮、Admonition 调色板、图片查看器遮罩几何）；它们与应用组件隔离，但尚未完全 Token 化。
- 平台标题栏按钮尺寸由 Token 与单元测试保障；真实 Windows/Linux 视觉验收仍需对应平台贡献者参与。
