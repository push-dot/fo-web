import { describe, expect, it } from 'vitest'
import css from '../styles.css?raw'

describe('print and viewport units', () => {
  it('prints the page without the header, footer, tab bar and skip link', () => {
    const print = css.match(/@media print\{([\s\S]*?)\n\}/)?.[1] ?? ''
    for (const selector of ['.hd', '.ft', '.mtab', '.skip-link']) expect(print).toContain(selector)
  })

  it('pairs every 100vh height with a 100dvh one so a mobile address bar cannot hide content', () => {
    const lines = css.split('\n').filter((line) => /100vh/.test(line))
    expect(lines.length).toBeGreaterThan(0)
    for (const line of lines) expect(line).toContain('100dvh')
  })
})
