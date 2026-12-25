// @vitest-environment happy-dom
import type { Session } from '@push/api-client'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

import { sessionStore } from './session'
import { useSession } from './use-session'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it('sees a session that ended between the first draw and the subscription', () => {
  sessionStore.save({ accessToken: 'at', refreshToken: 'rt', user: { id: 'u1', displayName: '서준' } } as unknown as Session)
  const Name = () => {
    const session = useSession()
    if (session) sessionStore.expire()
    return <p>{session?.user.displayName ?? '손님'}</p>
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  act(() => root.render(<Name />))
  expect(container.textContent).toBe('손님')
  act(() => root.unmount())
})
