import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { UPLOAD_PRIVACY_NOTE, UPLOAD_PRIVACY_NOTE_EN } from '../shared/config/upload'

const SRC = fileURLToPath(new URL('../', import.meta.url))

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  )

const sourceFiles = walk(SRC).filter((file) => file.endsWith('.tsx'))

const fileInputs = sourceFiles.flatMap((file) => {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(/<input\b[^>]*type="file"[^>]*>/g)].map((match) => ({ file, source, tag: match[0] }))
})

describe('upload privacy note', () => {
  it('uses the exact Korean and English sentences from one shared constant', () => {
    expect(UPLOAD_PRIVACY_NOTE).toBe('주민등록번호는 가리고 올려 주세요.')
    expect(UPLOAD_PRIVACY_NOTE_EN).toBe('Cover any resident registration number before you upload.')
  })

  it('lists every file input in the app', () => {
    const files = [...new Set(fileInputs.map(({ file }) => relative(SRC, file)))].sort()

    expect(files).toEqual([
      'features/chat/components/chat-composer.tsx',
      'features/company/components/company-panel.tsx',
      'features/profile/components/documents-panel.tsx',
      'features/profile/components/profile-edit-form.tsx',
      'features/social/components/composer-sheet.tsx',
      'pages/employer/posting-editor-page.tsx',
    ])
    expect(fileInputs).toHaveLength(7)
  })

  it('connects every file input to a visible note that uses the shared sentence', () => {
    for (const { file, source, tag } of fileInputs) {
      const reference = tag.match(/aria-describedby=\{([^}]+)\}/)?.[1]
      expect(reference, `${relative(SRC, file)}: ${tag}`).toBeTruthy()
      expect(source, relative(SRC, file)).toContain(`<UploadNote id={${reference}}`)
    }
  })
})
