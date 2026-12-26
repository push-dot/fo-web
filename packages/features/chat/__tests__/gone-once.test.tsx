// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '@web/testing/test/screen'
import ChatRoom from '../components/chat-room'
import { AI_NOTICE_VERSION, CHAT_GONE } from '../constants'
import '../index'

const list = { body: { data: [], page: { nextCursor: null, hasMore: false } } }

afterEach(() => {
  unmount()
  sessionStore.clear()
  vi.unstubAllGlobals()
})

it('says once that the conversation is gone after a message sent into it', async () => {
  sessionStore.save({
    accessToken: 'at',
    refreshToken: 'rt',
    expiresIn: 900,
    user: { id: 'u1', displayName: '이민아', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole: 'ADMIN' },
  })
  const gone = refusal(404, 'NOT_FOUND')
  const server = fakeServer({
    'GET me/consents': data({ aiTransfer: { version: AI_NOTICE_VERSION, at: '2026-12-01T00:00:00.000Z' }, aiTransferValid: true }),
    'GET conversations/c1/messages': gone,
    'GET conversations/c1/turns': gone,
    'GET conversations': list,
    'GET postings/mine': list,
    'POST conversations/c1/messages/stream': gone,
  })
  await mount(<ChatRoom id="c1" screen="thread" />)
  await until(() => expect(shown()).toContain(CHAT_GONE))

  await fill(document.querySelector<HTMLTextAreaElement>('#chat-input')!, '안녕')
  await submit()
  await until(() => expect(server.body('POST conversations/c1/messages/stream')).toBeDefined())
  await new Promise((resolve) => setTimeout(resolve, 50))

  expect(shown().split(CHAT_GONE).length - 1).toBe(1)
})
