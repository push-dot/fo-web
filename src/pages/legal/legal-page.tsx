import { Link, NavLink } from 'react-router-dom'
import { LEGAL_VERSION, legalEffectiveLabel, type LegalBlock } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14, shownVersion, useLegalStatus } from '../../shared/api/legal'
import { EARLIEST_VERSION_NOTICE, LEGAL_DOC, LEGAL_DOC_BY_VERSION, LEGAL_PATH, LEGAL_TABS, appliesFromNotice, previousVersionLink, type LegalKind, NOTICE_HOLD_DATE } from './constants'

const Block = ({ block, label }: { block: LegalBlock; label: string }) => {
  if (block.kind === 'paragraph') return <p className="b2 t2">{block.text}</p>
  if (block.kind === 'list') {
    const List = block.ordered ? 'ol' : 'ul'
    return (
      <List className="legal-list b2 t2">
        {block.items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </List>
    )
  }
  return (
    <div className="biz-table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className="biz-table legal-table b2 t2">
        <thead>
          <tr>
            {block.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const tableLabel = (heading: string, blocks: readonly LegalBlock[], block: LegalBlock) => {
  const tables: readonly LegalBlock[] = blocks.filter((item) => item.kind === 'table')
  return tables.length > 1 ? `${heading} 표 ${tables.indexOf(block) + 1}` : `${heading} 표`
}

const LegalPage = ({ kind, version }: { kind: LegalKind; version?: string }) => {
  const legal = useLegalStatus(kind !== 'paidTerms' && (version === undefined || version === LEGAL_VERSION_14))
  const shown = version ?? shownVersion(legal.data)
  const doc = LEGAL_DOC_BY_VERSION[shown]?.(legal.data?.effectiveOn ?? null)[kind] ?? LEGAL_DOC[kind]
  const release = shown === LEGAL_VERSION_14 && kind !== 'paidTerms' ? legal.data : undefined
  const hasEarliest = kind === 'terms' || kind === 'privacy'
  const pending = version === undefined && kind !== 'paidTerms' && legal.isPending
  const earliestLink = (
    <Link className="w7" to={`${LEGAL_PATH[kind]}/${LEGAL_VERSION_11}`}>
      {previousVersionLink(LEGAL_VERSION_11)}
    </Link>
  )
  return (
    <main className="page legal">
      <article>
        {LEGAL_TABS.some((tab) => tab.kind === kind) ? (
          <nav className="tabs" aria-label="약관">
            {LEGAL_TABS.map((tab) => (
              <NavLink key={tab.kind} to={tab.to} className={tab.kind === kind ? 'on' : undefined}>
                {tab.label}
              </NavLink>
            ))}
          </nav>
        ) : null}
        <h1 className="h1">{doc.title}</h1>
        <p className="b2 t3 num legal-date">{legalEffectiveLabel(doc)}</p>
        {pending ? (
          <p className="b2 t2 legal-date legal-notice-hold" aria-hidden="true">
            {appliesFromNotice(NOTICE_HOLD_DATE)} <span className="w7">{previousVersionLink(LEGAL_VERSION)}</span>
            {hasEarliest ? <> · <span className="w7">{previousVersionLink(LEGAL_VERSION_11)}</span></> : null}
          </p>
        ) : null}
        {release?.previous ? (
          <p className="b2 t2 legal-date">
            {appliesFromNotice(release.effectiveOn)}{' '}
            <Link className="w7" to={`${LEGAL_PATH[kind]}/${release.previous.version}`}>
              {previousVersionLink(release.previous.version)}
            </Link>
            {hasEarliest ? <> · {earliestLink}</> : null}
          </p>
        ) : null}
        {!pending && hasEarliest && shown === LEGAL_VERSION ? <p className="b2 t2 legal-date">{earliestLink}</p> : null}
        {shown === LEGAL_VERSION_11 ? <p className="b2 t2 legal-date">{EARLIEST_VERSION_NOTICE}</p> : null}
        <div className="legal-body">
          {doc.intro.map((block, index) => (
            <Block key={index} block={block} label={tableLabel(doc.title, doc.intro, block)} />
          ))}
          {doc.articles.map((article) => (
            <section key={article.heading} className="legal-section">
              <h2 className="h3">{article.heading}</h2>
              {article.blocks.map((block, index) => (
                <Block
                  key={index}
                  block={block}
                  label={tableLabel(article.heading, article.blocks, block)}
                />
              ))}
            </section>
          ))}
        </div>
      </article>
    </main>
  )
}

export default LegalPage
