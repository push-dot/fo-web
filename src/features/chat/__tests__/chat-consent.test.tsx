// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import AiConsentHost from '../../../app/ai-consent-host'
import { sessionStore } from '../../../shared/auth/session'
import { click, data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '../../../shared/test/screen'
import { closeAiNotice } from '../../../shared/utils/ai-notice-store'
import ChatRoom from '../components/chat-room'
import { AI_NOTICE_CONFIRM, AI_NOTICE_TITLE, AI_NOTICE_VERSION } from '../constants'
import '../index'

const list = { body: { data: [], page: { nextCursor: null, hasMore: false } } }

describe('a chat message refused for missing AI consent', () => {
  afterEach(() => {
    unmount()
    closeAiNotice()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('opens the AI notice, and agreeing there saves the consent', async () => {
    sessionStore.save({
      accessToken: 'at',
      refreshToken: 'rt',
      expiresIn: 900,
      user: { id: 'u1', displayName: '이민아', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole: 'ADMIN' },
    })
    const server = fakeServer({
      'GET me/consents': data({ aiTransfer: { version: AI_NOTICE_VERSION, at: '2026-12-01T00:00:00.000Z' }, aiTransferValid: true }),
      'PUT me/consents': data({ aiTransfer: { version: AI_NOTICE_VERSION, at: '2026-12-25T00:00:00.000Z' }, aiTransferValid: true }),
      'GET conversations/c1/messages': list,
      'GET conversations/c1/turns': list,
      'GET conversations': list,
      'GET postings/mine': list,
      'POST conversations/c1/messages/stream': refusal(403, 'CONSENT_REQUIRED'),
    })
    await mount(
      <>
        <ChatRoom id="c1" screen="thread" />
        <AiConsentHost />
      </>,
    )
    await until(() => expect(document.querySelector('#chat-input')).not.toBeNull())
    expect(shown()).not.toContain(AI_NOTICE_CONFIRM)

    await fill(document.querySelector<HTMLTextAreaElement>('#chat-input')!, '지원자를 정리해 줘')
    await submit()

    await until(() => expect(document.querySelector('[role="dialog"]')?.textContent).toContain(AI_NOTICE_TITLE))
    await click(AI_NOTICE_CONFIRM)

    await until(() => expect(server.body('PUT me/consents')).toEqual({ aiTransfer: true, aiTransferVersion: AI_NOTICE_VERSION }))
  })
})
