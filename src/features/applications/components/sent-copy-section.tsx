import { useMutation } from '@tanstack/react-query'

import { applicationsSentFile } from '../api/fetchers'
import { useSentCopy } from '../api/hooks'
import ErrorState from '../../../shared/ui/error-state'
import Icon from '../../../shared/ui/icon'
import Skeleton from '../../../shared/ui/skeleton'
import { dateLabel, displayName } from '../../../shared/utils/format'
import { saveFile } from '../../../shared/utils/save-file'
import { FILE_DOWNLOAD, SENT_COPY, SHEET_CAREERS, SHEET_SKILLS } from '../constants'
import { careerRows } from '../utils/applicant-view'
import { documentText } from '../utils/document-text'
import type { SentCopy } from '../types'

const SentProfile = ({ profile }: { profile: NonNullable<SentCopy['profile']> }) => {
  const careers = careerRows(profile.careers, Date.parse(profile.capturedAt ?? '') || Date.now())
  if (!profile.headline && !careers.length && !profile.skills.length) return null
  return (
    <div className="card sent-item">
      <h3 className="b1 w7">{SENT_COPY.profile}</h3>
      {profile.headline ? <p className="b2 w7">{profile.headline}</p> : null}
      {careers.length ? (
        <>
          <h4 className="b2 w8">{SHEET_CAREERS}</h4>
          <ul className="sent-careers">
            {careers.map((career) => (
              <li key={career.key}>
                <p className="b2 w7">{career.title}</p>
                <p className="c1 t3">{career.period}</p>
                {career.summary ? <p className="b2 t2 sent-text">{career.summary}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {profile.skills.length ? (
        <>
          <h4 className="b2 w8">{SHEET_SKILLS}</h4>
          <p className="b2 t2">{profile.skills.join(' · ')}</p>
        </>
      ) : null}
    </div>
  )
}

type BodyProps = { id: string; sent: SentCopy; toCompany: boolean; onFailed: (text: string) => void }

const SentCopyBody = ({ id, sent, toCompany, onFailed }: BodyProps) => {
  const download = useMutation({
    mutationFn: async (file: SentCopy['files'][number]) => saveFile(await (await applicationsSentFile(id, file.id)).blob(), file.fileName),
    onError: () => onFailed(SENT_COPY.fileFailed),
  })
  return (
    <>
      {sent.copy !== 'KEPT' ? <p className="b2 t3">{SENT_COPY.none}</p> : null}
      {sent.copy === 'KEPT' ? (
        <>
          {sent.documents.map((doc) => (
            <article key={doc.id} className="card sent-item">
              <h3 className="b1 w7">{doc.title}</h3>
              <p className="b2 t2 sent-text">{documentText(doc.content)}</p>
            </article>
          ))}
          {sent.files.map((file) => (
            <div key={file.id} className="card sent-file">
              <span className="b2 w7">{file.pageCount ? `${displayName(file.fileName)} · ${SENT_COPY.pages(file.pageCount)}` : displayName(file.fileName)}</span>
              <button type="button" className="btn line sm" aria-label={`${displayName(file.fileName)} ${FILE_DOWNLOAD}`} disabled={download.isPending} onClick={() => download.mutate(file)}>
                <Icon name="download" size={16} width={2.2} />
                {FILE_DOWNLOAD}
              </button>
            </div>
          ))}
          {sent.profile ? <SentProfile profile={sent.profile} /> : null}
        </>
      ) : null}
      {toCompany ? (
        <div className="sent-contact">
          <h3 className="b2 w8">{SENT_COPY.contact}</h3>
          <p className="b2 t2">{[sent.contact.displayName, sent.contact.email].filter(Boolean).join(' · ')}</p>
        </div>
      ) : null}
    </>
  )
}

type SectionProps = { id: string; appliedAt: string; toCompany: boolean; onFailed: (text: string) => void }

const SentCopySection = ({ id, appliedAt, toCompany, onFailed }: SectionProps) => {
  const { sent, failed, retry } = useSentCopy(id)
  if (!toCompany && sent?.copy !== 'KEPT') return null
  return (
    <section className="section sent-section">
      <h2 className="sect">{SENT_COPY.title}</h2>
      {sent?.copy === 'KEPT' && sent.sentAt && dateLabel(sent.sentAt) !== dateLabel(appliedAt) ? <p className="c1 t3">{SENT_COPY.sentOn(dateLabel(sent.sentAt))}</p> : null}
      {sent ? (
        <SentCopyBody id={id} sent={sent} toCompany={toCompany} onFailed={onFailed} />
      ) : failed ? (
        <ErrorState boxed title={SENT_COPY.failed} onRetry={retry} />
      ) : (
        <Skeleton rows={2} />
      )}
    </section>
  )
}

export default SentCopySection
