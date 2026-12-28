## Summary / 概述

<!-- What does this PR do? / 这个 PR 做了什么？ -->
<!-- Related issue (optional, e.g. "Closes #123") / 关联 issue（可选，如 "Closes #123"）： -->

## Type / 类型

- [ ] Bug fix / 修复
- [ ] New feature / 新功能
- [ ] Refactor / 重构
- [ ] Docs / 文档
- [ ] Tests / 测试
- [ ] Chore / 工程化

## Checklist / 检查清单

<!-- Check items that apply; leave N/A items unchecked or mark (N/A). / 勾选适用的项；不适用的可留空或注明 (N/A)。 -->

- [ ] `pnpm tsc -b` passes（必须是 `tsc -b`，不是 `tsc --noEmit`）
- [ ] `pnpm lint` and `pnpm format:check` pass
- [ ] `pnpm test:run` passes; new logic has tests / 新逻辑已补测试
- [ ] Added UI strings are in both `en.json` and `zh-CN.json` (N/A if none added) / 新增 UI 文案已同步到 `en.json` 和 `zh-CN.json`（未新增文案可不勾）
- [ ] Applicable bilingual docs are updated in pairs (`*.md` ↔ `*.zh-CN.md`, `docs/index.html` ↔ `index.zh-CN.html`) (N/A if none) / 适用文档已双语同步（不涉及可不勾）
- [ ] New syntax capability comes with an `examples/` file (N/A if not new syntax) / 新语法已在 `examples/` 加示例（非新语法可不勾）
- [ ] `cargo fmt --check` and `cargo check --locked` pass for `src-tauri/` changes (N/A if Rust unchanged) / `src-tauri/` 有改动时 `cargo fmt --check` 与 `cargo check --locked` 通过（未改 Rust 可不勾）
