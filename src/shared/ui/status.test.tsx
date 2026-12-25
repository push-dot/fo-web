import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Status from './status'

describe('Status', () => {
  it('shows a skeleton while the page loads', () => {
    const markup = renderToStaticMarkup(<Status error={false} what="공고" />)
    expect(markup).toContain('class="skeleton"')
    expect(markup).toContain('불러오는 중')
  })
})
