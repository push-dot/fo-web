import { LANDING_STEPS } from './constants'

const LandingSteps = () => (
  <section className="pb-section pb-wrap pb-reveal" aria-labelledby="pb-steps-title">
    <div className="pb-section-head">
      <h2 id="pb-steps-title">이렇게 써요</h2>
    </div>
    <ol className="pb-steps">
      {LANDING_STEPS.map((step, index) => (
        <li className="pb-step" key={step.title}>
          <span className="pb-step-num" aria-hidden="true">
            {index + 1}
          </span>
          <h3>{step.title}</h3>
          <p>{step.body}</p>
        </li>
      ))}
    </ol>
  </section>
)

export default LandingSteps
