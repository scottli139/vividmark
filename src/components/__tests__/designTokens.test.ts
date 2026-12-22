/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`^${escaped}\\s*\\{([\\s\\S]*?)^\\}`, 'm'))
  if (!match) throw new Error(`Missing CSS block: ${selector}`)
  return match[1]
}

function vars(selector: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const match of block(selector).matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) {
    map.set(match[1], match[2].trim())
  }
  return map
}

const theme = vars('@theme inline')
const light = vars(':root')
const dark = vars('.dark')

const themedColors = [
  '--app-bg',
  '--app-surface',
  '--app-toolbar',
  '--app-border',
  '--app-border-strong',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--accent-color',
  '--accent-hover',
  '--accent-soft',
  '--on-accent',
  '--hover-bg',
  '--active-bg',
  '--danger-color',
  '--danger-hover',
  '--danger-soft',
  '--success-color',
  '--warning-color',
  '--info-color',
  '--overlay-color',
  '--focus-ring-color',
  '--selection-bg',
  '--mark-bg',
  '--mark-text',
]

describe('设计 Token 一致性', () => {
  it('Tailwind 主题映射引用的原始 Token 均在 :root 定义', () => {
    const missing = [...theme.entries()].flatMap(([name, value]) => {
      const ref = value.match(/^var\((--[\w-]+)\)$/)
      return ref && !light.has(ref[1]) ? [`${name} -> ${ref[1]}`] : []
    })
    expect(missing).toEqual([])
  })

  it('语义色彩与阴影 Token 在亮暗主题中都显式定义', () => {
    const missingInDark = themedColors.filter((name) => !dark.has(name))
    expect(missingInDark).toEqual([])
    expect([...light.keys()].filter((name) => themedColors.includes(name))).toHaveLength(
      themedColors.length
    )

    for (const elevation of ['--elevation-control', '--elevation-menu', '--elevation-modal']) {
      expect(light.has(elevation), `${elevation} light`).toBe(true)
      expect(dark.has(elevation), `${elevation} dark`).toBe(true)
    }
  })

  it('旧变量仅作为别名存在且指向已定义的语义 Token', () => {
    const legacyAliases = [
      '--editor-bg',
      '--editor-text',
      '--editor-border',
      '--sidebar-bg',
      '--toolbar-bg',
      '--color-text',
      '--color-text-secondary',
      '--color-text-muted',
    ]
    for (const alias of legacyAliases) {
      const value = light.get(alias)
      expect(value, `${alias} alias`).toMatch(/^var\(--[\w-]+\)$/)
      expect(light.has(value!.slice(4, -1)), `${alias} target`).toBe(true)
      expect(dark.has(alias), `${alias} should not fork in dark`).toBe(false)
    }
  })

  it('平台尺寸 Token 存在 Windows 覆盖', () => {
    expect(light.get('--window-control-width')).toBe('36px')
    expect(light.get('--window-control-height')).toBe('28px')
    expect(vars(':root.is-windows').get('--window-control-width')).toBe('46px')
    expect(vars(':root.is-windows').get('--window-control-height')).toBe('32px')
  })
})
