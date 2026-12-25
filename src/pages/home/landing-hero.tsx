import AppStoreButton from './app-store-button'
import { HERO_SHOT, LANDING_HERO } from './constants'
import PhoneShot from './phone-shot'
import { HERO_SHOT_SIZES } from './shot-sources'

const LandingHero = () => (
  <section className="pb-hero pb-wrap" aria-labelledby="pb-hero-title">
    <div className="pb-hero-copy">
      <h1 id="pb-hero-title" className="pb-hero-title">
        {LANDING_HERO.title}
      </h1>
      <p className="pb-hero-tagline">{LANDING_HERO.tagline}</p>
      <p className="pb-hero-body">{LANDING_HERO.body}</p>
      <div className="pb-hero-actions">
        <AppStoreButton />
      </div>
    </div>
    <PhoneShot {...HERO_SHOT} sizes={HERO_SHOT_SIZES} eager className="pb-phone-hero" />
  </section>
)

export default LandingHero
