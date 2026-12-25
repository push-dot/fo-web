import type { Application, ApplicationStage } from '@push/api-client'

export type ApplyFilter = 'all' | 'active' | 'done'

const DONE_STAGES: ApplicationStage[] = ['OFFER', 'ACCEPTED', 'REJECTED', 'WITHDRAWN']

const phase = (stage: ApplicationStage): Exclude<ApplyFilter, 'all'> => (DONE_STAGES.includes(stage) ? 'done' : 'active')

export const applyCounts = (items: Pick<Application, 'stage'>[]): Record<ApplyFilter, number> => {
  const done = items.filter((item) => phase(item.stage) === 'done').length
  return { all: items.length, active: items.length - done, done }
}

export const filterApplications = <T extends Pick<Application, 'stage'>>(items: T[], filter: ApplyFilter) =>
  filter === 'all' ? items : items.filter((item) => phase(item.stage) === filter)

export { applicationStageTone as stageTone } from './stage-label'

export const appliedDay = (item: Pick<Application, 'appliedAt' | 'createdAt'>) => {
  const date = new Date(item.appliedAt ?? item.createdAt)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 지원`
}

export const appliedLine = (item: Pick<Application, 'company' | 'appliedAt' | 'createdAt'>) => `${item.company} · ${appliedDay(item)}`
