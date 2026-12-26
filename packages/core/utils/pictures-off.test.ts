// @vitest-environment jsdom
import { ApiError } from '@push/api-client'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'

import { notePictureRefusal, usePicturesOff } from './pictures-off'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const Probe = () => createElement('p', null, usePicturesOff() ? 'off' : 'on')

describe('usePicturesOff', () => {
  it('turns off only on the code of the server', () => {
    const container = document.createElement('div')
    const root = createRoot(container)
    act(() => root.render(createElement(Probe)))
    act(() => notePictureRefusal(new ApiError('no', 'PICTURE_HOLDS_NUMBER', 422)))
    expect(container.textContent).toBe('on')
    act(() => notePictureRefusal(new ApiError('no', 'PICTURE_UPLOADS_OFF', 422)))
    expect(container.textContent).toBe('off')
    act(() => root.unmount())
  })
})
