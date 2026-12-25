import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CONTENT_ID } from '@web/core/routes/constants'
import SkipLink from './skip-link'
import shellSource from './shell?raw'

describe('skip link', () => {
  it('links to the id the shell gives its content area', () => {
    expect(renderToStaticMarkup(<SkipLink />)).toContain(`href="#${CONTENT_ID}"`)
    expect(shellSource).toContain('id={CONTENT_ID}')
    expect(shellSource).toContain('<SkipLink />')
  })

  it('is hidden off screen until it takes keyboard focus', async () => {
    const css = (await import('../../packages/ui/styles.css?raw')).default
    expect(css).toMatch(/\.skip-link\{[^}]*top:-\d+px/)
    expect(css).toMatch(/\.skip-link:focus-visible\{top:\d+px\}/)
  })
})
