import type { Profile } from '@push/api-client'

import type { OpenedProfile, ProfileDraft } from '../types'

const byKey = (_: string, value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value

const same = (a: unknown, b: unknown) => JSON.stringify(a, byKey) === JSON.stringify(b, byKey)

export const changedElsewhere = (changes: Partial<ProfileDraft>, seen: OpenedProfile, now: Profile) =>
  (Object.keys(changes) as (keyof ProfileDraft)[]).filter((name) =>
    name === 'avatarKey'
      ? now.avatarUrl !== seen.avatarUrl && !now.avatarUrl?.endsWith(`/${encodeURIComponent(changes.avatarKey!)}`)
      : !same(now[name], seen[name]) && !same(now[name], changes[name]),
  )
