// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { WEB_ROUTES } from '@web/features/chat'

const router = readFileSync('src/app/router.tsx', 'utf8')

it('follows only addresses the router has', () => {
  const paths = [...router.matchAll(/path="([^"]+)"/g)].map((match) => match[1])
  expect(WEB_ROUTES.filter((route) => !paths.includes(route))).toEqual([])
})
