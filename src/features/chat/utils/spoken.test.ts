import { describe, expect, it } from 'vitest'
import { announcedText } from '../hooks'
import { answerParts, splitLead } from './answer-text'
import { markdownInline } from './markdown'
import { EMPTY_TURN } from './chat-turn'

const answer = '## 비교\n\n**두 분** [가이드](https://a.b)\n\n| 이름 | 경력 |\n|---|---|\n| `최` | 3년 |\n\n- 하나\n\n```\nx\n```'

describe('one answer text', () => {
  it('stays one part, and only splits off its first block for a card', () => {
    expect(answerParts(answer)).toEqual([{ kind: 'para', text: answer }])
    expect(splitLead(answerParts(answer)).map((part) => part.kind === 'para' && part.text.split('\n')[0])).toEqual(['## 비교', '| 이름 | 경력 |'])
  })

  it('never parts a heading from the block under it', () => {
    const [lead, rest] = splitLead(answerParts('## 초안\n\n첫 문단\n\n둘째'))
    expect([lead, rest]).toEqual([{ kind: 'para', text: '## 초안\n\n첫 문단' }, { kind: 'para', text: '둘째' }])
    expect(splitLead(answerParts('## 초안\n\n첫 문단'))).toHaveLength(1)
  })

  it('is read out without marks', () => {
    const turn = { ...EMPTY_TURN, blocks: [{ kind: 'text' as const, key: 't', text: answer }] }
    expect(announcedText(turn, { approvalNeeded: '' })).toBe('비교\n두 분 가이드\n이름, 경력\n최, 3년\n하나\nx')
  })

  it('follows only addresses the web has', () => {
    expect(markdownInline('[공고](/postings/p1?from=chat)')).toEqual([{ kind: 'route', label: '공고', to: '/postings/p1?from=chat' }])
    for (const href of ['//evil.test', '/\\evil.test', '/docs/push/d1', '/postings/../../x', '/postings', 'postings/p1'])
      expect(markdownInline(`[x](${href})`), href).toEqual([{ kind: 'text', text: 'x' }])
  })
})
