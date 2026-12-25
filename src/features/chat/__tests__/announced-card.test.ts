import { expect, it } from 'vitest'
import { announcedText } from '../hooks'
import { EMPTY_TURN } from '../utils/chat-turn'

const needed = { approvalNeeded: '승인', choiceNeeded: '선택' }

it('reads out that a card waits for an answer, after any text', () => {
  const asked = { ...EMPTY_TURN, blocks: [{ kind: 'text' as const, key: 't', text: '골라요.' }] }
  expect(announcedText({ ...asked, awaiting: 'choice' }, needed)).toBe('골라요. 선택')
  expect(announcedText({ ...EMPTY_TURN, awaiting: 'approval' }, needed)).toBe('승인')
  expect(announcedText(asked, needed)).toBe('골라요.')
})
