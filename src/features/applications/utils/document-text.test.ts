import { describe, expect, it } from 'vitest'

import { documentText } from './document-text'

describe('documentText', () => {
  it('reads the words of a stored document, one block a line', () => {
    const stored = JSON.stringify({
      type: 'doc',
      content: [
        { type: 'heading', content: [{ type: 'text', text: '소개' }] },
        { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '화면을 ' }, { type: 'text', text: '만들어요' }] }] }] },
      ],
    })
    expect(documentText(stored)).toBe('소개\n화면을 만들어요')
  })

  it.each(['그냥 쓴 글', '{"name":"검사"}', '12', ''])('keeps %j as it is', (text) => {
    expect(documentText(text)).toBe(text)
  })
})
