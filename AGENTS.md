# VividMark - Agent Guide

**English | [简体中文](AGENTS.zh-CN.md)**

This is the entry point for AI coding agents. Keep it limited to cross-task rules and navigation. Read the linked domain notes before changing code; task progress belongs in `PLAN.md`, and implementation details belong in `docs/implementation-notes.md`.

## Project Overview

**VividMark** is a Typora-inspired Markdown editor built with **Tauri 2 + React 19 + TypeScript**. It has four view modes: WYSIWYG (Milkdown/ProseMirror), Source and Split (CodeMirror 6), and Preview (markdown-it). Markdown source is the single source of truth.

- `src/components/`: editors, sidebar, toolbar, menus, dialogs, and shared UI
- `src/hooks/`, `src/stores/`, `src/lib/`: application behavior, Zustand state, and pure/domain logic
- `src/i18n/`, `src/styles/`, `src/test/`: locales, design tokens/global styles, and test support
- `src-tauri/`: Rust commands, native menus/windows, capabilities, and platform integration
- `e2e/`: Playwright specs; `examples/`: syntax fixtures and manual acceptance documents
- `docs/`: implementation knowledge, requirements, plans, and the project website

Use `package.json`, `src-tauri/Cargo.toml`, and the source code as authorities for versions and current behavior.

## Commands

```bash
pnpm dev             # Vite dev server only
pnpm tauri:dev       # Full Tauri development (frontend + Rust)
pnpm build           # Frontend production build
pnpm tauri:build     # Full app build

pnpm test            # Vitest watch mode
pnpm test:run        # Unit tests once
pnpm test:coverage   # Coverage report
pnpm test:e2e        # Playwright E2E (Vite browser runtime, not Tauri)

pnpm lint / lint:fix # ESLint
pnpm format / format:check  # Prettier for source files
```

Before committing, run `pnpm tsc -b` → `pnpm lint` → `pnpm format` → `pnpm test:run`. Use `tsc -b`, **not** `tsc --noEmit`: the root tsconfig uses solution-style references, and the latter checks no files. Run relevant E2E specs for UI/editor changes and real desktop acceptance for native-only behavior.

## Global Working Rules

- Match existing naming, imports, and structural idioms. Formatting is enforced by Prettier/ESLint; tests live in `__tests__/` or `*.test.ts(x)` beside the code.
- Keep Markdown round trips lossless across Source and WYSIWYG. Unknown syntax must degrade without destroying source. Add regression coverage for parser/serializer changes.
- Keep both editor cores mounted and gate editor events plus `canUndo`/`canRedo` writes by `viewMode`; otherwise inactive editors can overwrite active state.
- Main state lives in `src/stores/editorStore.ts`. Treat its persist/migrate definitions as authoritative rather than duplicating field lists in documentation.
- Use `src/test/mocks/tauri.ts` for Tauri unit-test mocks and `e2e/sourceMode.ts` for Source-mode browser specs. Prefix intentionally unused TypeScript variables with `_`.
- Follow `docs/DESIGN_SYSTEM.md`: use semantic Tailwind utilities from `src/styles/tokens.css` and `src/components/ui/` primitives. Do not hardcode colors, use arbitrary px/`var()` values, add component-level `dark:` branches, or reference legacy CSS variables in components. Dark mode follows the `.dark` class on `documentElement`; rendered Markdown uses `.markdown-body`. Platform detection goes through `src/lib/platform.ts`; platform-specific chrome uses the root classes (`is-macos`/`is-windows`/`is-linux`) and tokens in `tokens.css`.
- Update both `src/i18n/locales/en.json` and `zh-CN.json` for UI strings. Register new languages in `src/i18n/index.ts`; use text language labels rather than emoji flags.
- Use `createLogger('Module')` from `src/lib/logger.ts` in frontend code and `tauri-plugin-log` in Rust instead of ad hoc logging.
- Do not add task-specific details to this file. Add them here only when they apply to most tasks, are not obvious from code/configuration, and prevent broad regressions; otherwise update the relevant implementation-notes section.

## Task Routing

Read the linked sections before changing the corresponding area. Dated notes explain implementation history; current code remains authoritative.

| Area                                                          | Required reading and key constraint                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Markdown syntax, Alerts, footnotes, math, typography, Mermaid | [Markdown Extension Implementation](docs/implementation-notes.md#markdown-extension-implementation). Keep preview/export and WYSIWYG semantics aligned; add an `examples/` fixture for new syntax.                                                                                                                                                                                                              |
| PlantUML and offline diagram rendering                        | [Local PlantUML Rendering](docs/implementation-notes.md#2026-08-14-plantuml-local-rendering-plantumlcore-teavm-engine-replacing-online-service) and the Mermaid subsection above it. Engines are stateful and must render serially; jsdom uses injected fakes.                                                                                                                                                  |
| Source/WYSIWYG cores, Enter, IME, formatting                  | [Current CodeMirror Foundation](docs/implementation-notes.md#2026-08-04-codemirror-6-editor-foundation-ux-improvements-p0p1), [Current WYSIWYG Implementation](docs/implementation-notes.md#2026-08-04-wysiwyg-implementation-milkdown-ux-improvement-p2), and the following IME section. Preserve source and prevent store/editor feedback loops.                                                              |
| Preview DOM, scrolling, outline, component events             | [Editor Architecture](docs/implementation-notes.md#editor-architecture), especially Cross-Component Event Routing and [React 19 innerHTML resets](docs/implementation-notes.md#react-19-unrelated-rerenders-reset-dangerouslysetinnerhtml-2026-08-17). Memoize preview HTML props and attach refs to scrollable containers.                                                                                     |
| Menus, shortcuts, context menus, clipboard                    | [Keyboard Shortcuts](docs/implementation-notes.md#keyboard-shortcuts), [Menus/Dock/File Associations](docs/implementation-notes.md#2026-08-07-p5-menu-completion--dock-menu--file-associations--drag-fixes), and [Editor Context Menus](docs/implementation-notes.md#2026-08-06-editor-context-menus-source--preview--wysiwyg). macOS/Linux use native-menu routing; Windows and browser use frontend handling. |
| Multi-window, Open With, titlebars, window permissions        | [Multi-Window Routing](docs/implementation-notes.md#2026-08-13-multi-window-typora-style-sdi-and-menu-rebuild-storm-investigation) and [Known Issues](docs/implementation-notes.md#known-issues). Use `set_window_title`, targeted Tauri events, and platform-specific window-creation paths.                                                                                                                   |
| File watching and cross-platform paths                        | [File Watching](docs/implementation-notes.md#2026-08-18-file-watching-automatic-reload-on-external-changes-phase-5-completion) and [Windows Path Handling](docs/implementation-notes.md#windows-path-handling). Suppress save echoes, pause auto-save during conflicts, and normalize `\` to `/` before path math.                                                                                              |
| PDF or static-site export                                     | [PDF Export in Detail](docs/implementation-notes.md#pdf-export-in-detail) and [Website Export](docs/implementation-notes.md#2026-08-13-export-as-website-static-site-package). Preserve relative assets and use async diagram inlining; keep platform fallbacks intact.                                                                                                                                         |
| UI, themes, menu primitives, titlebar layout                  | [Design System](docs/DESIGN_SYSTEM.md) and [Sidebar/Toolbar Improvements](docs/implementation-notes.md#2026-08-05-p4-sidebartoolbar-improvements-and-related-p3-items-thememenustitlebarfile-tree). Reuse `src/components/Menu/` and `src/components/ui/` primitives; keep the platform conventions and guard tests in `docs/DESIGN_SYSTEM.md` intact.                                                              |
| Tauri commands or logging                                     | [Tauri Commands](docs/implementation-notes.md#tauri-commands) and [Logging](docs/implementation-notes.md#logging). Register commands in `generate_handler![]` and map bridge fields to camelCase explicitly.                                                                                                                                                                                                    |
| CI, release, versioning, Linglong                             | [CI/CD and Release](docs/implementation-notes.md#cicd-and-release) plus `linglong/README.md`. Keep versioned files synchronized and follow platform signing/notarization rules.                                                                                                                                                                                                                                 |

## Documentation and Delivery

- `PLAN.md` / `PLAN.zh-CN.md`: the only task board; do not duplicate tasks here.
- `docs/implementation-notes.md` / `.zh-CN.md`: detailed architecture, pitfalls, commands, shortcuts, known issues, and release procedures.
- `docs/REQUIREMENTS.md`: requirements; `docs/DESIGN_SYSTEM.md` / `.zh-CN.md`: UI rules.
- `docs/session-log.md`: historical session records. Superseded research and paused plans are reference material, not current guidance.
- `CONTRIBUTING.md` / `.zh-CN.md`: human contributor setup, checks, PR process, and commit policy.

Keep these pairs synchronized when their content changes: `README.md`, `PLAN.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/implementation-notes.md`, and `docs/DESIGN_SYSTEM.md` with their `.zh-CN` counterparts; also synchronize `docs/index.html` with `docs/index.zh-CN.html`.

For user-visible features, update both README files. For new syntax/rendering capabilities, add a kebab-case example under `examples/` covering variants and edge cases. When a command, structure, or workflow convention changes, update the relevant documentation rather than copying the full detail into this entry point.

Write commit messages in English with a Conventional Commits prefix. AI-assisted commits append `Model: <model name>` using the model actually used; purely human commits add no trailer.
