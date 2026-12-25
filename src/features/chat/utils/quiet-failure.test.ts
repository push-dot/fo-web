import { expect, it } from 'vitest'
import { quietFailure, type ThreadItem } from './chat-thread'
import { EMPTY_TURN } from './chat-turn'

const failed: ThreadItem[] = [{ kind: 'turn', key: 't', live: false, turn: { ...EMPTY_TURN, ended: 'failed' } }]
const ended = (items: ThreadItem[]) => (items[0]?.kind === 'turn' ? items[0].turn.ended : undefined)

it('leaves a broken answer to the one error line under it', () => {
  expect(ended(quietFailure(failed, true))).toBeNull()
  expect(ended(quietFailure(failed, false))).toBe('failed')
})
