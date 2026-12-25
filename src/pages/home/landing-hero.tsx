import AppStoreButton from './app-store-button'
import { HERO_SHOT } from './constants'
import PhoneShot from './phone-shot'
import { HERO_SHOT_SIZES } from './shot-sources'

const LandingHero = () => (
  <section className="pb-hero pb-wrap" aria-labelledby="pb-hero-title">
    <div className="pb-hero-copy">
      <h1 id="pb-hero-title" className="pb-hero-title">
        Push Bot
      </h1>
      <p className="pb-hero-tagline">취업 준비를 맡기는 AI 비서</p>
      <p className="pb-hero-body">공고 분석부터 서류 수정, 지원 알림까지 맡길 수 있어요.</p>
      <div className="pb-hero-actions">
        <AppStoreButton />
      </div>
    </div>
    <PhoneShot {...HERO_SHOT} sizes={HERO_SHOT_SIZES} eager className="pb-phone-hero" />
  </section>
)

export default LandingHero
