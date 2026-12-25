import { Link } from 'react-router-dom'
import { LANDING_FAQS, LANDING_FAQ_TITLE } from './constants'

const LandingFaq = () => (
  <section className="pb-section pb-wrap pb-reveal" aria-labelledby="pb-faq-title">
    <div className="pb-section-head">
      <h2 id="pb-faq-title">{LANDING_FAQ_TITLE}</h2>
    </div>
    <div className="pb-faq-list">
      {LANDING_FAQS.map((item) => (
        <article className="pb-faq-item" key={item.question}>
          <h3>{item.question}</h3>
          <p>{item.answer}</p>
          {item.link ? <Link to={item.link.to}>{item.link.label}</Link> : null}
        </article>
      ))}
    </div>
  </section>
)

export default LandingFaq
