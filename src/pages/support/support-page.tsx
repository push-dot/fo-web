import { Link } from 'react-router-dom'
import { SUPPORT, SUPPORT_EMAIL } from './constants'

const SupportPage = () => (
  <main className="page legal">
    <article>
      <h1 className="h1">{SUPPORT.title}</h1>
      <p className="b2 t2 legal-date">{SUPPORT.intro}</p>
      <div className="legal-body">
        <section className="legal-section">
          <h2 className="h3">{SUPPORT.services.heading}</h2>
          <ul className="legal-list b2 t2">
            {SUPPORT.services.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="legal-section">
          <h2 className="h3">{SUPPORT.contact.heading}</h2>
          <p className="b2 t2">{SUPPORT.contact.body}</p>
          <p className="b2 t2">
            {SUPPORT.contact.mailLabel}: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </section>
        {SUPPORT.faqGroups.map((group) => (
          <section key={group.heading} className="legal-section">
            <h2 className="h3">{group.heading}</h2>
            {group.items.map((item) => (
              <div key={item.question} className="legal-section">
                <h3 className="b1 w7">{item.question}</h3>
                <p className="b2 t2">{item.answer}</p>
              </div>
            ))}
          </section>
        ))}
        <section className="legal-section">
          <h2 className="h3">{SUPPORT.legal.heading}</h2>
          <ul className="legal-list b2 t2">
            {SUPPORT.legal.links.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </section>
        {SUPPORT.operator.lines.length === 0 ? null : (
          <section className="legal-section">
            <h2 className="h3">{SUPPORT.operator.heading}</h2>
            <ul className="legal-list b2 t2">
              {SUPPORT.operator.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  </main>
)

export default SupportPage
