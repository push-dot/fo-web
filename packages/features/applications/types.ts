import type { Application, ApplicantDetail } from '@push/api-client'

export type OwnApplication = Application & { postingId?: string | null; sentToCompany?: boolean }

type Profile = NonNullable<ApplicantDetail['applicant']>

export type SentCopy = {
  copy: string
  sentAt: string | null
  documents: { id: string; title: string; kind: string | null; content: string }[]
  files: { id: string; fileName: string; mimeType: string; size: number; pageCount: number | null }[]
  profile: (Pick<Profile, 'headline' | 'careers' | 'skills' | 'capturedAt'> & { jobCategory: string | null; tenureYears: number | null }) | null
  contact: { displayName: string; email: string }
}
