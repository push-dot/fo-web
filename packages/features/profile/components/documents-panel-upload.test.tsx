// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@push/api-client'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListedSource } from '@web/core/api/sources'
import DocumentsPanel from './documents-panel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  data: [] as ListedSource[],
  refetch: vi.fn(),
  upload: vi.fn(),
  toastShow: vi.fn(),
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
  removeDocument: vi.fn(),
  renameDocument: vi.fn(),
  uploadResume: mocks.upload,
}))

vi.mock('../hooks', () => ({
  useUndoDelete: () => ({ hidden: [], start: vi.fn(), undo: vi.fn() }),
}))

vi.mock('../../../ui/toast', () => ({
  default: () => null,
  useToast: () => ({ message: null, tone: 'info', action: null, show: mocks.toastShow }),
}))

const UNREADABLE = '글자를 읽을 수 없는 파일이에요. 암호를 풀고, 열리는지 확인한 뒤 글자를 선택할 수 있는 PDF나 Word 파일로 올려 주세요. 너무 긴 파일은 나눠서 올려 주세요.'

const existing: ListedSource = {
  id: 'u1',
  fileName: '기존 이력서.pdf',
  mimeType: 'application/pdf',
  size: 1,
  pageCount: null,
  createdAt: null,
  origin: 'UPLOAD',
  textQuality: 'READY',
}

describe('documents panel upload failures', () => {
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

  const pick = async (name: string) => {
    const input = container?.querySelector<HTMLInputElement>('input[type="file"]')
    const file = new File(['pdf'], name, { type: 'application/pdf' })
    Object.defineProperty(input, 'files', { value: [file], configurable: true })
    await act(async () => {
      input?.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    return file
  }

  const alert = () => container?.querySelector('[role="alert"]')

  beforeEach(() => {
    vi.useFakeTimers()
    mocks.data = [existing]
    mocks.refetch.mockReset().mockResolvedValue({})
    mocks.upload.mockReset()
    mocks.toastShow.mockReset()
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
    vi.useRealTimers()
  })

  it('shows the file name and the unreadable notice without a toast on 422', async () => {
    mocks.upload.mockRejectedValue(
      new ApiError('unreadable', 'UNREADABLE_SOURCE', 422, { field: 'file' }),
    )
    await render()
    await pick('스캔한 이력서.pdf')

    expect(alert()?.textContent).toContain('스캔한 이력서')
    expect(alert()?.textContent).toContain(UNREADABLE)
    expect(mocks.toastShow).not.toHaveBeenCalled()
  })

  it('shows the refusal under the file name when the check cannot answer', async () => {
    mocks.upload.mockRejectedValue(new ApiError('down', 'TEMPORARILY_UNAVAILABLE', 503))
    await render()
    await pick('이력서.pdf')

    expect(alert()?.textContent).toContain('지금은 파일을 확인할 수 없어서 저장하지 않았어요. 잠시 뒤에 다시 올려 주세요.')
    expect(mocks.toastShow).not.toHaveBeenCalled()
  })

  it('keeps the failure toast for any other 503', async () => {
    mocks.upload.mockRejectedValue(new ApiError('down', 'INTERNAL', 503))
    await render()
    await pick('이력서.pdf')

    expect(alert()).toBeNull()
    expect(mocks.toastShow).toHaveBeenCalledWith(
      '파일을 올리지 못했어요. 잠시 후 다시 시도해 주세요.',
      { tone: 'err' },
    )
  })

  it('shows nothing when the cancelled file comes back unreadable', async () => {
    let reject: (error: unknown) => void = () => undefined
    mocks.upload.mockReturnValue(
      new Promise((_, r) => {
        reject = r
      }),
    )
    await render()
    const file = await pick('취소한 이력서.pdf')

    const cancel = container?.querySelector<HTMLButtonElement>('button[aria-label="올리기 취소"]')
    await act(async () => {
      cancel?.click()
    })
    await act(async () => {
      reject(new ApiError('unreadable', 'UNREADABLE_SOURCE', 422, { field: 'file' }))
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(file.name).toBe('취소한 이력서.pdf')
    expect(alert()).toBeNull()
    expect(mocks.toastShow).not.toHaveBeenCalled()
  })

  it('clears the unreadable notice when a valid file is picked next', async () => {
    mocks.upload.mockRejectedValueOnce(
      new ApiError('unreadable', 'UNREADABLE_SOURCE', 422, { field: 'file' }),
    )
    await render()
    await pick('스캔한 이력서.pdf')
    expect(alert()).not.toBeNull()

    mocks.upload.mockResolvedValue({ id: 'u2', fileName: '새 이력서.pdf' })
    await pick('새 이력서.pdf')

    expect(alert()).toBeNull()
  })
})
