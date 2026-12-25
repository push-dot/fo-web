// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

import ChatMarkdown from '../components/chat-markdown'
import ChatTurnView from '../components/chat-turn-view'
import { ChatActionsContext } from '../hooks'
import type { ChatActions } from '../types'
import { COPY, COPY_FAILED } from '../utils/chat-copy'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock('../../../core/utils/copy-text', () => ({ copyText: async () => false }))

const press = async (node: ReactElement) => {
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  await act(async () => root.render(node))
  const button = [...host.querySelectorAll('button')].find((item) => item.textContent === COPY)
  await act(async () => button?.click())
  const label = button?.textContent
  act(() => root.unmount())
  host.remove()
  return label
}

it('names the failure on the code copy button', async () => {
  expect(await press(<ChatMarkdown text={'```\nx\n```'} />)).toBe(COPY_FAILED)
})

it('reports a failed copy of the interview questions', async () => {
  const copied = vi.fn()
  const actions = { busy: false, surfaces: null, waiting: undefined, people: [], send: () => undefined, focus: () => undefined, redraft: () => undefined, copied } as ChatActions
  const turn = { blocks: [{ kind: 'text', key: 't', text: '1. 왜 지원했나요?\n확인할 점 · 동기' }], queued: null, ended: null }
  await press(
    <ChatActionsContext.Provider value={actions}>
      <ChatTurnView item={{ kind: 'turn', key: 'k', live: false, turn: turn as never }} />
    </ChatActionsContext.Provider>,
  )
  expect(copied).toHaveBeenCalledWith(false)
})
