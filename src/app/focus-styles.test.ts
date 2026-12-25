import { describe, expect, it } from 'vitest'
import css from '../../packages/ui/styles.css?raw'

describe('keyboard focus is always visible', () => {
  const rules = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }))

  it('never removes the outline from a text control without a ring on the control or on its box', () => {
    const ringed = rules.filter((rule) => /:focus-within|:has\(:focus-visible\)/.test(rule.selector) || /box-shadow:inset 0 0 0 1\.5px var\(--ac\)/.test(rule.body)).map((rule) => rule.selector).join(',')
    const removed = rules
      .filter((rule) => /outline:\s*(none|0)(;|$)/.test(rule.body) && !rule.body.includes('box-shadow'))
      .flatMap((rule) => rule.selector.split(','))
      .map((selector) => selector.trim())
      .filter((selector) => /(input|select|textarea)(:focus-visible)?$/.test(selector))
    expect(removed.length).toBeGreaterThan(0)
    for (const selector of removed) {
      const box = selector.replace(/:focus-visible$/, '').replace(/ (input|select|textarea)$/, '').split(' ').pop()!
      expect(ringed, selector).toContain(box)
    }
  })

  it('draws the container ring only for keyboard focus, so a mouse click leaves no ring', () => {
    for (const box of ['.search-field', '.sbox', '.comment-pill', '.chat-compose']) {
      const rule = rules.find((item) => item.selector.includes(box) && /:has\(:focus-visible\)/.test(item.selector))
      expect(rule, box).toBeDefined()
    }
  })

  it('stops transitions as well as animations for people who ask for reduced motion', () => {
    const block = css.match(/@media \(prefers-reduced-motion:reduce\)\{([^}]*)\}/)![1]!
    expect(block).toContain('animation:none!important')
    expect(block).toContain('transition:none!important')
  })
})
