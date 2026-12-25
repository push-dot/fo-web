import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_STORE_PENDING } from '../../shared/config/app-store'
import { LANDING_FAQS, LANDING_FEATURES, LANDING_PLAN_CREDIT_NOTE, LANDING_PLANS, LANDING_STEPS } from './constants'
import HomePage from './home-page'

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

const occurrences = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

afterEach(() => vi.unstubAllEnvs())

describe('HomePage landing', () => {
  it('shows no App Store link and one plain release note in each place while the setting is missing', () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', undefined)
    const markup = render()

    expect(markup).toContain('<h1 id="pb-hero-title" class="pb-hero-title">Push Bot</h1>')
    expect(markup).toContain('Push의 iPhone 앱, 취업 준비를 맡기는 AI 비서')
    expect(markup).not.toContain('apps.apple.com')
    expect(markup).not.toContain('App Store에서 받기')
    expect(markup).not.toContain('App Store에서 Push Bot을 내려받으면 바로 시작할 수 있어요.')
    expect(occurrences(markup, new RegExp(APP_STORE_PENDING, 'g'))).toBe(2)
  })

  it('treats any value other than 1 as off', () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', 'true')
    const markup = render()

    expect(markup).not.toContain('apps.apple.com')
    expect(occurrences(markup, new RegExp(APP_STORE_PENDING, 'g'))).toBe(2)
  })

  it('shows the download buttons and the download sentence when the setting is 1', () => {
    vi.stubEnv('VITE_APP_STORE_LIVE', '1')
    const markup = render()

    expect(markup.match(/href="https:\/\/apps\.apple\.com\/kr\/app\/id6843635252"/g)).toHaveLength(2)
    expect(markup.match(/App Store에서 받기/g)).toHaveLength(2)
    expect(markup).toContain('App Store에서 Push Bot을 내려받으면 바로 시작할 수 있어요.')
    expect(markup).not.toContain(APP_STORE_PENDING)
  })

  it('renders every feature, step, plan and FAQ', () => {
    const markup = render()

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
    const markup = render()
    const cards = markup.split('<li class="pb-plan').slice(1)
    const card = (name: string) => cards.find((item) => item.includes(`<h3>${name}</h3>`)) ?? ''
    expect(cards).toHaveLength(3)
    expect(card('FREE')).not.toContain(LANDING_PLAN_CREDIT_NOTE)
    expect(card('PRO')).toContain(LANDING_PLAN_CREDIT_NOTE)
    expect(card('ULTRA')).toContain(LANDING_PLAN_CREDIT_NOTE)
  })

  it('links the privacy answer to the policy page', () => {
    const markup = render()

    expect(markup).toContain('href="/privacy"')
    expect(markup).toContain('개인정보 처리방침에서 자세히 보기')
  })

  it('gives every screenshot its size and Korean alt, and lazy-loads all but the hero', () => {
    const markup = render()
    const images = [...markup.matchAll(/<img[^>]+>/g)].map((match) => match[0])
    expect(images).toHaveLength(5)
    for (const image of images) {
      expect(image).toContain('width="1320"')
      expect(image).toContain('height="2868"')
      expect(image).toMatch(/alt="[^"]*[가-힣][^"]*"/)
    }
    expect(images[0]).toContain('src="/images/push-bot/shot-home-v2-660.webp"')
    for (const image of images) {
      const files = [...image.matchAll(/\/images\/push-bot\/[\w-]+\.webp/g)].map((match) => match[0])
      expect(files).toHaveLength(4)
      for (const file of files) expect(existsSync(`public${file}`)).toBe(true)
      expect(image).toMatch(/sizes="[^"]+px"/)
    }
    expect(images[0]).toContain('loading="eager"')
    for (const image of images.slice(1)) expect(image).toContain('loading="lazy"')
  })

  it('shows four features, each with its own picture, in order', () => {
    expect(LANDING_FEATURES.map((feature) => [feature.title, feature.name])).toEqual([
      ['채용 공고 분석', 'shot-analysis-v2'],
      ['서류 작성과 수정', 'shot-resume-v2'],
      ['보관함', 'shot-library-v2'],
      ['지원 관리', 'shot-applications-v2'],
    ])
  })

  it('starts with h1 and nests h3 only below h2', () => {
    const markup = render()
    const levels = [...markup.matchAll(/<h([1-6])/g)].map((match) => Number(match[1]))
    expect(levels[0]).toBe(1)
    expect(levels).not.toContain(4)
    expect(levels).not.toContain(5)
    expect(levels).not.toContain(6)
    expect(levels.indexOf(2)).toBeGreaterThan(0)
    expect(levels.indexOf(3)).toBeGreaterThan(levels.indexOf(2))
  })
})