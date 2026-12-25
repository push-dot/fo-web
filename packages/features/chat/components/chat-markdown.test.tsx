// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import ChatMarkdown from './chat-markdown'

const render = (text: string) => {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(<ChatMarkdown text={text} />)
  return host
}

it('draws the kinds as elements', () => {
  const host = render('# 제목\n**굵게** `코드` [링크](https://a.b)\n\n1. 하나\n\n|a|\n|---|\n|1|\n```\nx\n```')
  for (const selector of ['h3', 'strong', 'code', 'a[href="https://a.b"][rel~="noopener"][target="_blank"]', 'ol li', '.chat-table table td', '.chat-code pre', '.chat-code button'])
    expect(host.querySelector(selector), selector).not.toBeNull()
})

it('shows hostile text as text', () => {
  const host = render('<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n[a](javascript:alert(1))\n![b](https://a.b/x.png)\n' + '> '.repeat(500) + '\n' + '**['.repeat(500))
  expect(host.querySelector('script, img, a, iframe, [onerror]')).toBeNull()
  expect(host.textContent).toContain('<script>alert(1)</script>')
})

it('follows an in-app link inside the web and gives a one-line code block one line', () => {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(
    <MemoryRouter>
      <ChatMarkdown text={'[공고](/postings/p1)\n```\nx\n```'} />
    </MemoryRouter>,
  )
  expect(host.querySelector('a[href="/postings/p1"]')?.getAttribute('target')).toBeNull()
  expect(host.querySelector('.chat-code.one')).not.toBeNull()
})
