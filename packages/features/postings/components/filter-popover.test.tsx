// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import FilterPopover from './filter-popover'

const EMPTY_FILTERS = { category: [], skills: [], careerYears: [], location: [], employmentType: [] }

const markup = (state: { locationsFailed?: boolean; locationsPending?: boolean }) =>
  renderToStaticMarkup(
    <FilterPopover facet="location" draft={EMPTY_FILTERS} locations={[]} total={0} onChange={() => undefined} onClose={() => undefined} onApply={() => undefined} onRetryLocations={() => undefined} {...state} />,
  )

describe('location filter without a list', () => {
  it('says that the list failed, with a retry', () => {
    expect(markup({ locationsFailed: true })).toContain('지역을 불러오지 못했어요')
    expect(markup({ locationsFailed: true })).toContain('다시 시도')
  })

  it('says that the list is on its way', () => {
    expect(markup({ locationsPending: true })).toContain('지역을 불러오고 있어요')
  })
})
