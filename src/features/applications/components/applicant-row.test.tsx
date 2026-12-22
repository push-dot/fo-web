import type { ApplicantSummary } from '@push/api-client'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import ApplicantRow from './applicant-row'
import { APPLICANT_NEW } from '../constants'

const applicant = (isNew: boolean, stage: ApplicantSummary['stage'] = 'APPLIED'): ApplicantSummary => ({
  applicationId: 'app-3',
  applicant: { displayName: '정민재', headline: null, jobCategory: 'dev', tenureYears: 5 },
  stage,
  revision: 1,
  appliedAt: '2026-10-19T01:00:00.000Z',
  isNew,
})

const html = (isNew: boolean, stage?: ApplicantSummary['stage']) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ApplicantRow
        postingId="job-1"
        applicant={applicant(isNew, stage)}
        busy={false}
        onMove={() => undefined}
      />
    </MemoryRouter>,
  )

describe('applicant row', () => {
  it('marks an applicant nobody has opened yet', () => {
    expect(html(true)).toContain(`>${APPLICANT_NEW}<`)
    expect(html(false)).not.toContain(`>${APPLICANT_NEW}<`)
  })

  it('shows only the text 지원 취소 for a withdrawn applicant', () => {
    const markup = html(false, 'WITHDRAWN')

    expect(markup).toContain('지원 취소')
    expect(markup).not.toContain('aria-haspopup="menu"')
    expect(markup).not.toContain('stage-dot')
    expect(markup).not.toContain('<button')
  })
})
