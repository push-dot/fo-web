import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { LANDING_FAQS, LANDING_FEATURES, LANDING_PLAN_CREDIT_NOTE, LANDING_PLANS, LANDING_STEPS } from './constants'
import HomePage from './home-page'

const markup = renderToStaticMarkup(
  <MemoryRouter>
    <HomePage />
  </MemoryRouter>,
)

describe('HomePage landing', () => {
  it('leads with Push Bot and two App Store download buttons', () => {
    expect(markup).toContain('<h1 id="pb-hero-title" class="pb-hero-title">Push Bot</h1>')
    expect(markup).toContain('취업 준비를 맡기는 AI 비서')
    expect(markup.match(/href="https:\/\/apps\.apple\.com\/kr\/app\/id6843635252"/g)).toHaveLength(2)
    expect(markup.match(/App Store에서 받기/g)).toHaveLength(2)
  })

  it('renders every feature, step, plan and FAQ', () => {
    for (const { title, body } of LANDING_FEATURES) {
      expect(markup).toContain(title)
      expect(markup).toContain(body)
    }
    for (const { title, body } of LANDING_STEPS) {
      expect(markup).toContain(title)
      expect(markup).toContain(body)
    }
    for (const { name, price, body } of LANDING_PLANS) {
      expect(markup).toContain(name)
      expect(markup).toContain(price)
      expect(markup).toContain(body)
    }
    for (const { question, answer } of LANDING_FAQS) {
      expect(markup).toContain(question)
      expect(markup).toContain(answer)
    }
    expect(markup).toContain('구독은 매월 자동으로 갱신되고, iPhone 설정에서 언제든 해지할 수 있어요.')
  })

  it('shows the credit note on PRO and ULTRA only', () => {
    const cards = markup.split('<li class="pb-plan').slice(1)
    const card = (name: string) => cards.find((item) => item.includes(`<h3>${name}</h3>`)) ?? ''
    expect(cards).toHaveLength(3)
    expect(card('FREE')).not.toContain(LANDING_PLAN_CREDIT_NOTE)
    expect(card('PRO')).toContain(LANDING_PLAN_CREDIT_NOTE)
    expect(card('ULTRA')).toContain(LANDING_PLAN_CREDIT_NOTE)
  })

  it('links the privacy answer to the policy page', () => {
    expect(markup).toContain('href="/privacy"')
    expect(markup).toContain('개인정보 처리방침에서 자세히 보기')
  })

  it('gives every screenshot its size and Korean alt, and lazy-loads all but the hero', () => {
    const images = [...markup.matchAll(/<img[^>]+>/g)].map((match) => match[0])
    expect(images).toHaveLength(5)
    for (const image of images) {
      expect(image).toContain('width="1320"')
      expect(image).toContain('height="2868"')
      expect(image).toMatch(/alt="[^"]*[가-힣][^"]*"/)
    }
    expect(images[0]).toContain('src="/images/push-bot/shot-home.png"')
    expect(images[0]).toContain('loading="eager"')
    for (const image of images.slice(1)) expect(image).toContain('loading="lazy"')
  })

  it('starts with h1 and nests h3 only below h2', () => {
    const levels = [...markup.matchAll(/<h([1-6])/g)].map((match) => Number(match[1]))
    expect(levels[0]).toBe(1)
    expect(levels).not.toContain(4)
    expect(levels).not.toContain(5)
    expect(levels).not.toContain(6)
    expect(levels.indexOf(2)).toBeGreaterThan(0)
    expect(levels.indexOf(3)).toBeGreaterThan(levels.indexOf(2))
  })
})
