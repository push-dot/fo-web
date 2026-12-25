// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

import { requestAiNotice } from '../shared/utils/ai-notice-store'
import AiConsentHost from './ai-consent-host'

const file = vi.hoisted(() => ({ broken: true }))

vi.mock('../features/chat', () => ({
  get AiConsentDialog() {
    if (file.broken) throw new Error('Failed to fetch dynamically imported module')
    return () => <p>notice arrived</p>
  },
}))

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 20)))

describe('the AI notice file that does not load', () => {
  it('keeps the app, says so, and can be asked for again', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    act(() =>
      root.render(
        <>
          <p>the app</p>
          <AiConsentHost />
        </>,
      ),
    )
    act(() => requestAiNotice())
    await settle()
    expect(host.textContent).toContain('the app')
    expect(host.textContent).toContain('AI 안내를 불러오지 못했어요')
    file.broken = false
    act(() => [...host.querySelectorAll('button')].find((button) => button.textContent === '다시 시도')!.click())
    await settle()
    expect(host.textContent).toContain('notice arrived')
    act(() => root.unmount())
  })
})
