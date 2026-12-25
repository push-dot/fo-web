import { LANDING_FEATURES } from './constants'
import PhoneShot from './phone-shot'
import { FEATURE_SHOT_SIZES } from './shot-sources'

const LandingFeatures = () => (
  <section className="pb-section pb-wrap pb-reveal" aria-labelledby="pb-features-title">
    <div className="pb-section-head">
      <h2 id="pb-features-title">이런 일을 맡길 수 있어요</h2>
    </div>
    <div className="pb-feature-grid">
      {LANDING_FEATURES.map((feature) => (
        <article className="pb-feature" key={feature.title}>
          <div className="pb-feature-copy">
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </div>
          <PhoneShot name={feature.name} alt={feature.alt} sizes={FEATURE_SHOT_SIZES} className="pb-phone-feature" />
        </article>
      ))}
    </div>
  </section>
)

export default LandingFeatures
