import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { AuthCheck } from '@web/auth'
import { useMyProfile, useSources } from '../../profile'
import { applySourceIds } from '../utils/apply-source-ids'
import { postingsApply, postingsGet } from '../api/fetchers'
import { CONTACT_KEY, useContact } from '../api/hooks'
import { contactRequired, missingContact } from '../utils/apply-contact'
import {
  errorSourceId,
  isApplicationWithdrawnError, isDeadlinePassedError,
  consentMessage,
  isConsentError,
  isFileNotCheckedError,
  isOriginalRemovedError,
  isSamplePostingError,
} from '../utils/apply-consent'
import { isPostingGone } from '../utils/posting-missing'
import ApplyContact from './apply-contact'
import type { ContactMissing } from '@push/api-client'
import { APPLY_CONSENT, brandColor } from '@push/shared'
import { FILE_NOT_CHECKED_NOTICE } from '@web/core/config/documents'
import { displayName, initials, roleLabel } from '@web/core/utils/format'
import Dialog from '@web/ui/dialog'
import ErrorState from '@web/ui/error-state'
import Icon from '@web/ui/icon'
import OriginalRemovedNotice from '@web/ui/original-removed-notice'
import { ORIGINAL_REMOVED_APPLY_REASON } from '@web/core/config/documents'
import { maskedKindsOf } from '@web/core/utils/masking'
import type { ListedSource } from '@web/core/api/sources'
import { APPLY_CANCEL, APPLY_CLOSE, APPLY_COMPANY_MISSING, APPLY_CONSENT_NEEDED, APPLY_ERROR_BODY, APPLY_ERROR_TITLE, APPLY_UNKNOWN_BODY, APPLY_UNKNOWN_TITLE, APPLY_LOCK, APPLY_RETRY, APPLY_SENDING, DOCS_PATH, GROUP_PROFILE, GROUP_PUSH, GROUP_UPLOAD, NO_DOCS_BODY, NO_DOCS_CTA, NO_DOCS_TITLE, PROFILE_TITLE, PUSH_BADGE, applyConfirmLabel, applyPair, canApplyWithProfile, defaultPicked, fileBadge, profileSub, pushDocSub, sourceKindLabel, togglePick, uploadSub } from '../utils/apply-copy'
import { APPLY_SOURCES_FAILED, APPLY_TITLE, FILE_NOT_CHECKED_MAX_RETRIES, FILE_NOT_CHECKED_RETRY_MS, SAMPLE_APPLY_BLOCKED, SOURCE_AI, WITHDRAWN_APPLY_BLOCKED, DEADLINE_PASSED_NOTE, APPLY_POSTING_CLOSED } from '../constants'
import { isOriginalRemoved, isRepeatRemoved } from '../../profile'
import { serverReason, unanswered } from '@web/core/utils/server-reason'

type ItemProps = {
  on: boolean
  onToggle: () => void
  lead: React.ReactNode
  title: string
  sub: string
  badge: React.ReactNode
  badgeBelow?: boolean
  disabled?: boolean
  note?: React.ReactNode
}

const Item = ({ on, onToggle, lead, title, sub, badge, badgeBelow = false, disabled = false, note }: ItemProps) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={on}
    className={`${on ? 'apply-item on' : 'apply-item'}${disabled ? ' blocked' : ''}`}
    disabled={disabled}
    onClick={onToggle}
  >
    <span className={on ? 'ck on' : 'ck'}>{on ? <Icon name="check" size={14} width={3} /> : null}</span>
    {lead}
    <span className="apply-copy">
      <span className={badgeBelow ? 'b2 w7 apply-name' : 'b2 w7 cap'}>{title}</span>
      <span className="c1 t3">{sub}</span>
      {note ? <span className="apply-item-note">{note}</span> : null}
      {badgeBelow ? <span className="apply-below">{badge}</span> : null}
    </span>
    {badgeBelow ? null : badge}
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
  const consentHintId = useId()
  const [consentError, setConsentError] = useState<string | null>(null)
  const [sampleBlocked, setSampleBlocked] = useState(false)
  const [withdrawnBlocked, setWithdrawnBlocked] = useState(false)
  const [deadlinePassed, setDeadlinePassed] = useState(false)
  const [closed, setClosed] = useState(false)
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const [retrying, setRetrying] = useState(false)
  const [notChecked, setNotChecked] = useState(false)
  const retryTimer = useRef<number | null>(null)
  const retries = useRef(0)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const sending = useRef(false)
  const list: ListedSource[] = sources.data ?? []
  const effective = list.map((source) =>
    removedIds.includes(source.id) && !isOriginalRemoved(source)
      ? { ...source, originalRemovedReason: 'RESIDENT_NUMBER' as const }
      : source,
  )
  const picked = pickedIds ?? defaultPicked(effective)
  const clearRetry = () => {
    if (retryTimer.current === null) return
    window.clearTimeout(retryTimer.current)
    retryTimer.current = null
  }
  const apply = useMutation({
    mutationFn: async () => {
      const { documentIds, sourceIds } = applySourceIds(effective, picked)
      setUnconfirmed(false)
      try {
        await postingsApply(postingId, documentIds, sourceIds, { agreed: true, version: APPLY_CONSENT.version })
      } catch (error) {
        if (isPostingGone(error)) {
          if (await postingsGet(postingId).then(() => false, isPostingGone)) setClosed(true)
          throw error
        }
        if (!unanswered(error)) throw error
        const latest = await postingsGet(postingId).catch(() => null)
        if (latest?.applied) return
        setUnconfirmed(!latest)
        throw error
      }
    },
    onSuccess: async () => {
      sending.current = false
      clearRetry()
      setRetrying(false)
      setNotChecked(false)
      retries.current = 0
      await queryClient.invalidateQueries({ queryKey: ['posting', postingId] })
      await queryClient.invalidateQueries({ queryKey: ['postings'] })
      onApplied()
    },
    onError: (error) => {
      sending.current = false
      setRequired(contactRequired(error))
      if (isOriginalRemovedError(error)) {
        const sourceId = errorSourceId(error)
        clearRetry()
        retries.current = 0
        setRetrying(false)
        setNotChecked(false)
        if (sourceId) {
          setRemovedIds((current) => (current.includes(sourceId) ? current : [...current, sourceId]))
          setPickedIds((current) => (current ?? defaultPicked(effective)).filter((id) => id !== sourceId))
        }
        void sources.refetch()
        apply.reset()
        return
      }
      if (isFileNotCheckedError(error)) {
        if (retries.current < FILE_NOT_CHECKED_MAX_RETRIES) {
          retries.current += 1
          setRetrying(true)
          clearRetry()
          retryTimer.current = window.setTimeout(() => {
            retryTimer.current = null
            startApply()
          }, FILE_NOT_CHECKED_RETRY_MS)
        } else {
          setRetrying(false)
          setNotChecked(true)
        }
        return
      }
      clearRetry()
      setRetrying(false)
      setNotChecked(false)
      if (isApplicationWithdrawnError(error)) {
        setWithdrawnBlocked(true)
        clearRetry()
        retries.current = 0
        void queryClient.invalidateQueries({ queryKey: ['posting', postingId] })
        void queryClient.invalidateQueries({ queryKey: ['postings'] })
        apply.reset()
        return
      }
      if (isDeadlinePassedError(error)) {
        setDeadlinePassed(true)
        retries.current = 0
        void queryClient.invalidateQueries({ queryKey: ['posting', postingId] })
        void queryClient.invalidateQueries({ queryKey: ['postings'] })
        apply.reset()
        return
      }
      if (isSamplePostingError(error)) setSampleBlocked(true)
      if (isConsentError(error)) {
        setConsent(false)
        setConsentError(consentMessage(error))
      }
    },
  })
  const startApply = () => {
    if (!consent || sending.current || retryTimer.current !== null) return
    sending.current = true
    setNotChecked(false)
    apply.mutate()
  }
  const resetApply = () => {
    clearRetry()
    sending.current = false
    retries.current = 0
    setRetrying(false)
    setNotChecked(false)
    apply.reset()
  }
  useEffect(() => () => clearRetry(), [])
  const toggle = (id: string) => {
    if (apply.isPending || retrying) return
    setPickedIds(togglePick(picked, id))
    resetApply()
  }
  const changeConsent = (checked: boolean) => {
    if (apply.isPending || retrying) return
    setConsent(checked)
    setConsentError(null)
    resetApply()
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
  const noFiles = sources.isSuccess && list.length === 0
  const profileOnly = noFiles && canApplyWithProfile(profile.data)
  if (noFiles && !profile.isLoading && !profileOnly) {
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
  const pushDocs = effective.filter((source) => source.origin === 'AI')
  const uploads = effective.filter((source) => source.origin !== 'AI')
  const loading = sources.isPending || profile.isLoading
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
        {me && !loading ? (
          <div className={profileOnly ? 'apply-item apply-profile on' : 'apply-item apply-profile'}>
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
        {loading ? <span className="skeleton-block" /> : null}
        {sources.isError ? <ErrorState title={APPLY_SOURCES_FAILED} onRetry={() => void sources.refetch()} /> : null}
        {!loading && pushDocs.length ? <div className="c1 w7 t3 apply-label">{GROUP_PUSH}</div> : null}
        {(loading ? [] : pushDocs).map((source) => {
          const removed = isOriginalRemoved(source)
          return (
            <Item
              key={source.id}
              on={rowOn(source.id)}
              onToggle={() => toggle(source.id)}
              lead={<span className="badge ac">{PUSH_BADGE}</span>}
              title={displayName(source.fileName)}
              sub={pushDocSub(source)}
              badge={<span className="badge ac">{SOURCE_AI}</span>}
              badgeBelow
              disabled={removed}
              note={removed ? <OriginalRemovedNotice again={isRepeatRemoved(source, effective)} kinds={maskedKindsOf(source)} reason={ORIGINAL_REMOVED_APPLY_REASON} className="apply-removed-note" /> : undefined}
            />
          )
        })}
        {!loading && uploads.length ? <div className="c1 w7 t3 apply-label">{GROUP_UPLOAD}</div> : null}
        {(loading ? [] : uploads).map((source) => {
          const removed = isOriginalRemoved(source)
          return (
            <Item
              key={source.id}
              on={rowOn(source.id)}
              onToggle={() => toggle(source.id)}
              lead={<span className="badge red">{fileBadge(source.fileName)}</span>}
              title={displayName(source.fileName)}
              sub={uploadSub(source)}
              badge={<span className="badge grey">{sourceKindLabel(source.kind)}</span>}
              disabled={removed}
              note={removed ? <OriginalRemovedNotice again={isRepeatRemoved(source, effective)} kinds={maskedKindsOf(source)} reason={ORIGINAL_REMOVED_APPLY_REASON} className="apply-removed-note" /> : undefined}
            />
          )
        })}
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
            {consentError}
          </p>
        ) : null}
      </div>
      <p className="apply-lock b2 t2">{APPLY_LOCK}</p>
      {withdrawnBlocked ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="t2">{WITHDRAWN_APPLY_BLOCKED}</span>
          </span>
        </div>
      ) : sampleBlocked ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="t2">{SAMPLE_APPLY_BLOCKED}</span>
          </span>
        </div>
      ) : closed ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="t2">{APPLY_POSTING_CLOSED}</span>
          </span>
        </div>
      ) : deadlinePassed ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="t2">{DEADLINE_PASSED_NOTE}</span>
          </span>
        </div>
      ) : notChecked ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="t2">{FILE_NOT_CHECKED_NOTICE}</span>
          </span>
        </div>
      ) : retrying ? null : apply.isError && !consentError ? (
        <div className="apply-error c1" role="alert">
          <Icon name="warn" size={18} className="red" />
          <span>
            <span className="b2 w7 red">{unconfirmed ? APPLY_UNKNOWN_TITLE : APPLY_ERROR_TITLE}</span>
            <span className="t2">{unconfirmed ? APPLY_UNKNOWN_BODY : (serverReason(apply.error) ?? APPLY_ERROR_BODY)}</span>
          </span>
        </div>
      ) : null}
      {companyName && !consent ? (
        <p id={consentHintId} className="c1 t3">
          {APPLY_CONSENT_NEEDED}
        </p>
      ) : null}
      <div className="sheet-actions apply-actions">
        {profileOnly ? (
          <Link to={DOCS_PATH} className="btn sec" aria-disabled={apply.isPending || undefined} onClick={(event) => apply.isPending && event.preventDefault()}>
            {NO_DOCS_CTA}
          </Link>
        ) : (
          <button type="button" className="btn sec" disabled={apply.isPending} onClick={onClose}>
            {APPLY_CANCEL}
          </button>
        )}
        <button
          type="button"
          className="btn pri"
          aria-busy={apply.isPending || retrying}
          aria-disabled={!consent || undefined}
          aria-describedby={consent ? undefined : consentHintId}
          disabled={!companyName || !sources.data || (picked.length === 0 && !me) || apply.isPending || retrying || contact.isPending || sampleBlocked || withdrawnBlocked || deadlinePassed || closed}
          onClick={startApply}
        >
          {apply.isPending || retrying ? (
            <>
              <svg className="apply-spin" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" opacity=".3" />
                <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />
              </svg>
              {APPLY_SENDING}
            </>
          ) : apply.isError && !sampleBlocked && !withdrawnBlocked && !closed ? (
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
