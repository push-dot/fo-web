import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]!).find((body) => body.includes('vite:preloadError'))!

const ORIGIN = 'https://push.test'

const boot = ({ stored = new Map<string, string>(), online = true, storage = true } = {}) => {
  const listeners = new Map<string, (event: unknown) => void>()
  const reload = vi.fn()
  const made: { textContent: string }[] = []
  const children: unknown[] = []
  let changed = () => {}
  const root = {
    get firstChild() {
      return children[0] ?? null
    },
    get lastChild() {
      return children.at(-1) ?? null
    },
    append: (child: unknown) => {
      children.push(child)
      changed()
    },
  }
  class MutationObserver {
    constructor(callback: () => void) {
      this.callback = callback
    }
    private callback: () => void
    observe = () => (changed = this.callback)
    disconnect = () => (changed = () => {})
  }
  const sessionStorage = {
    getItem: (key: string) => {
      if (!storage) throw new Error('blocked')
      return stored.get(key) ?? null
    },
    setItem: (key: string, value: string) => void stored.set(key, value),
  }
  const document = {
    getElementById: () => root,
    createElement: () => {
      const node = { textContent: '', style: {}, addEventListener: () => {}, append: () => {}, remove: () => void children.splice(children.indexOf(node), 1) }
      made.push(node)
      return node
    },
  }
  runInNewContext(script, {
    addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
    location: { origin: ORIGIN, reload },
    navigator: { onLine: online },
    sessionStorage,
    document,
    setTimeout,
    Date,
    JSON,
    MutationObserver,
  })
  return {
    reload,
    root,
    shown: () => children,
    words: () => made.map((node) => node.textContent).join(' '),
    preload: (payload?: object) => listeners.get('vite:preloadError')!({ payload }),
    missing: (tagName: 'SCRIPT' | 'LINK', url: string) => listeners.get('error')!({ target: { tagName, src: url, href: url } }),
    type: (value: string, searching = false) => {
      const field = { value, isConnected: true, closest: () => (searching ? {} : null) }
      listeners.get('input')!({ target: field })
      return field
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('recovering when a release removed a file', () => {
  it.each(['SCRIPT', 'LINK'] as const)('reloads once right away and offers a retry when the entry %s is missing', (tag) => {
    const page = boot()
    page.missing(tag, `${ORIGIN}/assets/index-old.js`)
    page.missing(tag, `${ORIGIN}/assets/index-old.css`)
    vi.advanceTimersByTime(0)

    expect(page.reload).toHaveBeenCalledTimes(1)
    expect(page.words()).toContain('다시 시도')
  })

  it('keeps its own retry only until the app puts something on the page', () => {
    const page = boot()
    page.missing('LINK', `${ORIGIN}/assets/legal-page-old.js`)
    expect(page.shown()).toHaveLength(1)

    const appScreen = { textContent: 'app' }
    page.root.append(appScreen)

    expect(page.shown()).toEqual([appScreen])
  })

  it('reloads for a page chunk that cannot be loaded', () => {
    const page = boot()
    page.preload()
    vi.advanceTimersByTime(1)

    expect(page.reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload for a file the error report marks, and still reloads for one that fails with it', () => {
    const quiet = boot()
    const report: { quiet?: boolean } = {}
    quiet.preload(report)
    report.quiet = true
    vi.runAllTimers()
    expect(quiet.reload).not.toHaveBeenCalled()

    const both = boot()
    const marked: { quiet?: boolean } = {}
    both.preload(marked)
    both.preload(new Error('page chunk'))
    marked.quiet = true
    vi.runAllTimers()
    expect(both.reload).toHaveBeenCalledTimes(1)
  })

  it('leaves files of other origins and outside the build alone', () => {
    const page = boot()
    page.missing('SCRIPT', 'https://js.example.com/assets/sdk.js')
    page.missing('LINK', `${ORIGIN}/favicon.png`)
    vi.runAllTimers()

    expect(page.reload).not.toHaveBeenCalled()
  })

  it('waits longer each time and stops after three, so it never loops', () => {
    const stored = new Map<string, string>()
    const waits = [0, 10_000, 45_000]
    for (const wait of waits) {
      const page = boot({ stored })
      page.preload()
      vi.advanceTimersByTime(Math.max(wait - 1, 0))
      if (wait) expect(page.reload).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(page.reload).toHaveBeenCalledTimes(1)
    }
    const fourth = boot({ stored })
    fourth.preload()
    vi.runAllTimers()
    expect(fourth.reload).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300_000)
    const later = boot({ stored })
    later.preload()
    vi.advanceTimersByTime(1)
    expect(later.reload).toHaveBeenCalledTimes(1)
  })

  it('never reloads over something typed, also when it is typed during the wait', () => {
    const typed = boot()
    typed.type('지원 동기')
    typed.preload()
    vi.runAllTimers()
    expect(typed.reload).not.toHaveBeenCalled()

    const waiting = boot({ stored: new Map([['push-reload', JSON.stringify({ since: Date.now(), count: 1 })]]) })
    waiting.preload()
    waiting.type('지원 동기')
    vi.runAllTimers()
    expect(waiting.reload).not.toHaveBeenCalled()
  })

  it('still reloads when the typed text is gone from the page or was only a search', () => {
    const page = boot()
    page.type('개발', true)
    const field = page.type('메모')
    field.isConnected = false
    page.preload()
    vi.runAllTimers()

    expect(page.reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload offline or when it cannot count its reloads', () => {
    for (const page of [boot({ online: false }), boot({ storage: false })]) {
      page.preload()
      vi.runAllTimers()
      expect(page.reload).not.toHaveBeenCalled()
    }
  })
})
