import type { Profile } from '@push/api-client'

import type { ProfileDraft } from '../types'

const LISTS = ['careers', 'skills'] as const

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export const changedElsewhere = (changes: Partial<ProfileDraft>, seen: ProfileDraft, now: Profile) =>
  LISTS.filter((name) => changes[name] && !same(now[name], seen[name]) && !same(now[name], changes[name]))
