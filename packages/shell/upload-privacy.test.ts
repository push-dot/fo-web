import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { placeless, productFiles } from '../../lint/product-files'
import { UPLOAD_PRIVACY_NOTE, UPLOAD_PRIVACY_NOTE_EN } from '@web/core/config/upload'

const sourceFiles = productFiles().filter((file) => file.endsWith('.tsx'))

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
    const files = [...new Set(fileInputs.map(({ file }) => placeless(file)))].sort()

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
      expect(reference, `${placeless(file)}: ${tag}`).toBeTruthy()
      expect(source, placeless(file)).toContain(`<UploadNote id={${reference}}`)
    }
  })
})
