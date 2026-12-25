import { describe, expect, it } from 'vitest'
import { answerParts } from './answer-text'
import { markdownBlocks, markdownInline } from './markdown'

describe('markdown blocks', () => {
  it('reads each kind', () => {
    const text = '## 제목\n문단 한 줄\n둘째 줄\n\n- 하나\n  - 안쪽\n3. 셋\n\n> 인용\n\n| a | b |\n|---|:--:|\n| 1 | x\\|y |\n```js\nconst a = 1\n\n# 코드 안\n```'
    expect(markdownBlocks(text)).toEqual([
      { kind: 'heading', major: true, text: '제목' },
      { kind: 'paragraph', text: '문단 한 줄\n둘째 줄' },
      { kind: 'list', ordered: false, start: 1, items: [{ depth: 0, text: '하나' }, { depth: 1, text: '안쪽' }] },
      { kind: 'list', ordered: true, start: 3, items: [{ depth: 0, text: '셋' }] },
      { kind: 'quote', text: '인용' },
      { kind: 'table', head: ['a', 'b'], rows: [['1', 'x|y']] },
      { kind: 'code', text: 'const a = 1\n\n# 코드 안' },
    ])
  })

  it('reads bold, inline code and safe links', () => {
    expect(markdownInline('**굵게 `코드`** [가](https://a.b/c_(d)) [메일](mailto:a@b.co)')).toEqual([
      { kind: 'bold', children: [{ kind: 'text', text: '굵게 ' }, { kind: 'code', text: '코드' }] },
      { kind: 'text', text: ' ' },
      { kind: 'link', label: '가', href: 'https://a.b/c_(d)' },
      { kind: 'text', text: ' ' },
      { kind: 'link', label: '메일', href: 'mailto:a@b.co' },
    ])
  })

  it('makes no link from any other address and loads no image', () => {
    for (const href of ['javascript:alert(1)', 'JaVaScRiPt:x', 'data:text/html,a', '//evil.test', '/nowhere/1', 'vbscript:x'])
      expect(markdownInline(`[누르기](${href})`).some((part) => part.kind === 'link'), href).toBe(false)
    expect(markdownInline('![그림](https://a.b/x.png)')).toEqual([{ kind: 'text', text: '그림' }])
  })

  it('keeps half a table as a table while it is written', () => {
    for (const half of ['| a | b |', '| a | b |\n|--', '| a | b |\n|---|---|\n| 1', '| a | b |\n|---|---|\n| 1 | 2 |'])
      expect(markdownBlocks(half, true).map((block) => block.kind), half).toEqual(['table'])
    expect(markdownBlocks('| 그냥 줄 |').map((block) => block.kind)).toEqual(['paragraph'])
  })

  it('keeps half a code block as one code block', () => {
    expect(markdownBlocks('```js\na\n\nb\n``', true)).toEqual([{ kind: 'code', text: 'a\n\nb' }])
    expect(answerParts('```\na\n\n1. b\n확인할 점 · c').map((part) => part.kind)).toEqual(['para'])
  })

  it('reads 20,000 characters and hostile repeats quickly', () => {
    const long = '**굵게** 와 `코드` [링크](https://a.b) 문장이에요.\n| a | b |\n|---|---|\n| 1 | 2 |\n\n'.repeat(330)
    const hostile = ['**a'.repeat(7000), '['.repeat(20000), '`'.repeat(20000), '- ' + ' '.repeat(20000), '> '.repeat(10000), '|'.repeat(20000), '  '.repeat(5000) + '- x']
    expect(long.length).toBeGreaterThan(20000)
    const started = performance.now()
    for (const text of [long, ...hostile])
      for (const block of markdownBlocks(text, true)) if (block.kind === 'paragraph') markdownInline(block.text)
    expect(performance.now() - started).toBeLessThan(2000)
  })
})
