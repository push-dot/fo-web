// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CalendarPanel from './calendar-panel'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const events = vi.hoisted(() => ({ current: {} as Record<string, unknown>, refetch: vi.fn() }))

vi.mock('../api/hooks', () => ({
  useCalendar: () => ({ ...events.current, refetch: events.refetch }),
  useGoogleIntegration: () => ({}),
}))

const open = async (query: Record<string, unknown>) => {
  events.current = query
  const container = document.body.appendChild(document.createElement('div'))
  await act(async () => createRoot(container).render(<CalendarPanel />))
  return container
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('CalendarPanel before and without an answer', () => {
  it('shows a skeleton and no empty month while the events load', async () => {
    const page = await open({ isError: false })
    expect(page.querySelector('.skeleton')).not.toBeNull()
    expect(page.querySelector('.cal-split')).toBeNull()
  })

  it('shows the error with retry when the events fail', async () => {
    const page = await open({ isError: true })
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('일정을 불러오지 못했어요')
    expect(page.querySelector('.cal-split')).toBeNull()
    await act(async () => page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click())
    expect(events.refetch).toHaveBeenCalled()
  })

  it('draws the month once the events arrive', async () => {
    const page = await open({ isError: false, data: { data: [] } })
    expect(page.querySelector('.cal-split')).not.toBeNull()
  })
})
