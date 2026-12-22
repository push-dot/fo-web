import { LANDING_PLANS } from './constants'

const LandingPlans = () => (
  <section className="pb-section pb-wrap pb-reveal" aria-labelledby="pb-plans-title">
    <div className="pb-section-head">
      <h2 id="pb-plans-title">플랜</h2>
      <p>무료로 시작하고, 필요할 때 더 쓸 수 있어요.</p>
    </div>
    <div className="pb-plans-layout">
      <div>
        <ul className="pb-plan-list">
          {LANDING_PLANS.map((plan) => (
            <li className={plan.highlight ? 'pb-plan pb-plan-pro' : 'pb-plan'} key={plan.name}>
              <h3>{plan.name}</h3>
              <p className="pb-plan-price">{plan.price}</p>
              <div className="pb-plan-body">
                <p>{plan.body}</p>
                {plan.note ? <p className="c1 t3">{plan.note}</p> : null}
              </div>
            </li>
          ))}
        </ul>
        <p className="pb-plan-note">
          한국 App Store 가격이에요. 구독은 매월 자동으로 갱신되고, iPhone 설정에서 언제든 해지할 수 있어요.
        </p>
      </div>
    </div>
  </section>
)

export default LandingPlans
