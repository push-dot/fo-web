import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createElement, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { vi } from 'vitest'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type Reply = { status?: number; body?: unknown }

export const data = (value: unknown): Reply => ({ body: { data: value } })

export const refusal = (status: number, code: string, details?: Record<string, unknown>): Reply => ({
  status,
  body: { error: { code, message: code, details } },
})

export const fakeServer = (routes: Record<string, Reply>) => {
  const sent: { call: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const call = `${request.method} ${new URL(request.url).pathname.replace(/^.*\/api\/v1\//, '')}`
    const text = await request.text()
    sent.push({ call, body: text ? (JSON.parse(text) as unknown) : null })
    const reply = routes[call] ?? refusal(404, 'NOT_FOUND')
    const status = reply.status ?? 200
    return new Response(status === 204 ? null : JSON.stringify(reply.body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  return {
    calls: () => sent.map((item) => item.call),
    body: (call: string) => sent.find((item) => item.call === call)?.body,
  }
}

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

export const until = async (check: () => void) => {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    await settle()
    try {
      check()
      return
    } catch {
      continue
    }
  }
  check()
}

let mounted: { root: Root; container: HTMLDivElement } | null = null

let path = ''

const Path = () => {
  const location = useLocation()
  path = `${location.pathname}${location.search}`
  return null
}

export const unmount = () => {
  if (!mounted) return
  act(() => mounted?.root.unmount())
  mounted.container.remove()
  mounted = null
}

export const mount = async (ui: ReactNode, at = '/') => {
  unmount()
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  mounted = { root, container }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  await act(async () => {
    root.render(
      createElement(
        QueryClientProvider,
        { client },
        createElement(MemoryRouter, { initialEntries: [at] }, ui, createElement(Path)),
      ),
    )
  })
  await settle()
}

export const currentPath = () => path

export const shown = () => document.body.textContent ?? ''

const buttonNamed = (name: string) => {
  const found = [...document.querySelectorAll('button')].filter(
    (button) => button.getAttribute('aria-label') === name || button.textContent?.trim() === name,
  )
  const last = found.at(-1)
  if (!last) throw new Error(`no button named ${name}`)
  return last
}

export const click = async (name: string) => {
  const button = buttonNamed(name)
  await act(async () => button.click())
  await settle()
}

export const fill = async (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set
  await act(async () => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

export const submit = async () => {
  const form = document.querySelector('form')
  await act(async () => form?.requestSubmit())
  await settle()
}
