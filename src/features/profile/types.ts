import type { CareerStatus, Tenure, Profile } from '@push/api-client'

export type HubDraft = {
  tenure?: Tenure
  status?: CareerStatus
}

export type ProfileDraft = Pick<
  Profile,
  | 'displayName'
  | 'headline'
  | 'careerStatus'
  | 'jobCategory'
  | 'tenureYears'
  | 'intro'
  | 'careers'
  | 'skills'
> & { avatarKey?: string }

export type OpenedProfile = ProfileDraft & Pick<Profile, 'avatarUrl'>

export type KeptProfile = { changes: Partial<ProfileDraft>; based: Partial<ProfileDraft> }
