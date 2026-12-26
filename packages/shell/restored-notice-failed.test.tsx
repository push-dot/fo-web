// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { reportOnce } from '@web/core/monitoring'
import { sessionStore } from '@web/core/session/session'
import { mount, shown, unmount, until } from '@web/testing/test/screen'
import RestoredNoticeHost from './restored-notice-host'

vi.mock('@web/core/monitoring', () => ({ reportOnce: vi.fn() }))
vi.mock('./restored-notice', () => {
  throw new Error('chunk gone')
})

describe('the restored notice that cannot be loaded', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
  })

  it('leaves the app running without it', async () => {
    await mount(
      <>
        <p>app</p>
        <RestoredNoticeHost />
      </>,
    )
    sessionStore.save({ accessToken: 'at', refreshToken: 'rt', expiresIn: 900, restored: true } as never)
    await until(() => expect(reportOnce).toHaveBeenCalledWith('restored notice not loaded', expect.anything()))
    expect(shown()).toBe('app')
  })
})
