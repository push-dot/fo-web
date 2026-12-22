import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { AuthCheck } from '../../auth'
import { useMyProfile, useSources } from '../../profile'
import { applySourceIds } from '../utils/apply-source-ids'
import { postingsApply } from '../api/fetchers'
import { CONTACT_KEY, useContact } from '../api/hooks'
import { contactRequired, missingContact } from '../utils/apply-contact'
import { isConsentError } from '../utils/apply-consent'
import ApplyContact from './apply-contact'
import type { ContactMissing } from '@push/api-client'
import { APPLY_CONSENT, brandColor } from '@push/shared'
import { displayName, initials, roleLabel } from '../../../shared/utils/format'
import Dialog from '../../../shared/ui/dialog'
import Icon from '../../../shared/ui/icon'
import type { ListedSource } from '../../../shared/api/sources'
import { APPLY_CANCEL, APPLY_CLOSE, APPLY_COMPANY_MISSING, APPLY_CONSENT_ERROR, APPLY_ERROR_BODY, APPLY_ERROR_TITLE, APPLY_LOCK, APPLY_RETRY, APPLY_SENDING, DOCS_PATH, GROUP_PROFILE, GROUP_PUSH, GROUP_UPLOAD, NO_DOCS_BODY, NO_DOCS_CTA, NO_DOCS_TITLE, ORIGINAL_BADGE, PROFILE_TITLE, PUSH_BADGE, applyConfirmLabel, applyPair, defaultPicked, fileBadge, profileSub, pushDocSub, togglePick, uploadSub } from '../utils/apply-copy'
import { APPLY_TITLE, SOURCE_AI } from '../constants'

type ItemProps = { on: boolean; onToggle: () => void; lead: React.ReactNode; title: string; sub: string; badge: React.ReactNode }

const Item = ({ on, onToggle, lead, title, sub, badge }: ItemProps) => (
  <button type="button" role="checkbox" aria-checked={on} className={on ? 'apply-item on' : 'apply-item'} onClick={onToggle}>
    <span className={on ? 'ck on' : 'ck'}>{on ? <Icon name="check" size={14} width={3} /> : null}</span>
    {lead}
    <span className="apply-copy">
      <span className="b2 w7 cap">{title}</span>
      <span className="c1 t3">{sub}</span>
    </span>
    {badge}
  </button>
)

const ApplySheet = ({
  postingId,
  company,
  title,
  onClose,
  onApplied,
  onToast,
}: {
  postingId: string
  company?: string | null
  title?: string | null
  onClose: () => void
  onApplied: () => void
  onToast?: (message: string) => void
}) => {
  const queryClient = useQueryClient()
  const sources = useSources()
  const profile = useMyProfile()
  const contact = useContact()
  const [required, setRequired] = useState<ContactMissing[] | null>(null)
  const [pickedIds, setPickedIds] = useState<string[] | null>(null)
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState(false)
  const list: ListedSource[] = sources.data ?? []
  const picked = pickedIds ?? defaultPicked(list)
  const apply = useMutation({
    mutationFn: () => {
      const { documentIds, sourceIds } = applySourceIds(list, picked)
      return postingsApply(postingId, documentIds, sourceIds, { agreed: true, version: APPLY_CONSENT.version })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['posting', postingId] })
      await queryClient.invalidateQueries({ queryKey: ['postings'] })
      onApplied()
    },
    onError: (error) => {
      setRequired(contactRequired(error))
      if (isConsentError(error)) {
        setConsent(false)
        setConsentError(true)
      }
    },
  })
  const toggle = (id: string) => {
    if (apply.isPending) return
    setPickedIds(togglePick(picked, id))
    apply.reset()
  }
  const changeConsent = (checked: boolean) => {
    if (apply.isPending) return
    setConsent(checked)
    setConsentError(false)
    apply.reset()
  }
  const missing = missingContact(contact.data, required)
  if (missing.length > 0) {
    return (
      <ApplyContact
        contact={contact.data}
        missing={missing}
        onClose={onClose}
        onToast={onToast}
        onDone={async () => {
          await queryClient.invalidateQueries({ queryKey: CONTACT_KEY })
          setRequired(null)
          apply.reset()
        }}
      />
    )
  }
  if (sources.isSuccess && list.length === 0) {
    return (
      <Dialog label={NO_DOCS_TITLE} onClose={onClose} className="apply-empty">
        <span className="apply-empty-tile">
          <Icon name="doc" size={28} width={1.8} />
        </span>
        <h2 className="h3">{NO_DOCS_TITLE}</h2>
        <p className="b2 t3">{NO_DOCS_BODY}</p>
        <div className="sheet-actions apply-actions">
          <button type="button" className="btn sec" onClick={onClose}>
            {APPLY_CANCEL}
          </button>
          <Link to={DOCS_PATH} className="btn pri">
            {NO_DOCS_CTA}
          </Link>
        </div>
      </Dialog>
    )
  }
  const pushDocs = list.filter((source) => source.origin === 'AI')
  const uploads = list.filter((source) => source.origin !== 'AI')
  const me = profile.data
  const name = me?.displayName ?? ''
  const companyName = company?.trim() ?? ''
  const rowOn = (id: string) => picked.includes(id)
  return (
    <Dialog label="지원 서류" onClose={apply.isPending ? () => undefined : onClose} wide className="apply-sheet">
      <div className="apply-head">
        <span className="apply-title">
          <h2 className="h2">{APPLY_TITLE}</h2>
          {applyPair(company, title) ? <p className="b2 t3">{applyPair(company, title)}</p> : null}
        </span>
        <button type="button" className="hbtn apply-close" aria-label={APPLY_CLOSE} disabled={apply.isPending} onClick={onClose}>
          <Icon name="close" size={18} width={2.4} />
        </button>
      </div>
      <div className={apply.isPending ? 'apply-groups busy' : 'apply-groups'} aria-busy={apply.isPending}>
        <div className="c1 w7 t3">{GROUP_PROFILE}</div>
        {me ? (
          <div className="apply-item apply-profile">
            <span className="av apply-av" style={{ background: brandColor(name || 'Push') }}>
              {initials(name)}
            </span>
            <span className="apply-copy">
              <span className="b2 w7 cap">{PROFILE_TITLE}</span>
              <span className="c1 t3">{profileSub(roleLabel(me.jobCategory, me.tenureYears), me.careers.length, me.skills.length)}</span>
            </span>
            <span className="badge ac">{GROUP_PROFILE}</span>
          </div>
        ) : null}
        {sources.isPending ? <span className="skeleton-block" /> : null}
        {pushDocs.length ? <div className="c1 w7 t3 apply-label">{GROUP_PUSH}</div> : null}
        {pushDocs.map((source) => (
          <Item
            key={source.id}
            on={rowOn(source.id)}
            onToggle={() => toggle(source.id)}
            lead={<span className="badge ac">{PUSH_BADGE}</span>}
            title={displayName(source.fileName)}
            sub={pushDocSub(source)}
            badge={<span className="badge ac">{SOURCE_AI}</span>}
          />
        ))}
        {uploads.length ? <div className="c1 w7 t3 apply-label">{GROUP_UPLOAD}</div> : null}
        {uploads.map((source) => (
          <Item
            key={source.id}
            on={rowOn(source.id)}
            onToggle={() => toggle(source.id)}
            lead={<span className="badge red">{fileBadge(source.fileName)}</span>}
            title={displayName(source.fileName)}
            sub={uploadSub(source)}
            badge={<span className="badge grey">{source.kind || ORIGINAL_BADGE}</span>}
          />
        ))}
      </div>
      <div className="apply-consent">
        {companyName ? (
          <>
            <AuthCheck checked={consent} onChange={changeConsent}>
              <span className="b2 w6">[필수] {APPLY_CONSENT.label}</span>
            </AuthCheck>
            <dl className="apply-consent-rows b2 t2">
              <div>
                <dt>{APPLY_CONSENT.receiver}</dt>
                <dd>{companyName}</dd>
              </div>
              {APPLY_CONSENT.rows.map((row) => (
                <div key={row.name}>
                  <dt>{row.name}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="b2 t2">{APPLY_CONSENT.refusal}</p>
          </>
        ) : (
          <p className="apply-consent-error b2" role="alert">
            {APPLY_COMPANY_MISSING}
          </p>
        )}
        {consentError ? (
          <p className="apply-consent-error b2" role="alert">
            {APPLY_CONSENT_ERROR}
          </p>
        ) : null}
      </div>
      <p className="apply-lock b2 t2">{APPLY_LOCK}</p>
      {apply.isError && !consentError ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="b2 w7 red">{APPLY_ERROR_TITLE}</span>
            <span className="t2">{APPLY_ERROR_BODY}</span>
          </span>
        </div>
      ) : null}
      <div className="sheet-actions apply-actions">
        <button type="button" className="btn sec" disabled={apply.isPending} onClick={onClose}>
          {APPLY_CANCEL}
        </button>
        <button type="button" className="btn pri" aria-busy={apply.isPending} disabled={!companyName || !consent || (picked.length === 0 && !me) || apply.isPending || contact.isPending} onClick={() => apply.mutate()}>
          {apply.isPending ? (
            <>
              <svg className="apply-spin" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" opacity=".3" />
                <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />
              </svg>
              {APPLY_SENDING}
            </>
          ) : apply.isError ? (
            APPLY_RETRY
          ) : (
            applyConfirmLabel(picked.length)
          )}
        </button>
      </div>
    </Dialog>
  )
}

export default ApplySheet
