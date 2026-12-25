import { describe, expect, it } from 'vitest'

import { changedElsewhere } from './list-conflict'

const seen = { careers: [], skills: ['a'] } as never

describe('a list changed in two places', () => {
  it('is named only when both sides changed it differently', () => {
    expect(changedElsewhere({ skills: ['a', 'b'] }, seen, { careers: [], skills: ['a'] } as never)).toEqual([])
    expect(changedElsewhere({ skills: ['a', 'b'] }, seen, { careers: [], skills: ['a', 'b'] } as never)).toEqual([])
    expect(changedElsewhere({ intro: 'x' }, seen, { careers: [], skills: ['c'] } as never)).toEqual([])
    expect(changedElsewhere({ skills: ['a', 'b'] }, seen, { careers: [], skills: ['c'] } as never)).toEqual(['skills'])
  })
})
