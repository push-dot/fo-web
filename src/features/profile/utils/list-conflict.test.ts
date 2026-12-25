import { describe, expect, it } from 'vitest'

import { changedElsewhere } from './list-conflict'

const seen = { careers: [], skills: ['a'], intro: '', avatarUrl: '/u/old' } as never
const now = (over: object) => ({ careers: [], skills: ['a'], intro: '', avatarUrl: '/u/old', ...over }) as never

describe('a field changed in two places', () => {
  it('is named only when both sides changed it differently', () => {
    expect(changedElsewhere({ skills: ['a', 'b'] }, seen, now({}))).toEqual([])
    expect(changedElsewhere({ skills: ['a', 'b'] }, seen, now({ skills: ['a', 'b'] }))).toEqual([])
    expect(changedElsewhere({ intro: 'x' }, seen, now({ skills: ['c'] }))).toEqual([])
    expect(changedElsewhere({ skills: ['a', 'b'], intro: 'x' }, seen, now({ skills: ['c'], intro: 'y' }))).toEqual(['skills', 'intro'])
  })

  it('is not named when the server answers what was typed in its own form', () => {
    expect(changedElsewhere({ careers: [{ company: 'c', role: 'r' } as never] }, seen, now({ careers: [{ role: 'r', company: 'c' }] }))).toEqual([])
    expect(changedElsewhere({ avatarKey: 'new' }, seen, now({ avatarUrl: '/u/new' }))).toEqual([])
    expect(changedElsewhere({ avatarKey: 'new' }, seen, now({ avatarUrl: '/u/other' }))).toEqual(['avatarKey'])
  })
})
