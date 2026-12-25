import { describe, expect, it } from 'vitest'
import tokens from '@push/design-system/tokens.css?raw'
import print from '../../packages/ui/print.css?raw'
import css from '../../packages/ui/styles.css?raw'

describe('print and viewport units', () => {
  it('prints the page without the header, footer, tab bar and skip link', () => {
    for (const selector of ['.hd', '.ft', '.mtab', '.skip-link']) expect(print).toContain(selector)
  })

  it('pairs every 100vh height with a 100dvh one so a mobile address bar cannot hide content', () => {
    const lines = css.split('\n').filter((line) => /100vh/.test(line))
    expect(lines.length).toBeGreaterThan(0)
    for (const line of lines) expect(line).toContain('100dvh')
  })

  it('prints with the light colors even when the screen theme is dark', () => {
    const light = tokens.match(/^:root,\[data-theme=light\]\{([^}]*)\}/m)![1]!
    const tokenRule = print.match(/@media print\{\s*([^{]+)\{([^}]*)\}/)!
    for (const selector of [':root', ':root[data-theme=dark]', ':root:not([data-theme=light])']) expect(tokenRule[1]).toContain(selector)
    expect(tokenRule[2]).toBe(light)
  })
})
