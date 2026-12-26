import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import type { CreditState } from '@web/features/billing'
import ChatLimitCard from './chat-limit-card'
import { CHAT_CREDITS_CLOSED } from '../constants'

const card = ({ ultra = false, payable = true, credits = 'percent' as CreditState, refillsAt = undefined as string | undefined } = {}) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ChatLimitCard ultra={ultra} admin payable={payable} credits={credits} refillsAt={refillsAt} />
    </MemoryRouter>,
  )

describe('locked chat', () => {
  it('says there is no credit, and keeps the offer, when nothing was granted and nothing is left', () => {
    expect(card({ credits: 'empty' })).toContain('지금 쓸 수 있는 크레딧이 없어요. 플랜을 올리거나 크레딧을 구매할 수 있어요.')
    expect(card({ credits: 'empty', ultra: true })).toContain('지금 쓸 수 있는 크레딧이 없어요. 크레딧을 구매하면 바로 이어서 쓸 수 있어요.')
    expect(card({ credits: 'empty', payable: false })).toContain(CHAT_CREDITS_CLOSED)
  })

  it('keeps the used-up title otherwise', () => {
    for (const credits of ['percent', 'hidden'] as const) expect(card({ credits })).toContain('이번 달 사용량을 다 썼어요.')
  })

  it('names the refill day the server sends, in Korean time', () => {
    expect(card({ refillsAt: '2026-01-31T15:30:00.000Z' })).toContain('2월 1일에 사용량이 다시 채워져요.')
  })

  it('says nothing about refilling without a date it can read', () => {
    for (const refillsAt of [undefined, '', 'soon']) expect(card({ refillsAt })).not.toContain('채워져요')
  })
})
