/// <reference types="node" />

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const componentRoot = resolve(process.cwd(), 'src/components')
const appEntry = resolve(process.cwd(), 'src/App.tsx')

const generalRules = [
  { label: '硬编码十六进制颜色', pattern: /#[\da-fA-F]{3,8}\b/ },
  {
    label: '硬编码 Tailwind 色板',
    pattern:
      /(?:bg|text|border|ring|outline|fill|stroke|from|via|to)-(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+/,
  },
  { label: '静态内联 fontSize', pattern: /fontSize\s*:\s*['"]/ },
  { label: '内联 fontFamily', pattern: /fontFamily\s*:\s*['"]/ },
  {
    label: '内联颜色字面量',
    pattern: /(?:color|background|backgroundColor|borderColor|fill|stroke)\s*:\s*['"](?:#|rgb|hsl)/,
  },
  {
    label: '任意值绕过 Token',
    pattern: /\[(?:[^\]\s]*\d+(?:\.\d+)?px|var\(--[^)]*\)|#[0-9a-fA-F]+)\]/,
  },
  { label: '组件内硬编码 dark 分支', pattern: /(?:^|[\s"'`])dark:[a-z[]/ },
]

const legacyVarRule = {
  label: '组件内直接引用 CSS 变量（应使用语义 Token 类）',
  pattern: /var\(--/,
}

const rawInteractiveRule = {
  label: '组件内使用原生交互控件（应使用共享组件或加入白名单）',
  pattern: /<(?:button|input|select|textarea)\b/,
}

/** CodeMirror 主题与滚动容器颜色通过 JS 对象注入，无法使用 Tailwind 类 */
const LEGACY_VAR_ALLOWLIST = new Set(['src/components/Editor/CodeMirrorEditor.tsx'])

/** 基础原语 / 专用交互角色（菜单、窗口控制、Admonition 领域预览）允许原生控件 */
const RAW_INTERACTIVE_ALLOWLIST = new Set([
  'src/components/ui/Button.tsx',
  'src/components/ui/Checkbox.tsx',
  'src/components/ui/IconButton.tsx',
  'src/components/ui/Radio.tsx',
  'src/components/ui/SegmentedControl.tsx',
  'src/components/ui/Tabs.tsx',
  'src/components/ui/TextField.tsx',
  'src/components/Menu/Dropdown.tsx',
  'src/components/Menu/MenuBar.tsx',
  'src/components/Menu/MenuPanel.tsx',
  'src/components/Toolbar/WindowControls.tsx',
  'src/components/AdmonitionDialog.tsx',
])

function componentFiles(): string[] {
  const walk = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) {
        return entry.name === '__tests__' ? [] : walk(path)
      }
      return entry.name.endsWith('.tsx') ? [path] : []
    })
  return [...walk(componentRoot), appEntry]
}

function toRepoPath(path: string): string {
  return relative(process.cwd(), path).replaceAll('\\', '/')
}

function scanLines(allow: (line: string, lineIndex: number) => string[]): string[] {
  return componentFiles().flatMap((path) => {
    const repoPath = toRepoPath(path)
    const lines = readFileSync(path, 'utf8').split('\n')
    return lines.flatMap((line, index) => {
      const trimmed = line.trimStart()
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
        return []
      }
      return allow(line, index).map((label) => `${repoPath}:${index + 1} ${label}：${line.trim()}`)
    })
  })
}

describe('设计系统守卫', () => {
  it('组件不使用绕过 Token 的硬编码视觉样式与 dark 分支', () => {
    const violations = scanLines((line) =>
      generalRules.filter((rule) => rule.pattern.test(line)).map((rule) => rule.label)
    )
    expect(violations).toEqual([])
  })

  it('组件不直接引用原始 CSS 变量', () => {
    const violations = componentFiles().flatMap((path) => {
      const repoPath = toRepoPath(path)
      if (LEGACY_VAR_ALLOWLIST.has(repoPath)) return []
      return readFileSync(path, 'utf8')
        .split('\n')
        .flatMap((line, index) => {
          const trimmed = line.trimStart()
          if (trimmed.startsWith('//') || trimmed.startsWith('*')) return []
          return legacyVarRule.pattern.test(line)
            ? [`${repoPath}:${index + 1} ${legacyVarRule.label}：${line.trim()}`]
            : []
        })
    })
    expect(violations).toEqual([])
  })

  it('组件统一使用共享交互原语（专用角色除外）', () => {
    const violations = componentFiles().flatMap((path) => {
      const repoPath = toRepoPath(path)
      if (RAW_INTERACTIVE_ALLOWLIST.has(repoPath) || repoPath.startsWith('src/components/ui/')) {
        return []
      }
      return readFileSync(path, 'utf8')
        .split('\n')
        .flatMap((line, index) => {
          const trimmed = line.trimStart()
          if (trimmed.startsWith('//') || trimmed.startsWith('*')) return []
          return rawInteractiveRule.pattern.test(line)
            ? [`${repoPath}:${index + 1} ${rawInteractiveRule.label}：${line.trim()}`]
            : []
        })
    })
    expect(violations).toEqual([])
  })
})
