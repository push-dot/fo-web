// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Toast from './toast'

const markup = () => renderToStaticMarkup(<Toast message="저장했어요" />)

describe('Toast', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('draws the check icon in the browser', () => {
    vi.stubGlobal('window', {})
    expect(markup()).toContain('toast-ic')
  })

  it('leaves the icon out in the app WebView, where the native toast owns it', () => {
    vi.stubGlobal('window', { ReactNativeWebView: { postMessage: () => undefined } })
    const html = markup()
    expect(html).not.toContain('toast-ic')
    expect(html).toContain('저장했어요')
  })
})

describe('a notice for screen readers', () => {
  const region = (role: string) => {
    const node = document.body.appendChild(document.createElement('div'))
    node.id = `notice-${role}`
    node.setAttribute('role', role)
    return node
  }

  it('puts the words into the region that was already there, once, and takes them out again', () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    const status = region('status')
    const alert = region('alert')
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    act(() => root.render(<Toast message="저장했어요" action={{ label: '되돌리기', onClick: () => undefined }} />))
    expect(status.textContent).toBe('저장했어요')
    expect(alert.textContent).toBe('')
    expect(host.querySelector('[role]')).toBeNull()
    expect(host.querySelector('.toast-text')?.getAttribute('aria-hidden')).toBe('true')
    expect(host.querySelector('button')?.textContent).toBe('되돌리기')
    act(() => root.render(<Toast message="저장하지 못했어요" tone="err" />))
    expect(status.textContent).toBe('')
    expect(alert.textContent).toBe('저장하지 못했어요')
    act(() => root.render(<Toast message={null} />))
    expect(alert.textContent).toBe('')
  })
})
