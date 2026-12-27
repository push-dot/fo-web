// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ProfileEditForm from './profile-edit-form'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const upload = vi.hoisted(() => vi.fn())

vi.mock('../api/fetchers', () => ({ uploadAvatar: upload }))

const profile = { displayName: '다솜', headline: '', intro: '', careers: [], skills: [], careerStatus: null, jobCategory: null, tenureYears: null, avatarUrl: null } as never

afterEach(() => {
  document.body.innerHTML = ''
})

describe('saving a profile while the photo uploads', () => {
  it('waits for the photo so that it is not left out', async () => {
    let finish: (image: { key: string; url: string }) => void = () => undefined
    upload.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const save = vi.fn()
    const page = document.body.appendChild(document.createElement('div'))
    await act(async () => createRoot(page).render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <ProfileEditForm profile={profile} busy={false} onSave={save} onCancel={() => undefined} onPhotoFail={() => undefined} /> }])} />))
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'a.png', { type: 'image/png' })] })
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const button = page.querySelector<HTMLButtonElement>('button[type="submit"]')!
    expect(button.disabled).toBe(true)
    const change = page.querySelector<HTMLButtonElement>('.mp-photo button')!
    expect([change.disabled, change.getAttribute('aria-busy')]).toEqual([true, 'true'])
    await act(async () => finish({ key: 'k', url: '/k.png' }))
    expect(button.disabled).toBe(false)
    await act(async () => button.click())
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ avatarKey: 'k' }), expect.anything())
  })
})
