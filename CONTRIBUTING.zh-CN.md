# 参与贡献 VividMark

**[English](CONTRIBUTING.md) | 简体中文**

感谢你有兴趣参与贡献！VividMark 是一个开源的类 Typora Markdown 编辑器，基于 Tauri 2 + React 19 + TypeScript。欢迎各种形式的贡献——bug 报告、新功能、文档、测试、翻译。

> 🤖 **欢迎使用 AI 辅助贡献。** 本项目 100% 由 AI 构建。你可以自由使用 Claude Code、Kimi CLI、Cursor 等工具——仓库根目录的 `AGENTS.md`（中文镜像 `AGENTS.zh-CN.md`）就是为 AI 助手准备好的上下文文件。唯一的标准是 CI 通过。

## 环境搭建

前置条件：

- **Node.js 20+** 和 **pnpm 10**（推荐用 Corepack 管理：先执行 `corepack enable`；lockfile 为 v9 格式，至少需要 pnpm 9，CI 固定使用 pnpm 10，pnpm 8 不兼容）。
- **仅桌面端开发（`pnpm tauri:dev`）需要**：通过 rustup 安装 stable **Rust** 工具链（`src-tauri/Cargo.toml` 要求 Rust >= 1.77.2），以及操作系统 WebView 构建依赖：
  - Ubuntu/Debian：`sudo apt-get update && sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf`
  - 其他 Linux 发行版 / Windows：见 [Tauri v2 官方前置依赖](https://v2.tauri.app/zh-cn/start/prerequisites/)。
  - 纯浏览器开发（`pnpm dev`）、单测、类型检查、lint、浏览器 E2E **不需要** Rust 或 Linux 系统库。

请先在 GitHub 上 Fork `scottli139/vividmark`——外部贡献者没有原仓库的 push 权限：

```bash
# 克隆你自己的 fork（替换 <your-username>），再把原仓库加为 upstream：
git clone https://github.com/<your-username>/vividmark.git
cd vividmark
git remote add upstream https://github.com/scottli139/vividmark.git
pnpm install

# 从最新的 upstream/main 切分支：
git fetch upstream
git switch -c my-change upstream/main

pnpm dev          # 仅 Vite 开发服务器（浏览器，无 Tauri）
pnpm tauri:dev    # 完整桌面应用（前端 + Rust；需要上述 Rust 与系统库）
```

分支推送到 `origin`（你的 fork），再向 `scottli139/vividmark` 的 `main` 分支发起 PR。

## 提交前检查

CI 强制要求的核心前端检查：

```bash
pnpm tsc -b       # 类型检查。必须用 `tsc -b`（solution 式 tsconfig），
                  # `tsc --noEmit` 在本项目检查不到任何文件（`pnpm build` 也会跑它）
pnpm lint         # ESLint
pnpm format:check # Prettier 检查（或 `pnpm format` 自动修复；覆盖 src/**/*.{ts,tsx,css,json}）
pnpm test:run     # 单元测试（Vitest）
```

按改动类型额外运行以下检查：

- **UI / 编辑器交互改动** → 跑 `pnpm test:e2e`（Playwright；CI 的必需检查 `E2E Tests` 也会在每个 PR 上运行）：
  - 跑在 Vite dev server 的浏览器环境里，**不需要** Tauri/Rust 构建。
  - 本地必须安装 **Google Chrome**（`playwright.config.ts` 使用 `channel: 'chrome'`，只执行 `playwright install chromium` 不够；缺 Chrome 时请运行 `pnpm exec playwright install chrome`）。
  - 浏览器 E2E 没有真实 Rust 文件后端：文件对话框和 `invoke` 默认不会写入你的系统磁盘——请断言 UI/store 状态或 mock 后的 IPC 调用，不要断言真实磁盘文件。
  - 命令会在终端打印结果并正常退出（`html` reporter 已配置 `open: 'never'`）。失败后想查看 HTML 报告可运行 `pnpm exec playwright show-report`。
- **Rust 改动（`src-tauri/`）** → 运行 `cd src-tauri && cargo fmt --check && cargo check --locked`（CI 的必需检查 `Rust Check` job 会在 Linux 上强制这两项；格式检查不通过时可在 `src-tauri/` 下运行 `cargo fmt` 自动格式化）。

提示：

- 未使用的变量会导致 CI 失败——加 `_` 前缀（如 `_match`）
- 单测中涉及 Tauri 调用时使用 `src/test/mocks/tauri.ts` 的 mock

## Commit 规范

约定式前缀 + 简明英文描述。Commit message 统一使用英文：

```
feat: integrate find and replace into WYSIWYG
fix: exclude code block comments from the outline
docs: update README screenshots
test / chore / style / refactor: ...
```

版本号提升与发布仅由维护者操作（`chore: bump version` + `v*` tag）。

## Pull Request 流程

1. Fork 后从 `upstream/main` 切分支，保持 diff 聚焦——一个 PR 只做一件事
2. 填写 PR 模板；有关联 issue 可以链接（自包含的小 bug 修复不强制要求先开 issue）
3. 确保全部必需 CI 检查（`Lint`、`Type Check`、`Unit Tests`、`Rust Check`、`E2E Tests`）通过——分支保护要求这五项全部通过才能合并
4. 小 PR 评审快；大型重构请先在 issue 或 [Discussions](https://github.com/scottli139/vividmark/discussions) 中讨论

### CI 状态、审批与重跑（Fork PR 必读）

- **首次贡献者审批**：首次向本仓库提 PR 的外部贡献者，GitHub Actions 会处于等待维护者点击 **Approve and run** 的状态（显示为 `action_required` 或 pending）。这是平台安全策略，不是代码错误。如果等得久，在 PR 下留言提醒维护者即可。
- **平台抽风与 0 job 失败**：如果 workflow 在创建任何 job 之前就失败（例如报 "workflow file issue" 但 jobs 为 0，或排队数小时后失败），而你的 PR **没有改 `.github/workflows/`**，通常是 GitHub Actions 平台故障而非你的代码问题。fork 贡献者**没有权限点击上游 workflow 的 Re-run jobs**——在 PR 下留言请维护者重跑即可，不用推空 commit 或改代码。
- **同步主干更新**：可以直接点 PR 页面的 **Update branch** 按钮（已开启），或本地 merge/rebase `upstream/main` 后推送到你的 fork。

## 值得了解的约定

- **Markdown 源码是唯一事实来源。** WYSIWYG（Milkdown/ProseMirror）与源码（CodeMirror 6）之间必须往返无损——有测试锁定这一点
- **双语同步约定**：`README.md`、`PLAN.md`、`AGENTS.md`、`CONTRIBUTING.md`、`docs/implementation-notes.md`、`docs/DESIGN_SYSTEM.md` 与各自的 `.zh-CN` 版本必须成对更新；`docs/index.html` ↔ `docs/index.zh-CN.html` 也必须同步；UI 文案要同时进 `src/i18n/locales/en.json` 和 `zh-CN.json`
- **新语法 / 新渲染能力** → 同步在 `examples/` 下添加示例文件（kebab-case，参考 `math-formulas.md`）
- 架构细节、已知踩坑、Tauri 命令与快捷键一览表都在 `docs/implementation-notes.zh-CN.md`——修改代码前，通过 `AGENTS.zh-CN.md` 的「任务路由」表找到对应章节

## 从哪里开始

- [`good first issue`](https://github.com/scottli139/vividmark/labels/good%20first%20issue) 标签下的 issue——边界清晰、带实现提示、对新人友好
- [`help wanted`](https://github.com/scottli139/vividmark/labels/help%20wanted) 标签——维护者希望有人帮忙的较大事项
- 想看路线图或提议新方向：`PLAN.zh-CN.md`

有疑问？欢迎到 [GitHub Discussions → Q&A](https://github.com/scottli139/vividmark/discussions/categories/q-a) 提问交流（开放性的使用问题和新想法都可以发这里）。可复现的 bug 和明确的功能提案请开 [Issue](https://github.com/scottli139/vividmark/issues)（也仍允许开带 `question` 标签的 issue）。
