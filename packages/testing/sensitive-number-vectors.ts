import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Vectors = { today: string; masked: { text: string; masked: string }[]; kept: string[] }

export const vectors = (): Vectors => JSON.parse(readFileSync(join(process.cwd(), 'packages/core/generated/sensitive-number-vectors.json'), 'utf8'))
