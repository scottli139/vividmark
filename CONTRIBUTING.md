# Contributing to VividMark

**English | [简体中文](CONTRIBUTING.zh-CN.md)**

Thanks for your interest in contributing! VividMark is an open-source, Typora-like Markdown editor built with Tauri 2 + React 19 + TypeScript. All kinds of contributions are welcome — bug reports, features, docs, tests, and translations.

> 🤖 **AI-assisted contributions are welcome.** This project is 100% AI-built. Feel free to use Claude Code, Kimi CLI, Cursor or any other assistant — `AGENTS.md` at the repo root is a ready-made context file written exactly for that purpose. The only bar is that CI passes.

## Getting Started

Prerequisites:

- **Node.js 20+** and **pnpm 10** (recommended via Corepack: run `corepack enable` first; lockfile v9 requires pnpm 9+, and CI pins pnpm 10 — pnpm 8 is incompatible).
- **For desktop dev (`pnpm tauri:dev`) only**: a stable **Rust** toolchain via rustup (`src-tauri/Cargo.toml` requires Rust >= 1.77.2), plus your OS WebView build dependencies:
  - Ubuntu/Debian: `sudo apt-get update && sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf`
  - Other Linux distros / Windows: see the official [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/).
  - Browser dev (`pnpm dev`), unit tests, typecheck, lint, and browser E2E do **not** need Rust or Linux system libraries.

Fork `scottli139/vividmark` on GitHub first — external contributors do not have push access to the upstream repository:

```bash
# Clone YOUR fork (replace <your-username>), then add upstream as a second remote:
git clone https://github.com/<your-username>/vividmark.git
cd vividmark
git remote add upstream https://github.com/scottli139/vividmark.git
pnpm install

# Cut a branch from the latest upstream main:
git fetch upstream
git switch -c my-change upstream/main

pnpm dev          # Vite dev server only (browser, no Tauri)
pnpm tauri:dev    # Full desktop app (frontend + Rust; needs Rust + OS WebView deps above)
```

Push branches to `origin` (your fork) and open a PR targeting `scottli139/vividmark` branch `main`.

## Before You Commit

Core frontend checks enforced by CI:

```bash
pnpm tsc -b       # Type check. Must be `tsc -b` (solution-style tsconfig);
                  # `tsc --noEmit` checks nothing here. (`pnpm build` also runs it.)
pnpm lint         # ESLint
pnpm format:check # Prettier check (or `pnpm format` to auto-fix; covers src/**/*.{ts,tsx,css,json})
pnpm test:run     # Unit tests (Vitest)
```

Run extra checks depending on what you changed:

- **UI / editor interaction changes** → run `pnpm test:e2e` (Playwright; also runs in CI's required `E2E Tests` job on every PR):
  - Runs in a browser against the Vite dev server — no Tauri/Rust build needed.
  - Requires **Google Chrome** installed locally (`playwright.config.ts` uses `channel: 'chrome'`, so `playwright install chromium` alone is not enough; run `pnpm exec playwright install chrome` if Chrome is missing).
  - Browser E2E has no real Rust file backend: file dialogs and `invoke` don't write to your OS disk unless mocked, so assert UI/store state or mocked IPC calls rather than real files on disk.
  - The command prints results in the terminal and exits (`html` reporter uses `open: 'never'`). To inspect a failed run's HTML report afterwards, run `pnpm exec playwright show-report`.
- **Rust changes (`src-tauri/`)** → run `cd src-tauri && cargo fmt --check && cargo check --locked` (CI's required `Rust Check` job enforces both on Linux; run `cargo fmt` in `src-tauri/` to auto-format if the format check fails).

Tips:

- Unused variables fail CI — prefix with `_` (e.g. `_match`)
- Tauri calls in unit tests need mocks from `src/test/mocks/tauri.ts`

## Commit Convention

Use a conventional prefix and a concise English summary. Commit messages must be written in English:

```
feat: integrate find and replace into WYSIWYG
fix: exclude code block comments from the outline
docs: update README screenshots
test / chore / style / refactor: ...
```

Version bumps and releases are maintainer-only (`chore: bump version` + `v*` tag).

## Pull Requests

1. Fork, branch from `upstream/main`, keep the diff focused — one change per PR
2. Fill in the PR template; link a related issue if there is one (not required for self-contained bug fixes)
3. Make sure all required CI checks (`Lint`, `Type Check`, `Unit Tests`, `Rust Check`, `E2E Tests`) pass — branch protection requires all five before merging
4. Small PRs get reviewed fast; large refactors should be discussed in an issue or [Discussions](https://github.com/scottli139/vividmark/discussions) first

### CI Status, Approvals, and Re-runs (Fork PRs)

- **First-time contributor approval**: GitHub holds Actions runs on a first-time external contributor's PR until a maintainer clicks **Approve and run** (shows as `action_required` or pending status). This is expected, not a failure. Leave a comment to ping the maintainer if it sits for a while.
- **Platform flakes and 0-job failures**: if a workflow fails before creating any jobs (e.g., "workflow file issue" with 0 jobs, or stuck in queue for hours) and your PR did not modify `.github/workflows/`, it is usually a GitHub Actions platform hiccup, not your code. Fork contributors **cannot click Re-run jobs** on upstream workflow runs — comment on the PR asking the maintainer to re-run instead of pushing empty commits.
- **Keeping your branch up to date**: use the **Update branch** button on the PR page, or merge/rebase `upstream/main` locally and push to your fork.

## House Rules Worth Knowing

- **Single source of truth is Markdown source.** WYSIWYG (Milkdown/ProseMirror) and Source (CodeMirror 6) must round-trip losslessly — there are tests locking this in
- **Bilingual by convention**: update these pairs together: `README.md`, `PLAN.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/implementation-notes.md`, and `docs/DESIGN_SYSTEM.md` with their `.zh-CN` counterparts; also `docs/index.html` ↔ `docs/index.zh-CN.html`. UI strings go into `src/i18n/locales/en.json` **and** `zh-CN.json`
- **New syntax / rendering capability** → also add an example file under `examples/` (kebab-case, see `math-formulas.md`)
- Deep architecture notes, known pitfalls and the full Tauri command/shortcut tables live in `docs/implementation-notes.md` — use the Task Routing table in `AGENTS.md` to find the relevant section before changing code

## Where to Start

- Issues labeled [`good first issue`](https://github.com/scottli139/vividmark/labels/good%20first%20issue) — scoped, documented, newcomer-friendly
- Issues labeled [`help wanted`](https://github.com/scottli139/vividmark/labels/help%20wanted) — bigger pieces the maintainer would love help with
- `PLAN.md` shows the roadmap if you want to propose something new

Questions? Ask in [GitHub Discussions → Q&A](https://github.com/scottli139/vividmark/discussions/categories/q-a) — open-ended usage questions and ideas are welcome there. Please use [Issues](https://github.com/scottli139/vividmark/issues) for reproducible bugs and concrete feature proposals (you can still file an issue with the `question` label if you prefer).
