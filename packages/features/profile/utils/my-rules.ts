import { ApiError, type Career, type LinkKind, type SourceItem } from '@push/api-client'
import { uploadRefusal } from '@web/core/utils/masking'
import { fileSize } from '@push/shared'
import { dateLabel } from '@web/core/utils/format'
import { isPushDocument } from './documents'
import { RESUME_MAX_BYTES, resumeFileError } from './resume-file'
import { CAREER_NOW, DOCUMENT_DELETE, DOCUMENT_BLANK_FILE, DOCUMENT_TOO_BIG, DOCUMENT_UNREADABLE, DOCUMENT_UPLOADING } from '../constants'

const MONTHS_PER_YEAR = 12

export const splitDocuments = <T extends Pick<SourceItem, 'origin'>>(items: T[]) => ({
  push: items.filter(isPushDocument),
  uploads: items.filter((item) => !isPushDocument(item)),
})

const joinDot = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ')

export type PushDocAction = 'posting' | 'export' | 'rename' | 'remove'

export const pushDocGroups = (item: Pick<SourceItem, 'company'>): PushDocAction[][] => [
  item.company ? ['posting', 'export', 'rename'] : ['export', 'rename'],
  ['remove'],
]

export const pushDocumentMeta = (
  item: Pick<SourceItem, 'company' | 'postingTitle' | 'createdAt'>,
) => joinDot([item.company, item.postingTitle, item.createdAt && dateLabel(item.createdAt)])

export const uploadMeta = (item: Pick<SourceItem, 'createdAt' | 'size'>) =>
  joinDot([item.createdAt && dateLabel(item.createdAt), fileSize(item.size)])

export const fileExt = (fileName: string) =>
  fileName.includes('.') ? (fileName.split('.').pop() ?? '').toUpperCase() : 'FILE'

export const fileBadgeClass = (fileName: string) =>
  fileExt(fileName) === 'PDF' ? 'badge red' : 'badge ac'

export const uploadingMeta = (size: number) => joinDot([DOCUMENT_UPLOADING, fileSize(size)])

export const referencedByEvidence = (error: unknown) =>
  error instanceof ApiError &&
  error.status === 409 &&
  error.details?.reason === 'REFERENCED_BY_EVIDENCE'

export const documentDeleteNotice = (error: unknown) =>
  referencedByEvidence(error) ? DOCUMENT_DELETE.referenced : DOCUMENT_DELETE.failed

export const uploadProblem = (file: { name: string; type: string; size: number }) => {
  const typeError = resumeFileError({ name: file.name, type: file.type, size: 0 })
  if (typeError) return typeError
  if (file.size === 0) return DOCUMENT_BLANK_FILE
  return file.size > RESUME_MAX_BYTES ? DOCUMENT_TOO_BIG(fileSize(file.size)) : null
}

export const uploadErrorProblem = (error: unknown) =>
  uploadRefusal(error) ?? (error instanceof ApiError && error.code === 'UNREADABLE_SOURCE' ? DOCUMENT_UNREADABLE : null)

const yearMonth = (iso: string) => ({
  year: Number(iso.slice(0, 4)),
  month: Number(iso.slice(5, 7)),
})

const dotted = ({ year, month }: { year: number; month: number }) =>
  `${year}.${String(month).padStart(2, '0')}`

export const careerSpan = (career: Pick<Career, 'startedOn' | 'endedOn'>, today = new Date()) => {
  const start = yearMonth(career.startedOn)
  const end = career.endedOn
    ? yearMonth(career.endedOn)
    : { year: today.getFullYear(), month: today.getMonth() + 1 }
  const months = (end.year - start.year) * MONTHS_PER_YEAR + end.month - start.month + 1
  const length = [
    months >= MONTHS_PER_YEAR ? `${Math.floor(months / MONTHS_PER_YEAR)}년` : '',
    months % MONTHS_PER_YEAR ? `${months % MONTHS_PER_YEAR}개월` : '',
  ]
    .filter(Boolean)
    .join(' ')
  return joinDot([`${dotted(start)} – ${career.endedOn ? dotted(end) : CAREER_NOW}`, length])
}

export const normalizeUrl = (value: string) => {
  const url = value.trim()
  return !url || /^https?:\/\//i.test(url) ? url : `https://${url}`
}

export const linkHost = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

export const guessLinkKind = (url: string): LinkKind => {
  if (/github\.com/.test(url)) return 'github'
  if (/velog|tistory|medium|brunch|blog/.test(url)) return 'blog'
  if (/notion|portfolio|behance/.test(url)) return 'portfolio'
  if (/career|jobs|recruit|wanted|saramin|jobkorea|greeting/.test(url)) return 'job'
  return 'other'
}

export const linkCompany = (title: string) => title.split(' · ')[0] ?? title


export const countLabel = (value: string, max: number) => `${[...value].length} / ${max}`
