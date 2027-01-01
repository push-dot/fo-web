// @vitest-environment happy-dom
import { expect, it } from 'vitest'
import { FIRST_VIEW_DATA_ID } from '@web/core/config/first-view'
import { queryClient } from './query-client'
import { seedFirstData } from './take-over'

const staleAfter = (age: number) => {
  queryClient.clear()
  document.body.innerHTML = `<script type="application/json" id="${FIRST_VIEW_DATA_ID}">${JSON.stringify({ pages: [{ data: [], page: {}, readAt: Date.now() - age }], pageParams: [null] })}</script>`
  seedFirstData()
  return queryClient.getQueryCache().find({ queryKey: ['postings', ''] })!.isStaleByTime(30_000)
}

it('reads a kept list again only when it was read more than 30 seconds ago', () => {
  expect(staleAfter(40_000)).toBe(true)
  expect(staleAfter(10_000)).toBe(false)
})
