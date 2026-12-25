import type { Application, EmploymentType, JobCategory, Posting, PostingDetail } from '@push/api-client'
import { isWebView } from '@web/core/utils/bridge'
import { APP_DEADLINE_DAYS, APP_POSTING_BODY, APPLICANT_SEEDS, CATALOG_TOTALS, LISTINGS, POPULAR_ORDER, POSTING_DETAILS, type PostingView } from './fixtures'
import { koreaDateIn } from './dates'
import { json, persona, DAY_MS, HOME_RAIL_SIZE } from './core-session'

export type { PostingView }

export const listings: Posting[] = LISTINGS.map((item) => ({ ...item }))

export const flags = new Map(listings.map((item) => [item.id, { bookmarked: item.bookmarked, applied: item.applied }]))

export const signedOf = (input: RequestInfo | URL, init?: RequestInit) =>
  new Headers(input instanceof Request ? input.headers : init?.headers).has('Authorization')

export const present = <T extends Posting>(item: T, signed: boolean): T => {
  const flag = flags.get(item.id)
  if (!signed) return { ...item, bookmarked: false, applied: false }
  return flag ? { ...item, bookmarked: flag.bookmarked, applied: flag.applied } : item
}

export const localDateIn = (days: number) => {
  const at = new Date(Date.now() + days * DAY_MS)
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
}

export const detailFor = (item: Posting, signed: boolean): PostingView => {
  const shown = { ...present(item, signed), applicantCount: 0 }
  if (isWebView() && shown.id === 'p1') return { ...shown, ...APP_POSTING_BODY, deadline: localDateIn(APP_DEADLINE_DAYS) } as PostingView
  const detail = POSTING_DETAILS[shown.id]
  if (detail) return { ...shown, ...detail } as PostingView
  return {
    ...shown,
    description: `${shown.company}에서 ${shown.title}를 채용해요`,
    requirements: shown.skills,
    preferred: [],
    workConditions: {},
  }
}

export type CompanyPosting = PostingDetail &
  Required<Pick<PostingDetail, 'status' | 'applicantCount' | 'newApplicantCount' | 'createdBy' | 'draftSource'>> & {
    revision: number
    closedAt: string | null
  }

export const JOB_CATEGORY_KEYS = ['dev', 'data', 'design', 'plan', 'marketing', 'sales', 'hr', 'ops'] as const
export const EMPLOYMENT_TYPE_KEYS = ['full_time', 'contract', 'intern', 'freelance', 'dispatch'] as const
export const APPLICATION_STAGES = [
  'DISCOVERED',
  'PREPARING',
  'READY',
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'OFFER',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
] as const
export const TERMINAL_APPLICANT_STAGES = new Set<Application['stage']>(['REJECTED', 'ACCEPTED', 'WITHDRAWN'])

export const asJobCategory = (value: unknown): JobCategory => JOB_CATEGORY_KEYS.find((key) => key === value) ?? 'dev'

export const asEmploymentType = (value: unknown): EmploymentType => EMPLOYMENT_TYPE_KEYS.find((key) => key === value) ?? 'full_time'

export const asStage = (value: unknown) => APPLICATION_STAGES.find((stage) => stage === value) ?? null

export const stringList = (value: unknown) => (Array.isArray(value) ? value.map(String) : [])

export const recordOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

export const careerMinOf = (value: unknown) => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const deadlineOf = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null)

export const companyPosting = (patch: Partial<CompanyPosting> & Pick<CompanyPosting, 'id' | 'title'>): CompanyPosting => ({
  company: '모아페이',
  jobCategory: 'dev',
  imageUrl: null,
  skills: [],
  careerMin: 5,
  careerMax: null,
  location: '서울 강남구',
  employmentType: 'full_time',
  deadline: koreaDateIn(40),
  bookmarked: false,
  applied: false,
  isSample: false,
  applicationWithdrawn: false,
  sourceUrl: null,
  createdAt: '2026-10-21T00:00:00.000Z',
  description: '결제 승인 API를 설계해요',
  requirements: ['서버 개발 5년'],
  preferred: ['금융 도메인'],
  workConditions: { 조건: '주 5일' },
  revision: 1,
  closedAt: null,
  status: 'OPEN',
  applicantCount: 0,
  newApplicantCount: 0,
  createdBy: null,
  draftSource: null,
  ...patch,
})

export const POSTING_DRAFT_BODY: Partial<CompanyPosting> = {
  description: [
    '하루 2,000만 건 결제 승인 API를 설계하고 성능을 개선해요',
    '거래액 증가에 맞춰 확장 가능한 구조로 바꿔요',
    '장애 대응 체계와 모니터링을 함께 만들어요',
  ].join('\n'),
  requirements: ['Kotlin 또는 Java 서버 개발 4년 이상', '대용량 트래픽 API 운영 경험', 'RDBMS 설계와 쿼리 튜닝 경험'],
  preferred: ['결제·금융 도메인 경험', 'Kafka 등 메시지 큐 운영 경험'],
  workConditions: { 근무: '주 3일 출근 · 유연 근무', 근무지: '서울 강남구 테헤란로 152' },
}

export const companyPostings: CompanyPosting[] = [
  companyPosting({
    id: 'job-1',
    title: '결제 승인 백엔드 엔지니어 (Kotlin)',
    careerMin: 4,
    careerMax: 6,
    location: '서울 강남구 테헤란로 152',
    deadline: koreaDateIn(13),
    skills: ['Kotlin', 'Spring Boot', 'MySQL', 'Kafka'],
    createdAt: '2026-10-20T01:00:00.000Z',
    applicantCount: 38,
    newApplicantCount: 6,
    createdBy: { displayName: '이민아' },
    ...POSTING_DRAFT_BODY,
  }),
  companyPosting({
    id: 'job-2',
    title: '결제 플랫폼 시니어 엔지니어',
    careerMin: 7,
    careerMax: 9,
    deadline: koreaDateIn(30),
    createdAt: '2026-10-19T01:00:00.000Z',
    applicantCount: 14,
    newApplicantCount: 2,
    createdBy: { displayName: '한지호' },
  }),
  companyPosting({
    id: 'job-3',
    title: '정산 데이터 엔지니어',
    careerMin: 4,
    careerMax: 6,
    deadline: null,
    createdAt: '2026-10-18T01:00:00.000Z',
    applicantCount: 21,
  }),
  companyPosting({
    id: 'job-4',
    title: '데이터 엔지니어',
    jobCategory: 'data',
    careerMin: 4,
    careerMax: 6,
    deadline: null,
    createdAt: '2026-10-20T00:00:00.000Z',
    status: 'DRAFT',
    draftSource: 'AGENT',
  }),
  companyPosting({
    id: 'job-5',
    title: 'iOS 개발자',
    careerMin: 1,
    careerMax: 3,
    deadline: '2026-09-30',
    closedAt: '2026-09-30T00:00:00.000Z',
    createdAt: '2026-09-01T00:00:00.000Z',
    status: 'CLOSED',
    applicantCount: 52,
  }),
]

export let companyPostingSeq = companyPostings.length

export const employerOwnsPostings = () =>
  persona === 'employer' || persona === 'employer-pro' || persona === 'employer-ultra' || persona === 'employer-new'

export const toCard = (item: CompanyPosting): Posting => ({
  id: item.id,
  company: item.company,
  title: item.title,
  jobCategory: item.jobCategory,
  imageUrl: item.imageUrl,
  skills: item.skills,
  careerMin: item.careerMin,
  careerMax: item.careerMax,
  location: item.location,
  employmentType: item.employmentType,
  deadline: item.deadline,
  bookmarked: item.bookmarked,
  applied: item.applied,
  sourceUrl: item.sourceUrl,
  createdAt: item.createdAt,
  revision: item.revision,
  closedAt: item.closedAt,
  status: item.status,
  isSample: item.isSample,
  applicationWithdrawn: item.applicationWithdrawn,
})

export type ApplicantRecord = {
  application: Application
  seed: (typeof APPLICANT_SEEDS)[number]
  seen: boolean
}

export const applicantRecord = (seed: (typeof APPLICANT_SEEDS)[number]): ApplicantRecord => ({
  application: {
    id: seed.id,
    revision: 1,
    jobId: 'job-1',
    company: '모아페이',
    title: '결제 승인 백엔드 엔지니어 (Kotlin)',
    stage: seed.stage,
    appliedAt: seed.appliedAt,
    createdAt: seed.appliedAt,
  },
  seed,
  seen: seed.isNew !== true,
})

export const isPdf = (title: string) => title.endsWith('.pdf')

export const documentKinds = (seed: ApplicantRecord['seed']) => [
  ...(seed.documents.some((item) => !isPdf(item.title)) ? (['PROFILE'] as const) : []),
  ...(seed.documents.some((item) => isPdf(item.title)) ? (['PDF'] as const) : []),
]

export const applicantSummary = ({ application, seed, seen }: ApplicantRecord) => ({
  applicationId: application.id,
  applicant: { displayName: seed.displayName, headline: seed.headline, jobCategory: seed.jobCategory, tenureYears: seed.tenureYears, avatarUrl: null },
  stage: application.stage,
  revision: application.revision,
  appliedAt: application.appliedAt ?? application.createdAt,
  documentKinds: documentKinds(seed),
  documents: seed.documents.map((item) => ({ title: item.title, pages: item.pages ?? null })),
  isNew: !seen,
})

export const applicantDetail = ({ application, seed }: ApplicantRecord) => ({
  application: { ...application, imported: false, updatedAt: application.createdAt },
  aiReview: null,
  interviewKit: null,
  documents: seed.documents.filter((item) => !isPdf(item.title)).map((item) => ({ id: item.id, title: item.title.replace(' (프로필)', ''), content: item.content })),
  files: seed.documents
    .filter((item) => isPdf(item.title))
    .map((item) => ({ id: item.id, fileName: item.title, mimeType: 'application/pdf', size: 482_000, pageCount: item.pages ?? null })),
  applicant: {
    displayName: seed.displayName,
    email: seed.profile?.email ?? '',
    phone: null,
    jobCategory: seed.jobCategory,
    tenureYears: seed.tenureYears,
    headline: seed.profile?.headline ?? '',
    careers: seed.profile?.careers ?? [],
    skills: seed.profile?.skills ?? [],
    hubProfileId: seed.profile?.hubProfileId ?? null,
    profileSource: seed.profileSource ?? 'CURRENT',
    capturedAt: seed.profileSource === 'SUBMITTED' ? seed.appliedAt : null,
  },
})

export const COUNT_KEY = {
  APPLIED: 'applied',
  SCREENING: 'screening',
  INTERVIEW: 'interview',
  OFFER: 'offer',
  ACCEPTED: 'offer',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
} as const

export const BOARD_COUNTS = { total: 38, applied: 24, screening: 8, interview: 4, offer: 1, rejected: 1, withdrawn: 1 }

export const applicantCounts = (postingId: string) => {
  const records = applicantsByPosting.get(postingId) ?? []
  const counts = postingId === 'job-1' ? { ...BOARD_COUNTS } : { total: records.length, applied: 0, screening: 0, interview: 0, offer: 0, rejected: 0, withdrawn: 0 }
  for (const { application, seed } of records) {
    const from = COUNT_KEY[seed.stage as keyof typeof COUNT_KEY]
    const to = COUNT_KEY[application.stage as keyof typeof COUNT_KEY]
    if (postingId !== 'job-1' && to) counts[to] += 1
    if (postingId === 'job-1' && from && to && from !== to) {
      counts[from] -= 1
      counts[to] += 1
    }
  }
  return counts
}

export const applicantsByPosting = new Map<string, ApplicantRecord[]>([['job-1', APPLICANT_SEEDS.map(applicantRecord)]])

export const syncListing = (item: CompanyPosting) => {
  const listing = listings.find((row) => row.id === item.id)
  if (listing) Object.assign(listing, toCard(item))
}

export const applyPostingPatch = (item: CompanyPosting, payload: Record<string, unknown>) => {
  if (typeof payload.title === 'string') item.title = payload.title
  if (typeof payload.description === 'string') item.description = payload.description
  if (Array.isArray(payload.requirements)) item.requirements = stringList(payload.requirements)
  if (Array.isArray(payload.preferred)) item.preferred = stringList(payload.preferred)
  if ('workConditions' in payload) item.workConditions = recordOf(payload.workConditions)
  if ('jobCategory' in payload) item.jobCategory = asJobCategory(payload.jobCategory)
  if ('careerMin' in payload) item.careerMin = careerMinOf(payload.careerMin)
  if ('careerMax' in payload) item.careerMax = typeof payload.careerMax === 'number' ? payload.careerMax : null
  if (typeof payload.location === 'string') item.location = payload.location
  if ('employmentType' in payload) item.employmentType = asEmploymentType(payload.employmentType)
  if ('deadline' in payload) item.deadline = deadlineOf(payload.deadline)
  if (Array.isArray(payload.skills)) item.skills = stringList(payload.skills)
  item.revision += 1
}

export const revisionConflict = (currentRevision: number) =>
  json(409, {
    error: { code: 'REVISION_CONFLICT', message: '공고가 이미 바뀌었어요', details: { currentRevision } },
  })

export const ownedPostingResponse = (id: string) => {
  const owned = companyPostings.find((item) => item.id === id)
  if (!owned) return null
  const flag = flags.get(id)
  return json(200, {
    data: {
      ...owned,
      bookmarked: flag?.bookmarked ?? owned.bookmarked,
      applied: flag?.applied ?? owned.applied,
    },
  })
}

export const splitParam = (url: URL, key: string) =>
  (url.searchParams.get(key) ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

export const deadlineSoon = (deadline: string | null) => {
  if (!deadline) return false
  const when = Date.parse(`${deadline.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(when)) return false
  const days = Math.round((when - Date.parse(koreaDateIn(0))) / DAY_MS)
  return days >= 0 && days <= 7
}

export const CAREER_SPAN: Record<string, [number, number]> = {
  '0': [0, 0],
  '1-3': [1, 3],
  '4-6': [4, 6],
  '7-9': [7, 9],
  '10+': [10, 100],
}

export const careerSpan = (item: Posting): [number, number] =>
  item.careerMin === 0 && item.careerMax == null ? [0, 0] : [item.careerMin, item.careerMax ?? 100]

export const careerOverlaps = (item: Posting, key: string) => {
  const span = CAREER_SPAN[key]
  if (!span) return false
  const [low, high] = careerSpan(item)
  return low <= span[1] && high >= span[0]
}

export const filteredPostings = (url: URL, signed: boolean) => {
  const categories = splitParam(url, 'category')
  const skills = splitParam(url, 'skills')
  const years = splitParam(url, 'careerYears')
  const places = splitParam(url, 'location')
  const employment = splitParam(url, 'employmentType')
  const sort = url.searchParams.get('sort') ?? 'latest'
  let items = listings.filter((item) => {
    if (categories.length > 0 && !categories.includes(item.jobCategory)) return false
    if (skills.length > 0 && !skills.some((skill) => item.skills.includes(skill))) return false
    if (years.length > 0 && !years.some((year) => careerOverlaps(item, year))) return false
    if (places.length > 0 && !places.includes(item.location)) return false
    if (employment.length > 0 && !employment.includes(item.employmentType)) return false
    if ((sort === 'deadline' || url.searchParams.get('deadlineWithin') === '7') && !deadlineSoon(item.deadline)) return false
    return true
  })
  if (sort === 'popular') items = [...items].sort((a, b) => popularRank(a.id) - popularRank(b.id))
  else if (sort === 'deadline') items = [...items].sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''))
  else items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return items.map((item) => present(item, signed))
}

export const pageOf = (url: URL, items: Posting[], defaultLimit = items.length, total = items.length) => {
  const rawLimit = Number(url.searchParams.get('limit') ?? defaultLimit)
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : items.length
  const cursor = url.searchParams.get('cursor')
  const found = cursor ? items.findIndex((item) => item.id === cursor) : -1
  const start = found >= 0 ? found + 1 : 0
  const data = items.slice(start, start + limit)
  const hasMore = start + limit < items.length
  return {
    data,
    page: { nextCursor: hasMore ? (data[data.length - 1]?.id ?? null) : null, hasMore, total },
  }
}

export const popularRank = (id: string) => {
  const at = POPULAR_ORDER.indexOf(id)
  return at < 0 ? POPULAR_ORDER.length : at
}

export const NARROWING_FILTERS = ['skills', 'careerYears', 'location', 'employmentType']

export const REPEAT_MARK = '~'

export const catalogPage = (url: URL, items: Posting[]) => {
  const narrowed = NARROWING_FILTERS.some((key) => splitParam(url, key).length > 0) || url.searchParams.get('deadlineWithin') === '7'
  const total = narrowed || items.length === 0 ? 0 : (CATALOG_TOTALS[splitParam(url, 'category').sort().join(',')] ?? 0)
  const catalog =
    total > items.length
      ? Array.from({ length: total }, (_, at) => {
          const item = items[at % items.length]!
          return at < items.length ? item : { ...item, id: `${item.id}${REPEAT_MARK}${Math.floor(at / items.length)}` }
        })
      : items
  return pageOf(url, catalog, HOME_RAIL_SIZE)
}

export const bumpCompanyPostingSeq = () => {
  companyPostingSeq += 1
}
