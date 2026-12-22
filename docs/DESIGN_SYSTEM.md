# VividMark Design System

**English | [简体中文](DESIGN_SYSTEM.zh-CN.md)**

VividMark uses a lightweight, zero-dependency design system: **Tailwind CSS 4 + CSS design tokens + shared React components**. The goal is to preserve a restrained, dense Typora-inspired desktop interface while giving colors, typography, dimensions, platform chrome, and component behavior a single source of truth.

This document follows the agent-readable `DESIGN.md` structure: overview, tokens, layout, platform behavior, component specs with states, Do's and Don'ts, iteration guide, and known gaps. Current code remains authoritative.

## Overview

VividMark is a desktop Markdown editor, not a marketing site. Its visual language is **quiet chrome, loud content**: the editing surface stays neutral and low-contrast, while Markdown rendering (headings, links, admonitions, code, diagrams, math) carries the color. The application chrome uses flat surfaces, hairline borders, compact controls, and minimal elevation; only modals and floating menus lift off the page.

**Key characteristics:**

- Neutral grayscale chrome with one accent (blue) for actions, selection, focus, and active tabs.
- Full light/dark parity through semantic tokens; business components never branch on `.dark`.
- Compact desktop density: 24px status bar, 48px titlebar/toolbar, 24/28/32/36px control heights.
- Shared primitives live in `src/components/ui/`; specialized interaction roles live in `src/components/Menu/` and platform chrome components.
- Platform conventions are preserved: macOS native traffic lights and native menu, Windows custom caption buttons and embedded menubar, Linux frameless titlebar with native menu.
- Markdown/highlight/admonition domain styles stay isolated in `globals.css` and consume the same semantic variables.

## File Responsibilities

| Location | Responsibility |
| --- | --- |
| `src/styles/tokens.css` | Single source of design tokens: Tailwind theme mapping, raw semantic values, typography, spacing, radii, control heights, motion, elevation, z-index, platform chrome tokens, token-backed utilities |
| `src/styles/globals.css` | Global base styles, selection, reduced-motion handling, and domain styles for Markdown, code highlighting, admonitions, and the image viewer |
| `src/components/ui/` | Business-neutral shared components |
| `src/components/Menu/` | Specialized menu primitives for dropdowns, context menus, and the custom menubar |
| `src/lib/platform.ts` | Platform detection helpers (`isMacOS`, `isWindows`, `isLinux`, plus desktop variants) |
| `src/components/__tests__/designGuard.test.ts` | Static checks for hardcoded styles, raw CSS variables, dark branches, and raw interactive controls |
| `src/components/__tests__/designTokens.test.ts` | Token parity checks: theme mappings resolve, light/dark values are explicit, legacy aliases point to semantic tokens, platform overrides exist |

## Colors

Use semantic Tailwind utilities in components. Raw CSS variables are the implementation layer; legacy names remain aliases for `globals.css`, existing editor themes, and exported sites.

| Semantics | Tailwind utility | Raw token | Light | Dark |
| --- | --- | --- | --- | --- |
| Page / editor background | `bg-background` | `--app-bg` | `#ffffff` | `#1a1a1a` |
| Sidebar / primary surface | `bg-surface` | `--app-surface` | `#f8f8f8` | `#141414` |
| Toolbar background | `bg-toolbar` | `--app-toolbar` | `#fafafa` | `#1f1f1f` |
| Border / divider | `border-border` | `--app-border` | `#e5e5e5` | `#333333` |
| Strong border | `border-border-strong` | `--app-border-strong` | `#d1d5db` | `#4a4a4a` |
| Primary text | `text-foreground` | `--text-primary` | `#1a1a1a` | `#e5e5e5` |
| Secondary text | `text-secondary` | `--text-secondary` | `#6b7280` | `#9ca3af` |
| Placeholder / muted text | `text-muted` | `--text-muted` | `#9ca3af` | `#6b7280` |
| Accent / focus / selection | `bg-accent`, `text-accent`, `border-accent` | `--accent-color` | `#0066cc` | `#4da6ff` |
| Accent hover | `hover:bg-accent-hover` | `--accent-hover` | `#0057b3` | `#66b5ff` |
| Accent soft fill | `bg-accent-soft` | `--accent-soft` | `rgb(0 102 204 / 15%)` | `rgb(77 166 255 / 18%)` |
| Text on accent | `text-on-accent` | `--on-accent` | `#ffffff` | `#ffffff` |
| Neutral hover / active | `bg-hover`, `bg-active` | `--hover-bg`, `--active-bg` | `#e5e7eb`, `#ffffff` | `#2c3846`, `#374151` |
| Destructive action | `bg-danger`, `text-danger` | `--danger-color` | `#e81123` | `#e81123` |
| Destructive hover | `hover:bg-danger-hover` | `--danger-hover` | `#c90e1e` | `#f03444` |
| Destructive soft fill | `bg-danger-soft` | `--danger-soft` | `rgb(232 17 35 / 12%)` | `rgb(232 17 35 / 20%)` |
| Success / warning / info | `text-success`, `text-warning`, `text-info` | `--success-color`, `--warning-color`, `--info-color` | `#1a7f37`, `#9a6700`, `#0969da` | `#3fb950`, `#d4a72c`, `#58a6ff` |
| Modal overlay | `bg-overlay` | `--overlay-color` | `rgb(0 0 0 / 50%)` | `rgb(0 0 0 / 50%)` |
| Focus ring | `ring-focus`, `border-focus` | `--focus-ring-color` | `#0066cc` | `#4da6ff` |
| Text selection | global `::selection` | `--selection-bg` | `rgb(0 102 204 / 20%)` | `rgb(77 166 255 / 25%)` |
| Mark highlight | domain CSS | `--mark-bg`, `--mark-text` | `#fff3a3`, `#1a1a1a` | `#7c6408`, `#f5f5f5` |

Rules:

- Semantic tokens are defined explicitly in both `:root` and `.dark`; components never add `.dark` variants for theme color.
- Legacy aliases (`--editor-bg`, `--editor-text`, `--editor-border`, `--sidebar-bg`, `--toolbar-bg`, `--color-text`, `--color-text-secondary`, `--color-text-muted`) are declared once in `:root` as `var(--semantic)` references. They resolve dynamically in dark mode; new component code must not use them directly.
- Opacity modifiers on semantic tokens are allowed when the design intent is a tint (for example `bg-border/30`, `hover:bg-border/50`). Prefer a dedicated token when the tint becomes a repeated pattern.

### Elevation and Layering

| Token | Tailwind utility | Value | Use |
| --- | --- | --- | --- |
| `--elevation-control` | `shadow-control` | light `0 1px 2px rgb(0 0 0 / 10%)`; dark 30% | Selected segmented-control thumb, small raised controls |
| `--elevation-menu` | `shadow-menu` | light `0 4px 12px rgb(0 0 0 / 15%)`; dark `0 4px 16px rgb(0 0 0 / 40%)` | Menus, drop overlay card, lightbox toolbar |
| `--elevation-modal` | `shadow-overlay` | two-layer soft shadow (dark heavier) | Modal panels |

Z-index tokens (`z-menu`, `z-modal`, `z-resize`, `z-lightbox`) map to 50 / 50 / 40 / 60. Modals render through a portal on `document.body`; the lightbox sits above modals.

## Typography

- `--font-ui` → Tailwind `font-sans`: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Noto Sans CJK SC', 'Source Han Sans SC', ...`
- `--font-code` → Tailwind `font-mono`: `'Courier New', 'Courier', 'Noto Sans Mono CJK SC', 'DejaVu Sans Mono', monospace`
- Tailwind default sizes align with tokens: `text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20. Custom sizes: `text-2xs` (11px, line-height 1.5) and `text-compact` (13px, line-height 1.5).

| Token | Size | Weight | Typical use |
| --- | --- | --- | --- |
| `text-2xs` | 11px | 500 | Uppercase section labels (sidebar "Recent Files", folder header), tracking-wider |
| `text-xs` | 12px | 400–500 | Status bar, menu shortcuts, tab labels, canvas zoom, compact buttons |
| `text-compact` | 13px | 400–500 | Dense tree/outline/recent rows, compact text fields |
| `text-sm` | 14px | 400–500 | Default body/control text, menu items, dialogs, standard buttons |
| `text-base` | 16px | 500 | Settings dialog title |
| `text-lg` | 18px | 600 | Insert dialog titles, About title |
| `text-xl` | 20px | 400+ | Reserved for Markdown/domain content; not chrome |

Editor zoom (`WysiwygEditor`, `CodeMirrorEditor`) calculates font sizes dynamically from the zoom level; dynamic inline styles for editor content and geometry are intentional exceptions.

## Layout and Density

- Spacing follows a 4px grid (`--space-1`…`--space-8` → Tailwind `p-1`…`p-8` equivalents).
- Control heights (`--control-height-*`) map to Tailwind spacing tokens `h-control-xs` / `h-control-sm` / `h-control-md` / `h-control-lg` and `w-control-*`:
  - `xs` 24px — status bar controls, dense icon buttons
  - `sm` 28px — compact buttons/fields, sidebar and tree rows
  - `md` 32px — standard buttons, fields, lightbox toolbar
  - `lg` 36px — relaxed controls (reserved)
- Titlebar / toolbar height 48px (`h-titlebar`); status bar 24px (`h-6`); sidebar width 180–400px with 224px default (persisted, clamped in store); resize handle 1px hit area with cursor feedback.
- Breakpoint token `compact: 760px` (`--breakpoint-compact`) — the centered desktop title hides below this width to avoid collisions with controls.
- Radii: `rounded-xs` 2px, `rounded-sm` 4px, `rounded-md` 6px (buttons/fields/rows), `rounded-lg` 8px (menus/modals), `rounded-xl` 10px; `rounded` uses the default 4px.
- Motion: `duration-fast` 150ms (default for hover/color transitions), `duration-normal` 200ms. Global `prefers-reduced-motion: reduce` collapses animations/transitions.

## Platform Behavior

Platform differences are product requirements, not inconsistencies to erase. Detection belongs in `src/lib/platform.ts`; do not read `navigator.platform` ad hoc in components.

`App` marks `documentElement` with `is-macos`, `is-windows`, or `is-linux` when running as a Tauri desktop window. Browser dev/E2E has no platform class and uses defaults. Platform chrome tokens update under `:root.is-windows`.

| Surface | macOS desktop | Windows desktop | Linux desktop | Browser dev / E2E |
| --- | --- | --- | --- | --- |
| Window frame | Native decorations; fused titlebar (`hiddenTitle`, custom centered filename) | Frameless; toolbar acts as titlebar | Frameless; toolbar acts as titlebar | Browser chrome |
| Titlebar spacing | `pl-titlebar-mac` reserves 78px for native traffic lights | Centered filename fills remaining space | Centered filename flex-1 basis-0 with `max-w-[50%]` to stay centered between button groups | No centered title |
| Menu bar | Native OS menu (no in-app MenuBar) | Custom `MenuBar` embedded in toolbar | Native OS menu (accelerators handled by OS) | Custom `MenuBar` |
| Window controls | Native traffic lights (never rendered by app) | Custom `WindowControls`: minimize / maximize / close, 46×32px buttons, 10px glyphs, close hover uses danger red | Custom `WindowControls`: compact 36×28px buttons, 12px glyphs, close hover uses danger red | Not rendered |
| Resize | Native window border | `WindowResizeHandles` edge/corner hit areas (`startResizeDragging`) | Same as Windows (GTK window manager takes over) | Not rendered |
| Shortcuts | `Cmd` labels | `Ctrl` labels | `Ctrl` labels | `Cmd` on macOS UA, `Ctrl` elsewhere |
| File manager wording | "Reveal in Finder" | "Reveal in File Manager" | "Reveal in File Manager" | Browser default |
| Titlebar drag | `data-tauri-drag-region`; Rust `set_window_title` re-centers traffic lights | `data-tauri-drag-region`; double-click maximize handled by Tauri drag script | Same as Windows | Inert |

Rules:

- Keep macOS's native traffic lights and menu bar; do not emulate them. Keep Windows/Linux frameless caption controls; do not replace them with a native decoration toggle.
- Preserve platform control conventions: Windows caption buttons are wider (46px) with a smaller glyph; Linux uses compact buttons. Close buttons turn `bg-danger` with `text-on-accent` on hover so destructive intent is unmistakable.
- Close always routes through `window.close()` so unsaved-change confirmation stays on the same path as the OS close button.
- Center-title layout math must keep working in narrow windows; use the `compact` breakpoint and max-width constraints.
- Platform-specific chrome is implemented in `Toolbar`, `WindowControls`, `WindowResizeHandles`, and `MenuBar`; shared primitives stay platform-agnostic. Titles/aria labels come from i18n in both locales.
- The only platform-styled tokens currently are window-control dimensions (`--window-control-width/height/icon-size`). Add tokens rather than component branches for new platform measurements.
- High-contrast/forced-colors and Linux desktop-environment variations are tracked in Known Gaps.

## Shared Components

Import primitives from `src/components/ui`. These are browser/DOM primitives; `src/components/Menu/` remains the specialized menu layer.

### Button

```tsx
<Button onClick={handleSave}>Save</Button>
<Button variant="secondary" onClick={onClose}>Cancel</Button>
<Button variant="ghost" size="xs">Clear</Button>
<Button variant="danger">Delete</Button>
<Button variant="link" onClick={openWebsite}>GitHub</Button>
<Button variant="secondary" size="icon" aria-label="Add">+</Button>
```

- Variants: `primary` (default, accent fill), `secondary` (border + background), `ghost` (text + hover fill), `danger` (danger fill), `link` (accent text link, no fixed height/padding).
- Sizes: `xs` 24px, `sm` 28px, `md` 32px (default), `icon` 32×32px. `link` ignores size dimensions.
- States: hover changes background/color; active uses the pressed token where applicable; focus-visible shows a 2px `ring-focus` with background offset; disabled uses `opacity-50` and `cursor-not-allowed`.
- Defaults to `type="button"`, supports `ref`, and forwards native button attributes.

### IconButton

```tsx
<IconButton aria-label={t('sidebar.clear')} onClick={onClear}>
  <svg className="h-4 w-4">…</svg>
</IconButton>
<IconButton size="xs" active={showSidebar} aria-label="Toggle sidebar">…</IconButton>
```

- `aria-label` is required by the prop type; pass `title` when a tooltip is desired.
- Variants: `ghost` (default), `secondary`, `danger` (neutral idle, danger hover with white icon — used for close affordances).
- Sizes: `xs` 24px, `sm` 28px (default), `md` 32px.
- `active` switches the icon color to accent for toggle buttons (status bar sidebar toggle).

### TextField

```tsx
<TextField value={title} onChange={(event) => setTitle(event.target.value)} />
<TextField inputSize="sm" leadingIcon={<SearchIcon />} placeholder={t('fileTree.filterPlaceholder')} />
<TextField invalid aria-label={t('dialog.rows')} type="number" />
```

- Sizes: `sm` 28px with `text-compact`; `md` 32px with `text-sm`.
- `inputSize` avoids conflicting with the native `size` attribute.
- `invalid` sets `aria-invalid` and a danger border.
- `leadingIcon` renders an icon inside a relative wrapper and automatically applies left padding; the ref still targets the input.
- Focus: accent border plus a soft accent ring; disabled uses reduced opacity; placeholder uses `text-muted`.

### Checkbox and Radio

```tsx
<Checkbox checked={showSidebar} onChange={toggleSidebar} label={t('settings.showSidebar')} />
<Radio name="settings-language" checked={language === 'en'} onChange={selectEnglish} label="English" />
```

Both wrap a native input and label in one hoverable row (`text-sm`, `rounded`, `hover:bg-hover`), use `accent-accent` for the control fill, and expose a focus-visible ring. They preserve native keyboard and accessibility semantics.

### SegmentedControl

```tsx
<SegmentedControl
  options={themeOptions}
  value={themeMode}
  onChange={setThemeMode}
  aria-label={t('settings.appearance')}
/>
```

Options are `{ value, label }`; selected segment uses `bg-active text-foreground shadow-control`, unselected uses secondary text with hover fill. Buttons expose `aria-pressed`; the container is `role="group"`.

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

Underline tabs with `role="tablist"` / `role="tab"`, `aria-selected`, active accent text and 2px accent bottom border. Used by the sidebar Files/Outline switcher.

### Modal

```tsx
<Modal onClose={close} className="w-96" aria-label={t('settings.title')}>
  <ModalContent />
</Modal>
```

- Renders through `createPortal` into `document.body`; mount only while open.
- Standardizes overlay (`bg-overlay`), panel surface/border/radius/shadow, `role="dialog"`, `aria-modal`, focus trap (Tab/Shift+Tab wraps within the dialog), initial focus into the dialog, focus restore on close, Escape-to-close, and overlay-click-to-close.
- Callers provide the title, content, and footer; business shortcuts (Enter to confirm, Mod+Enter to insert) stay in the caller (`Dialog`, `TableDialog`, `AdmonitionDialog`).
- Use `aria-label` for simple dialogs; add `aria-labelledby` when a visible heading should name the dialog.

### Specialized Components

- **Menu primitives** (`src/components/Menu/`): `MenuPanel`, `Dropdown`, `ContextMenu`, `MenuBar`. Menu items use semantic tokens (`bg-background`, `border-border`, `hover:bg-border/50`, `shadow-menu`, `z-menu`), support checked/disabled/profile shortcuts, one-level submenus, and viewport-aware positioning. Raw buttons are allowed here because menu semantics (`role="menu"`, `menuitem`, `menuitemcheckbox`) differ from normal buttons.
- **WindowControls** (`src/components/Toolbar/WindowControls.tsx`): platform-specific minimize/maximize/close; uses platform tokens and routes close through `window.close()`.
- **AdmonitionDialog type grid**: renders miniature `.admonition` previews using domain CSS; raw preview buttons are intentionally allowlisted.
- **ImageLightbox toolbar**: built from `IconButton` and semantic utilities; the overlay/viewport/content geometry stays in `globals.css` as domain styling with `--z-lightbox`.

## Domain Styles

Markdown rendering, code highlighting, Admonition palettes, and image-viewer geometry remain in `src/styles/globals.css` (Principle: domain styles stay separate). They consume the same raw semantic tokens (via legacy aliases where stable) and switch with `.dark`. Do not move domain palette hex values into application control components; new application UI must use the semantic Tailwind utilities above.

## Do's and Don'ts

### Do

- Use semantic utilities: `bg-background`, `bg-surface`, `bg-toolbar`, `border-border`, `text-foreground`, `text-secondary`, `text-muted`, `text-accent`, `bg-hover`, `bg-active`, `bg-danger`, `text-danger`, `ring-focus`.
- Use `text-compact` for dense 13px lists/trees and `text-2xs` for 11px uppercase section labels; use `text-xs` / `text-sm` elsewhere.
- Use `h-control-*` / `w-control-*` utilities for control sizing; use `duration-fast` for hover transitions.
- Use shared primitives (`Button`, `IconButton`, `TextField`, `Checkbox`, `Radio`, `SegmentedControl`, `Tabs`, `Modal`) before writing raw elements.
- Keep platform chrome in platform-aware components and tokens; verify layouts for macOS traffic lights, Windows menubar + caption buttons, and Linux centered title.
- Add a semantic token when a new color, shadow, radius, or platform measurement is genuinely needed; update `tokens.css`, tests, and both language docs together.
- Add behavior tests for new primitives; run `designGuard.test.ts` and `designTokens.test.ts` for every UI change.

### Don't

- Don't hardcode hex/rgb/hsl colors, Tailwind palette colors (`gray-500`, `red-500`, …), or static inline `fontSize` / `fontFamily`.
- Don't use arbitrary values like `text-[13px]`, `h-[var(--control-height-md)]`, or `[var(--...)]` in components; use the token-backed utilities.
- Don't reference legacy CSS variables (`var(--editor-bg)` etc.) in components; only the allowlisted CodeMirror theme object and domain CSS may use them.
- Don't add `.dark` / `dark:` color branches in business components; theme changes are token-level.
- Don't place the primary accent on large surfaces or body text; reserve it for actions, focus, selection, and active state.
- Don't emulate macOS traffic lights on Windows/Linux or replace native macOS/Linux menus with the custom menubar.
- Don't use raw `<button>` / `<input>` / `<select>` / `<textarea>` outside `src/components/ui/`, menu primitives, WindowControls, and the allowlisted Admonition preview.
- Don't copy component styles into business components; pass layout classes via `className` and let variants own visual states.

## Adding UI / Iteration Guide

1. Check `src/components/ui/` and `src/components/Menu/` for an existing component; check `tokens.css` for tokens before styling.
2. Decide platform behavior first: is this shared chrome, or platform-specific (macOS/Windows/Linux)? Put detection in `src/lib/platform.ts` and measurements in tokens.
3. Add a semantic token if the value is reusable; never add raw colors to components.
4. Compose primitives and extend with layout-only `className`; do not override variant visual classes via `className`.
5. Add behavior tests (including accessible role/label and keyboard/focus for overlays); update `docs/DESIGN_SYSTEM.md` and `.zh-CN.md` when tokens, components, or conventions change.
6. Run `pnpm tsc -b`, `pnpm lint`, `pnpm format`, and `pnpm test:run` before committing. For UI changes, exercise the affected UI in the browser/dev runtime and check light/dark plus platform behavior where available.

## Migration Coverage and Enforcement

Migrated application chrome: `App`, `Toolbar`, `MoreMenu`, `WindowControls`, `WindowResizeHandles`, `Sidebar`, `OutlineTree`, `StatusBar`, `FileTree`, `FileTreeItem`, `InlineNameInput`, `SettingsDialog`, `Dialog`, `AboutDialog`, `TableDialog`, `AdmonitionDialog`, `OpenFolderButton`, `ImageLightbox` toolbar, `Menu/*`, and editor chrome (`Editor`, `WysiwygEditor` error UI).

Remaining intentional legacy-variable use: `CodeMirrorEditor.tsx` theme object (allowlisted; injects `var(--editor-*)` colors into CodeMirror theme) and domain CSS in `globals.css`.

Enforced checks:

- `designGuard.test.ts`: scans `src/components/**/*.tsx` and `src/App.tsx`; forbids hex colors, Tailwind palette colors, static inline font size/family, static inline color literals, arbitrary px/var/hex values, component-level `dark:` classes, raw `var(--*)` (allowlist: CodeMirrorEditor), and raw interactive elements (allowlist: `ui/` primitives, Menu primitives, WindowControls, AdmonitionDialog preview).
- `designTokens.test.ts`: verifies every `@theme inline` `var()` reference resolves, all semantic colors/elevations exist in both `:root` and `.dark`, legacy aliases are dynamic and not forked in `.dark`, and Windows caption-button overrides exist.
- Unit tests cover `Button`, `IconButton`, `TextField`, `Checkbox`, `Radio`, `SegmentedControl`, `Tabs`, and `Modal` (portal, focus trap/restore, close paths).

## Known Gaps

- No component gallery/preview page or visual regression snapshots yet; light/dark and platform acceptance are still manual/browser-driven.
- CSS theme packages / custom theme editor are not implemented; themes are light/dark/system only.
- Menu keyboard navigation (arrow keys / Alt mnemonics) is not yet implemented in MenuPanel/MenuBar/Dropdown/ContextMenu.
- Windows High Contrast / `forced-colors` and Linux desktop-environment variations are not explicitly styled or tested.
- Domain styles in `globals.css` still contain local hex values (code highlighting, admonition palettes, lightbox overlay geometry); they are intentionally isolated from application components but not fully tokenized.
- Platform-specific caption-button sizes are verified by tokens and unit tests; real Windows/Linux visual acceptance still needs contributors on those platforms.
