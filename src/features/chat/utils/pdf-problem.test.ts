import { expect, it } from 'vitest'
import { pdfProblem } from './pdf-problem'

const file = (name: string, size: number, type = 'application/pdf') => ({ name, size, type })

it('refuses on pick what the server refuses', () => {
  expect(pdfProblem(file('a.pdf', 20 << 20))).toBeNull()
  expect(pdfProblem(file('A.PDF', 10, ''))).toBeNull()
  expect(pdfProblem(file('a.png', 10, 'image/png'))).toBe('PDF 파일만 올릴 수 있어요.')
  expect(pdfProblem(file('a.pdf', 0))).not.toBeNull()
  expect(pdfProblem(file('a.pdf', (20 << 20) + 1))).not.toBeNull()
})
