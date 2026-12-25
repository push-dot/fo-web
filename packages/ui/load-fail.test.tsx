import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import LoadFail from './load-fail'

describe('a page that did not load', () => {
  it('does not blame the internet for a busy or broken server', () => {
    const html = renderToStaticMarkup(<MemoryRouter><LoadFail /></MemoryRouter>)
    expect(html).toContain('잠시 후 다시 시도해 주세요. 계속 안 되면 인터넷 연결을 확인해 주세요.')
  })
})
