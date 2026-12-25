// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'
import { EMPLOYER_POSTING_NOTE } from '../../../../src/features/postings'
import { applicantKicker, draftMeta, lockAdminNote } from '../../../../src/features/chat'
import { PAYMENTS_CLOSED, PLAN_ACTION_FAILED, planActionError } from '@web/features/billing'
import { AI_POSTING, AI_REVIEW, CHAT_ASSISTANT, CHAT_TITLE, INVITE_PERKS, VERIFY_LEAD, polishAsk } from './constants'
import { VERIFY_AI_POSTING, VERIFY_DONE_LEAD } from '../../../../src/features/company'

describe('employer copy', () => {
  it('employer agent words', () => {
    expect(EMPLOYER_POSTING_NOTE).toBe('에이전트 채팅이 열리고 이 공고가 첨부돼요')
    expect(VERIFY_LEAD).toContain('에이전트')
    expect(VERIFY_DONE_LEAD).toBe('이제 공고를 올리고 에이전트를 쓸 수 있어요.')
    expect(VERIFY_AI_POSTING).toBe('에이전트로 공고 만들기')
    expect(AI_POSTING).toBe('AI로 만들기')
    expect(AI_REVIEW).toBe('서류 검토하기')
    expect(CHAT_TITLE).toBe('에이전트')
    expect(CHAT_ASSISTANT).toBe('에이전트')
    expect(INVITE_PERKS).toContain('에이전트 대화 (회사가 함께 봐요)')
  })
})

describe('polishAsk', () => {
  it('names the posting and the field the editor link sits on', () => {
    expect(polishAsk('백엔드 엔지니어', '자격 요건')).toBe('‘백엔드 엔지니어’ 공고의 자격 요건을 다듬어 줘')
    expect(polishAsk('', '하는 일')).toBe('이 공고의 하는 일을 다듬어 줘')
  })
})

describe('planActionError', () => {
  it('says payments are not open yet for 503 PAYMENTS_DISABLED', () => {
    expect(planActionError(new ApiError('closed', 'PAYMENTS_DISABLED', 503))).toBe(PAYMENTS_CLOSED)
    expect(PAYMENTS_CLOSED).toBe('결제는 아직 준비 중이에요')
  })

  it('keeps the generic copy for every other failure', () => {
    expect(planActionError(new ApiError('boom', 'INTERNAL', 500))).toBe(PLAN_ACTION_FAILED)
    expect(planActionError(new Error('offline'))).toBe(PLAN_ACTION_FAILED)
  })
})

describe('chat chips and lock note', () => {
  it('drops the stack suffix from the posting in the label', () => {
    expect(applicantKicker('결제 승인 백엔드 엔지니어 (Kotlin)')).toBe('지원자 · 결제 승인 백엔드 엔지니어')
    expect(applicantKicker('')).toBe('지원자')
  })

  it('tells only a member, and only while payments are open, that the admin changes the plan', () => {
    expect(lockAdminNote(false, true)).toBe('플랜은 관리자만 바꿀 수 있어요')
    expect(lockAdminNote(true, true)).toBeNull()
    expect(lockAdminNote(false, false)).toBeNull()
  })
})

describe('draftMeta', () => {
  it('reads company, place, career and employment type under the draft title, like WebBizAiDraft', () => {
    const draft = { title: 't', description: '', requirements: [], preferred: [], workConditions: {} }
    expect(
      draftMeta({ ...draft, location: '서울 강남구', careerMin: 4, careerMax: 6, employmentType: 'full_time' }, '모아페이'),
    ).toBe('모아페이 · 서울 강남구 · 경력 4–6년 · 정규직')
    expect(draftMeta({ ...draft, careerMin: 0, careerMax: null, employmentType: 'FULL_TIME' }, undefined)).toBe('신입 · 정규직')
    expect(draftMeta(draft, undefined)).toBe('')
  })
})
