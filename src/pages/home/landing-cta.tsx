import { appStoreLive } from '../../shared/config/app-store'
import AppStoreButton from './app-store-button'

const LandingCta = () => (
  <section className="pb-section pb-wrap pb-reveal" aria-labelledby="pb-cta-title">
    <div className="pb-cta">
      <h2 id="pb-cta-title">공고 하나로 시작해 보세요</h2>
      {appStoreLive() ? <p>App Store에서 Push Bot을 내려받으면 바로 시작할 수 있어요.</p> : null}
      <AppStoreButton />
    </div>
  </section>
)

export default LandingCta