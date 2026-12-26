// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListedSource } from '@web/core/api/sources'
import { DOCUMENT_UPLOAD_CANCEL } from '../constants'
import DocumentsPanel from './documents-panel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  data: [] as ListedSource[],
  refetch: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  show: vi.fn(),
}))

vi.mock('../api/hooks', () => ({
  useSources: () => ({
    data: mocks.data,
    isLoading: false,
    isSuccess: true,
    refetch: mocks.refetch,
  }),
}))

vi.mock('../api/fetchers', () => ({
  documentPostingId: vi.fn(),
  openDocument: vi.fn(),
  removeDocument: mocks.remove,
  renameDocument: vi.fn(),
  uploadResume: mocks.upload,
}))

vi.mock('../hooks', () => ({
  useUndoDelete: () => ({ hidden: [], start: vi.fn(), undo: vi.fn() }),
}))

vi.mock('../../../core/api/jobs', () => ({
  useJob: () => ({ data: undefined }),
}))

vi.mock('../../../ui/toast', () => ({
  default: () => null,
  useToast: () => ({ message: null, tone: 'info', action: null, show: mocks.show }),
}))

const unknownFile: ListedSource = {
  id: 'u1',
  fileName: '이력서.pdf',
  mimeType: 'application/pdf',
  size: 1,
  pageCount: null,
  createdAt: null,
  origin: 'UPLOAD',
  textQuality: 'UNKNOWN',
}

describe('documents panel polling', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const render = async () => {
    const client = new QueryClient()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        createElement(
          QueryClientProvider,
          { client },
          createElement(MemoryRouter, null, createElement(DocumentsPanel)),
        ),
      )
    })
  }

  const upload = async () => {
    const input = container?.querySelector<HTMLInputElement>('input[type="file"]')
    const file = new File(['pdf'], '이력서.pdf', { type: 'application/pdf' })
    Object.defineProperty(input, 'files', { value: [file], configurable: true })
    await act(async () => {
      input?.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
  }

  beforeEach(() => {
    vi.useFakeTimers()
    mocks.data = [unknownFile]
    mocks.refetch.mockReset().mockResolvedValue({})
    mocks.upload.mockReset().mockResolvedValue({ id: 'u2', fileName: '이력서.pdf' })
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('does not poll after an answer with a final text quality', async () => {
    mocks.upload.mockResolvedValue({ id: 'u2', fileName: '이력서.txt', textQuality: 'READABLE' })
    await render()
    await upload()
    mocks.refetch.mockClear()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })

    expect(mocks.refetch).not.toHaveBeenCalled()
  })

  it('refetches every 2 seconds after an upload while a file is UNKNOWN', async () => {
    await render()
    await upload()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(mocks.refetch).toHaveBeenCalledTimes(5)
  })

  it('stops after 60 seconds', async () => {
    await render()
    await upload()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(70_000)
    })
    const calls = mocks.refetch.mock.calls.length
    expect(calls).toBeGreaterThan(0)
    expect(calls).toBeLessThanOrEqual(30)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000)
    })
    expect(mocks.refetch).toHaveBeenCalledTimes(calls)
  })

  it('does not poll while the page is hidden', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await render()
    await upload()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(mocks.refetch).not.toHaveBeenCalled()
    visibility.mockRestore()
  })

  it('says so and offers another try when a cancelled upload cannot be removed', async () => {
    let finish: (source: { id: string; fileName: string }) => void = () => undefined
    mocks.upload.mockReset().mockReturnValue(new Promise((resolve) => (finish = resolve)))
    mocks.remove.mockReset().mockRejectedValue(new Error('down'))
    await render()
    await upload()
    const cancel = container?.querySelector<HTMLButtonElement>(`button[aria-label="${DOCUMENT_UPLOAD_CANCEL}"]`)
    await act(async () => cancel?.click())
    await act(async () => {
      finish({ id: 'u2', fileName: '이력서.pdf' })
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(mocks.show).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ tone: 'err', action: expect.anything() }))
  })
})
