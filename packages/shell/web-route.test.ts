// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { WEB_ROUTES } from '@web/features/chat'
import { productFiles } from '../../lint/product-files'

const router = productFiles()
  .filter((file) => /(routes|router)\.tsx$/.test(file))
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')

it('follows only addresses the router has', () => {
  const paths = [...router.matchAll(/path="([^"]+)"/g)].map((match) => match[1])
  expect(WEB_ROUTES.filter((route) => !paths.includes(route))).toEqual([])
})
