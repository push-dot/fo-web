import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { LEGAL_OPERATOR, businessLines } from '@push/shared'
import { describe, expect, it } from 'vitest'
import { SUPPORT } from './constants'
import SupportPage from './support-page'

const markup = renderToStaticMarkup(
  <MemoryRouter>
    <SupportPage />
  </MemoryRouter>,
)

describe('SupportPage', () => {
  it('shows service names, mailto contact and every FAQ', () => {
    expect(markup).toContain('Push Bot')
    expect(markup).toContain('href="mailto:support@push.devcyjoon.tech"')
    for (const { question } of SUPPORT.faq.items) expect(markup).toContain(question)
    expect(SUPPORT.faq.items).toHaveLength(4)
  })

  it('links to the terms and the privacy policy', () => {
    expect(markup).toContain('href="/terms"')
    expect(markup).toContain('href="/privacy"')
  })

  it('takes operator facts from the shared value', () => {
    for (const line of businessLines(LEGAL_OPERATOR)) expect(markup).toContain(line)
    expect(LEGAL_OPERATOR.contactEmail).toBe('support@push.devcyjoon.tech')
  })
})
