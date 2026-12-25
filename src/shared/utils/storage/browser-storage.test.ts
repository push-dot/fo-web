import { afterEach, expect, it, vi } from 'vitest'
import { browserLocalStorage, browserSessionStorage, removeSessionKeys } from './browser-storage'

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(globalThis, 'localStorage')
  Reflect.deleteProperty(globalThis, 'sessionStorage')
})

it('reads blocked storage as none instead of throwing', () => {
  for (const name of ['localStorage', 'sessionStorage'])
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get: () => {
        throw new Error('SecurityError')
      },
    })
  expect(browserLocalStorage()).toBeNull()
  expect(browserSessionStorage()).toBeNull()
  expect(() => removeSessionKeys(() => true)).not.toThrow()
})
