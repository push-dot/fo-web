import type { CareerYears, EmploymentType, JobCategory } from '@push/api-client'
import { CAREER_YEARS, chipLabel, EMPLOYMENT_TYPES, JOB_CATEGORIES, withDeadlineWindow, FilterPopover, PostingCard, FILTER_CHIPS, type FilterKey, type JobFilters, usePostingCount, usePostingLocations, usePostingPages } from '../../features/postings'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import Icon from '../../shared/ui/icon'
import Popover from '../../shared/ui/popover'
import Skeleton from '../../shared/ui/skeleton'
import StateBlock from '../../shared/ui/state-block'
import ErrorState from '../../shared/ui/error-state'
import { useNearEnd } from '../../shared/utils/use-near-end'
import { EMPTY_FILTERS, FILTER_RESET, FILTERED_EMPTY, FILTERED_EMPTY_HINT, JOB_PAGE_SIZE, JOBS_ERROR, JOBS_MORE_ERROR, JOB_SORTS, LOADING_MORE, SORT_LABEL, sortFrom, type JobSort } from './constants'

const readList = (params: URLSearchParams, key: string) =>
  (params.get(key) ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const readKnown = <K extends string>(params: URLSearchParams, key: string, known: readonly { key: K }[]) =>
  readList(params, key).filter((item): item is K => known.some((entry) => entry.key === item))

const labelsFor = (facet: FilterKey, filters: JobFilters) => {
  if (facet === 'category') return JOB_CATEGORIES.filter((item) => filters.category.includes(item.key)).map((item) => item.label)
  if (facet === 'skills') return filters.skills
  if (facet === 'career') return CAREER_YEARS.filter((item) => filters.careerYears.includes(item.key)).map((item) => item.label)
  if (facet === 'location') return filters.location
  return EMPLOYMENT_TYPES.filter((item) => filters.employmentType.includes(item.key)).map((item) => item.label)
}

const JobsPage = () => {
  const [params, setParams] = useSearchParams()
  const sort = sortFrom(params.get('sort'))
  const filters: JobFilters = {
    category: readKnown<JobCategory>(params, 'category', JOB_CATEGORIES),
    skills: readList(params, 'skills'),
    careerYears: readKnown<CareerYears>(params, 'careerYears', CAREER_YEARS),
    location: readList(params, 'location'),
    employmentType: readKnown<EmploymentType>(params, 'employmentType', EMPLOYMENT_TYPES),
  }
  const [facet, setFacet] = useState<FilterKey | null>(null)
  const [sortOpen, setSortOpen] = useState(false)
  const [draft, setDraft] = useState<JobFilters>(filters)
  const listQuery = usePostingPages(['postings', params.toString()], withDeadlineWindow({ ...filters, sort, limit: JOB_PAGE_SIZE }))
  const countQuery = usePostingCount(['posting-count', sort, draft], withDeadlineWindow({ ...draft, sort, limit: 1 }), facet !== null)
  const locationQuery = usePostingLocations(
    ['posting-locations', sort, draft.category, draft.skills, draft.careerYears, draft.employmentType],
    withDeadlineWindow({
      sort,
      category: draft.category,
      skills: draft.skills,
      careerYears: draft.careerYears,
      employmentType: draft.employmentType,
    }),
    facet === 'location',
  )
  const { hasNextPage, fetchNextPage } = listQuery
  const items = listQuery.data?.pages.flatMap((page) => page.data) ?? []
  const total = listQuery.data?.pages[0]?.page.total ?? 0
  const filtered = Object.values(filters).some((value) => value.length > 0)
  const failed = listQuery.isError && items.length === 0
  const moreRef = useNearEnd(() => void fetchNextPage({ cancelRefetch: false }), Boolean(hasNextPage), items.length)
  const write = (next: JobFilters) => {
    const query = new URLSearchParams(params)
    query.set('sort', sort)
    const setList = (key: string, values: string[]) => {
      if (values.length === 0) query.delete(key)
      else query.set(key, values.join(','))
    }
    setList('category', next.category)
    setList('skills', next.skills)
    setList('careerYears', next.careerYears)
    setList('location', next.location)
    setList('employmentType', next.employmentType)
    setParams(query, { preventScrollReset: true })
  }
  const open = (key: FilterKey) => {
    setSortOpen(false)
    if (facet === key) {
      setFacet(null)
      return
    }
    setDraft(filters)
    setFacet(key)
  }
  const pickSort = (next: JobSort) => {
    const query = new URLSearchParams(params)
    query.set('sort', next)
    setParams(query, { preventScrollReset: true })
    setSortOpen(false)
  }
  return (
    <main className="page jobs-page">
      <header className="head">
        <h1 className="h1">채용공고</h1>
      </header>
      <div className="chips jobs-chips">
        <button type="button" className="chip" data-press="filter-all" aria-pressed={!filtered} onClick={() => write(EMPTY_FILTERS)}>
          전체
        </button>
        {FILTER_CHIPS.map((chip) => (
          <span key={chip.key} className="jobs-facet">
            <button
              type="button"
              className={facet === chip.key ? 'chip open' : 'chip'}
              data-press={`filter-${chip.key}`}
              aria-pressed={labelsFor(chip.key, filters).length > 0}
              aria-haspopup="dialog"
              aria-expanded={facet === chip.key}
              onClick={() => open(chip.key)}
            >
              {chipLabel(chip.label, labelsFor(chip.key, filters))}
              <Icon name="down" size={14} width={2.4} />
            </button>
            {facet === chip.key ? (
              <FilterPopover
                facet={chip.key}
                draft={draft}
                locations={locationQuery.data ?? []}
                locationsPending={locationQuery.isLoading}
                locationsFailed={locationQuery.isError}
                onRetryLocations={() => void locationQuery.refetch()}
                total={countQuery.data?.page.total ?? listQuery.data?.pages[0]?.page.total}
                onChange={setDraft}
                onClose={() => setFacet(null)}
                onApply={() => {
                  write(draft)
                  setFacet(null)
                }}
              />
            ) : null}
          </span>
        ))}
      </div>
      {failed || (listQuery.isLoading && !params.has('sort')) ? null : (
        <div className="jobs-meta b2">
          {listQuery.isLoading ? <span /> : <b className="num">{`공고 ${total}개`}</b>}
          {items.length > 0 || listQuery.isLoading ? (
            <span className="jobs-sort">
              <button type="button" className="t2 w6 jobs-sort-btn" data-press="sort" aria-haspopup="menu" aria-expanded={sortOpen} onClick={() => setSortOpen((value) => !value)}>
                {SORT_LABEL[sort]}
                <Icon name="down" size={14} width={2.4} />
              </button>
              {sortOpen ? (
                <Popover label="정렬" onClose={() => setSortOpen(false)} className="jobs-sort-pop">
                  <div className="menu" role="menu">
                    {JOB_SORTS.map((key) => (
                      <button key={key} type="button" role="menuitemradio" aria-checked={key === sort} className={key === sort ? 'mi w7 on' : 'mi'} onClick={() => pickSort(key)}>
                        <span>{SORT_LABEL[key]}</span>
                        {key === sort ? <Icon name="check" size={18} width={2.4} /> : null}
                      </button>
                    ))}
                  </div>
                </Popover>
              ) : null}
            </span>
          ) : null}
        </div>
      )}
      {listQuery.isLoading ? <Skeleton rows={6} /> : null}
      {failed ? <ErrorState title={JOBS_ERROR} onRetry={() => void listQuery.refetch()} /> : null}
      {listQuery.isSuccess && items.length === 0 ? (
        <StateBlock
          icon="doc"
          title={FILTERED_EMPTY}
          description={FILTERED_EMPTY_HINT}
          action={
            filtered ? (
              <button type="button" className="btn sec sm" onClick={() => write(EMPTY_FILTERS)}>
                <Icon name="retry" size={16} width={2.2} />
                {FILTER_RESET}
              </button>
            ) : undefined
          }
        />
      ) : null}
      <div className="job-list">
        <div className="job-grid">
          {items.map((posting) => (
            <PostingCard key={posting.id} posting={posting} />
          ))}
        </div>
        {listQuery.isFetchNextPageError ? (
          <ErrorState title={JOBS_MORE_ERROR} onRetry={() => void fetchNextPage()} />
        ) : hasNextPage ? (
          <div ref={moreRef} className="jobs-loader c1 t3">
            <span className="jobs-spin" />
            {LOADING_MORE}
          </div>
        ) : null}
      </div>
    </main>
  )
}

export default JobsPage
