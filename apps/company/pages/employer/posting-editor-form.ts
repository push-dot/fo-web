import type { CreatePostingInput, EmploymentType, JobCategory, PostingDetail } from '@push/api-client'
import { conditionsFromText, draftFields, stripBullets, withBullets } from '@web/features/postings'

export type EditorForm = {
  title: string
  description: string
  requirements: string
  preferred: string
  workConditions: string
  jobCategory: JobCategory
  careerMin: number
  careerMax: number | null
  location: string
  employmentType: EmploymentType
  deadline: string
  skills: string[]
  imageKey: string | null
  imageUrl: string | null
}

export const emptyForm = (): EditorForm => ({
  title: '',
  description: '',
  requirements: '',
  preferred: '',
  workConditions: '',
  jobCategory: 'dev',
  careerMin: 0,
  careerMax: null,
  location: '',
  employmentType: 'full_time',
  deadline: '',
  skills: [],
  imageKey: null,
  imageUrl: null,
})

export const seededForm = (fields: ReturnType<typeof draftFields>) => ({
  ...fields,
  description: withBullets(fields.description),
  requirements: withBullets(fields.requirements),
  preferred: withBullets(fields.preferred),
})

export const formFromDetail = (posting: PostingDetail): EditorForm => ({
  ...emptyForm(),
  ...seededForm(
    draftFields({
      title: posting.title,
      description: posting.description,
      requirements: posting.requirements,
      preferred: posting.preferred,
    }),
  ),
  workConditions: '',
  jobCategory: posting.jobCategory,
  careerMin: posting.careerMin,
  careerMax: posting.careerMax,
  location: posting.location,
  employmentType: posting.employmentType,
  deadline: posting.deadline ?? '',
  skills: posting.skills,
  imageUrl: posting.imageUrl,
})

export const toInput = (form: EditorForm, create: boolean): CreatePostingInput => ({
  title: form.title.trim(),
  description: stripBullets(form.description).join('\n'),
  requirements: stripBullets(form.requirements),
  preferred: stripBullets(form.preferred),
  ...(create && form.workConditions.trim() ? { workConditions: conditionsFromText(form.workConditions) } : {}),
  jobCategory: form.jobCategory,
  careerMin: form.careerMin,
  careerMax: form.careerMax,
  location: form.location.trim(),
  employmentType: form.employmentType,
  deadline: form.deadline || null,
  skills: form.skills,
  ...(form.imageKey ? { imageKey: form.imageKey } : {}),
})

export const alreadyThere = (mine: EditorForm, theirs: EditorForm) =>
  mine.imageUrl === theirs.imageUrl && JSON.stringify(toInput({ ...mine, imageKey: null }, false)) === JSON.stringify(toInput(theirs, false))
