import { describe, expect, it } from 'vitest'
import css from '../styles.css?raw'

describe('keyboard focus is always visible', () => {
  it('never removes the outline from a control without drawing a focus ring on it or its box', () => {
    const removed = [...css.matchAll(/([^{}]+):focus-visible\{outline:none\}/g)].map(([, selector]) => selector!.trim())
    const ringed = [...css.matchAll(/([^{}]*:focus-within[^{}]*)\{/g)].map(([, selector]) => selector).join(',')
    for (const selector of removed) {
      const box = selector.replace(/ (input|select|textarea)$/, '').split(' ').pop()!
      expect(ringed, selector).toContain(box)
    }
  })

  it('stops transitions as well as animations for people who ask for reduced motion', () => {
    const block = css.match(/@media \(prefers-reduced-motion:reduce\)\{([^}]*)\}/)![1]!
    expect(block).toContain('animation:none!important')
    expect(block).toContain('transition:none!important')
  })
})
