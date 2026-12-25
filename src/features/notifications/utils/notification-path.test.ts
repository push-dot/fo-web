import { describe, expect, it } from 'vitest'
import { notificationPath } from './notification-path'
import { APPLICATION_PAGE_OFFERED } from '../../../shared/config/application-page'

describe('notificationPath', () => {
  it('opens the terms for an operator notice', () => {
    expect(notificationPath({ type: 'NOTICE', target: { kind: 'notice', id: 'terms-1.1' } })).toBe('/terms')
  })

  it('opens 지원활동 for an application stage or an activity target', () => {
    expect(
      notificationPath({
        type: 'APPLICATION_STAGE',
        target: { kind: 'activity', id: 'applications' },
      }),
    ).toBe('/me?tab=activity&chip=applications')
    expect(
      notificationPath({
        type: 'COMMENT',
        target: { kind: 'activity', id: 'applications' },
      }),
    ).toBe('/me?tab=activity&chip=applications')
  })

  it('opens the application named by a stage notice once its page is offered', () => {
    const id = '11111111-1111-4111-8111-111111111111'
    expect(notificationPath({ type: 'APPLICATION_STAGE', target: { kind: 'activity', id } })).toBe(APPLICATION_PAGE_OFFERED ? `/applications/${id}` : '/me?tab=activity&chip=applications')
  })

  it('opens 캘린더 for a calendar reminder', () => {
    expect(notificationPath({ type: 'DEADLINE', target: { kind: 'calendar', id: 'e1' } })).toBe('/me?tab=activity&chip=calendar')
  })

  it('opens the posting, offer, or post named by the target', () => {
    expect(notificationPath({ type: 'DEADLINE', target: { kind: 'posting', id: 'p1' } })).toBe('/postings/p1')
    expect(notificationPath({ type: 'OFFER', target: { kind: 'offer', id: 'offer-1' } })).toBe('/offers/offer-1')
    expect(notificationPath({ type: 'COMMENT', target: { kind: 'post', id: 'post-1' } })).toBe('/posts/post-1')
  })

  it('does not open an AI conversation', () => {
    expect(notificationPath({ type: 'AI_DONE', target: { kind: 'conversation', id: 'c1' } })).toBeNull()
  })

  it('opens the chat a company notice names', () => {
    expect(notificationPath({ type: 'AI_DONE', target: { kind: 'conversation', id: 'c1' } }, true)).toBe('/employer/chat/c1')
  })
})

describe('a notice about a hidden post', () => {
  const notice = (target: object) => notificationPath({ type: 'NOTICE', target: target as never })

  it('opens the post, the comment in it, the general notice, or the notice page', () => {
    expect(notice({ kind: 'post', id: 'p1' })).toBe('/posts/p1')
    expect(notice({ kind: 'post', id: 'p1', commentId: 'c1' })).toBe('/posts/p1#comment-c1')
    expect(notice({ kind: 'notice', id: 'terms-1.1' })).toBe('/terms')
    expect(notificationPath({ type: 'NOTICE', target: { kind: 'notice', id: 'notice' } })).toBe('/terms')
  })

  it('goes nowhere for an unknown kind that names nothing', () => {
    expect(notificationPath({ type: 'SOMETHING_NEW' as never, target: undefined as never })).toBeNull()
  })
})
