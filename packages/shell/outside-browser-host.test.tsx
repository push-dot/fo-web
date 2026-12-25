// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import { askToOpenOutside } from '@web/core/utils/outside-store'
import OutsideBrowserHost from './outside-browser-host'

describe('the outside browser notice', () => {
  it('needs no further file, so it cannot blank the app on a bad network', () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    vi.stubGlobal('navigator', { userAgent: 'iPhone KAKAOTALK 25.8.0' })
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    act(() => root.render(<OutsideBrowserHost />))
    act(() => askToOpenOutside('PERSONAL'))
    expect(host.querySelector('[role="dialog"]')).not.toBeNull()
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
})
