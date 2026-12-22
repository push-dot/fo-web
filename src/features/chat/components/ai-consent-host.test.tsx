// @vitest-environment happy-dom
import type { ReactNode } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AI_NOTICE_CONFIRM, AI_NOTICE_ROWS, AI_NOTICE_TITLE } from '../constants'
import { closeAiNotice, requestAiNotice } from '../../../shared/utils/ai-notice-store'
import AiConsentHost from '../../../app/ai-consent-host'

const confirm = vi.hoisted(() => vi.fn())

vi.mock('../api/hooks', () => ({
  useAiNotice: () => ({
    confirm: {
      isPending: false,
      isError: false,
      mutate: (_value: undefined, options?: { onSuccess?: () => void }) => {
        confirm()
        options?.onSuccess?.()
      },
    },
  }),
}))

vi.mock('../../../shared/ui/dialog', () => ({
  default: ({ children, label }: { children: ReactNode; label: string }) => (
    <div role="dialog" aria-label={label}>
      {children}
    </div>
  ),
}))

const flush = async () => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

describe('AiConsentHost', () => {
  let root: Root
  let container: HTMLDivElement

  beforeEach(async () => {
    closeAiNotice()
    confirm.mockClear()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root.render(<AiConsentHost />)
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it('opens the same AI notice on request and closes after confirming', async () => {
    expect(container.textContent).toBe('')

    await act(async () => {
      requestAiNotice()
    })
    await flush()

    await vi.waitFor(() => expect(container.textContent).toContain(AI_NOTICE_TITLE), { timeout: 10_000 })
    for (const row of AI_NOTICE_ROWS) expect(container.textContent).toContain(row.text)

    const button = [...container.querySelectorAll('button')].find((item) => item.textContent === AI_NOTICE_CONFIRM)
    await act(async () => button?.click())
    await flush()

    expect(confirm).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('')
  })
})
