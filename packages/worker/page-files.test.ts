import { existsSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createHandler, type Env } from './handler'
import { PAGE_MODULES, SHELL_MODULE } from './page-modules'
import { APP_ROUTES } from './routes'

const COMPANY = 'https://company.push.devcyjoon.tech'
const FILES = { '/employer/chat': ['/assets/chat.js', '/assets/chat.css'] }

const env = (files: () => Response): Env => ({
  ASSETS: {
    fetch: async (input) => (new URL(typeof input === 'string' ? input : input.url).pathname === '/page-files.json' ? files() : new Response('<html><head></head><body><div id="root"></div></body></html>')),
  },
})

const open = async (address: string, files = () => Response.json(FILES), agent = '') => {
  const response = await createHandler('').fetch(new Request(address, { headers: { 'User-Agent': agent } }), env(files))
  return { status: response.status, text: await response.text() }
}

afterEach(() => vi.unstubAllGlobals())

describe('the page files named in the HTML', () => {
  it('names them for a company page and not on the landing host', async () => {
    const { text } = await open(`${COMPANY}/employer/chat`)
    expect(text).toContain('<link rel="modulepreload" crossorigin href="/assets/chat.js">')
    expect(text).toContain('<link rel="preload" as="style" crossorigin href="/assets/chat.css">')
    expect((await open('https://push.devcyjoon.tech/employer/chat')).text).not.toContain('/assets/chat')
  })

  it('names none for a crawler', async () => {
    expect((await open(`${COMPANY}/employer/chat`, undefined, 'Googlebot')).text).not.toContain('/assets/chat')
  })

  it.each([
    ['a missing file', () => new Response(null, { status: 404 })],
    ['a page in its place', () => new Response('<html></html>')],
  ])('answers as before with %s', async (_, files) => {
    expect(await open(`${COMPANY}/employer/chat`, files)).toEqual(await open(`${COMPANY}/employer/chat`, () => Response.json({})))
  })

  it('has every route in a table', () => {
    const elsewhere = /^\/(invite(\/:code)?$|postings$|(paid-terms|terms|privacy|privacy-consent|marketing-consent)(\/|$)|support$)/
    const named = Object.values(PAGE_MODULES).flatMap(Object.keys)
    expect(APP_ROUTES.map(({ path }) => path).filter((path) => !elsewhere.test(path) && !named.includes(path))).toEqual([])
  })

  it('names files that exist', () => {
    const sources = [SHELL_MODULE, ...Object.values(PAGE_MODULES).flatMap((table) => Object.values(table).flat())]
    expect(sources.filter((source) => !existsSync(new URL(`../../${source}`, import.meta.url)))).toEqual([])
  })
})
