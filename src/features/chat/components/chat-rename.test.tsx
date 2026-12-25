// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '../../../shared/auth/session'
import { data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '../../../shared/test/screen'
import ChatRename from './chat-rename'

const CHAT = { id: 'c1', title: '옛 이름', revision: 1 }
const list = (title: string | null, revision = 2) => ({ body: { data: title === null ? [] : [{ id: 'c1', title, revision }], page: { hasMore: false, nextCursor: null } } })

const open = async (routes: Parameters<typeof fakeServer>[0]) => {
  sessionStore.save({ accessToken: 'at', refreshToken: 'rt', expiresIn: 900, user: { id: 'u', displayName: '검사', locale: 'ko', accountType: 'EMPLOYER', companyId: 'c', companyRole: 'ADMIN' } })
  const server = fakeServer(routes)
  const onClose = vi.fn()
  await mount(<ChatRename {...CHAT} onClose={onClose} />)
  return { server, onClose }
}
const input = () => document.querySelector('input')!
const save = () => [...document.querySelectorAll('button')].find((button) => button.type === 'submit')!
const patches = (calls: string[]) => calls.filter((call) => call.startsWith('PATCH')).length

describe('renaming a conversation', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('stops at the server length and refuses an empty name', async () => {
    const { server } = await open({})
    expect(input().maxLength).toBe(300)
    await fill(input(), '   ')
    expect(save().disabled).toBe(true)
    await submit()
    expect(patches(server.calls())).toBe(0)
  })

  it('sends once for a double press and closes', async () => {
    const { server, onClose } = await open({ 'PATCH conversations/c1': data({}), 'GET conversations': list('새 이름') })
    await fill(input(), '새 이름')
    await act(async () => {
      for (let press = 0; press < 2; press += 1) save().form!.requestSubmit()
    })
    await until(() => expect(onClose).toHaveBeenCalled())
    expect(patches(server.calls())).toBe(1)
  })

  it('keeps the name and says so when the connection is lost', async () => {
    const { onClose } = await open({})
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')))
    await fill(input(), '새 이름')
    await submit()
    await until(() => expect(shown()).toContain('이름을 바꾸지 못했어요'))
    expect(input().value).toBe('새 이름')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes when the lost answer had already renamed it', async () => {
    const { onClose } = await open({ 'PATCH conversations/c1': refusal(409, 'REVISION_CONFLICT'), 'GET conversations': list('새 이름') })
    await fill(input(), '새 이름')
    await submit()
    await until(() => expect(onClose).toHaveBeenCalled())
  })

  it('says a conversation deleted elsewhere is gone', async () => {
    await open({ 'PATCH conversations/c1': refusal(404, 'NOT_FOUND'), 'GET conversations': list(null) })
    await fill(input(), '새 이름')
    await submit()
    await until(() => expect(shown()).toContain('지워졌거나 없는 대화예요'))
  })
})
