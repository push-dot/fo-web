// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SurfaceHost } from '../../../shared/a2ui'
import { UPLOAD_STOPPED_NOTICE } from '../constants'
import { useChatSession } from '../hooks'

const mocks = vi.hoisted(() => ({
  attach: vi.fn(),
  runTurn: vi.fn(),
}))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  conversationsAttach: mocks.attach,
}))

vi.mock('../utils/chat-turn', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/chat-turn')>()),
  runTurn: mocks.runTurn,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

describe('stopping while a PDF uploads', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const mount = async () => {
    const composer = { setText: vi.fn(), setFile: vi.fn(), setApplicationId: vi.fn() }
    let session: ReturnType<typeof useChatSession> | undefined
    const Probe = () => {
      session = useChatSession({
        id: 'c1',
        people: [],
        accessMode: 'AUTO',
        messages: [],
        running: undefined,
        composer,
        copy: { busy: '', approvalNeeded: '', pollNotice: '', streamError: () => 'stream error', stopFailed: () => '' },
        surfaces: { patch: vi.fn() } as unknown as SurfaceHost,
      })
      return null
    }
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <Probe />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    return { composer, session: () => session }
  }

  beforeEach(() => {
    mocks.attach.mockReset()
    mocks.runTurn.mockReset()
  })

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
  })

  it('restores the text and says the uploaded file stayed in the conversation', async () => {
    const upload = deferred<{ id: string; fileName: string }>()
    mocks.attach.mockReturnValue(upload.promise)
    const { composer, session } = await mount()

    await act(async () => {
      session()?.send({ text: '검토해 줘', intent: 'general', applicationId: '', file: new File(['pdf'], '이력서.pdf') })
    })
    await settle()
    expect(mocks.attach).toHaveBeenCalledTimes(1)

    await act(async () => session()?.stop())
    await act(async () => {
      upload.resolve({ id: 'f1', fileName: '이력서.pdf' })
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await settle()

    expect(composer.setFile).toHaveBeenCalledWith(null)
    expect(composer.setText).toHaveBeenCalled()
    expect(session()?.alert).toBe(UPLOAD_STOPPED_NOTICE)
    expect(mocks.runTurn).not.toHaveBeenCalled()
  })

  it('does not show the upload notice when the upload failed', async () => {
    const upload = deferred<{ id: string; fileName: string }>()
    mocks.attach.mockReturnValue(upload.promise)
    const { session } = await mount()

    await act(async () => {
      session()?.send({ text: '검토해 줘', intent: 'general', applicationId: '', file: new File(['pdf'], '이력서.pdf') })
    })
    await settle()
    await act(async () => session()?.stop())
    await act(async () => {
      upload.reject(new Error('offline'))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    await settle()

    expect(session()?.alert).not.toBe(UPLOAD_STOPPED_NOTICE)
    expect(mocks.runTurn).not.toHaveBeenCalled()
  })
})