import { expect, it } from 'vitest'
import { realDate } from './verify-input'

it('knows which dates exist', () => {
  expect(realDate('20240229')).toBe(true)
  for (const date of ['20261345', '20260229', '20260400', '2026', '00000000']) expect(realDate(date), date).toBe(false)
})
