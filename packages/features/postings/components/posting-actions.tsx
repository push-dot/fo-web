import { brandColor, monthDay } from '@push/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { assetUrl } from '@web/core/api/client'
import { isWebView } from '@web/core/utils/bridge'
import { dDay, isDeadlinePassed } from '@web/core/utils/format'
import { saveReturnTo } from '@web/core/session/return-path'
import Icon from '@web/ui/icon'
import { useSession } from '@web/core/session/use-session'
import { canUseEmployerAi } from '@web/features/billing'
import { useAcceptedOffer } from '../../offers'
import type { PostingView } from '@web/testing/mock'
const ApplySheet = lazy(() => import('./apply-sheet'))
import { APPLIED_HINT, APPLIED_LABEL, APPLIED_TOAST, APPLY_ASIDE, APPLY_LABEL, BOOKMARK_FAILED, BOOKMARK_UNKNOWN, BOOKMARK_LABEL, BOOKMARKED_TOAST, DEADLINE_PASSED_NOTE, OFFERS_UNREAD_NOTE, OFFERS_UNREAD_RETRY, EMPLOYER_POSTING_CTA, EMPLOYER_POSTING_NOTE, EMPLOYER_VERIFY_PATH, SAMPLE_APPLY_BLOCKED, SHARE_LABEL, WITHDRAWN_APPLY_BLOCKED, applicantsLabel, guestApplyAction, LINK_COPY_FAILED_TOAST } from '../constants'
import GuestApplyDialog from './guest-apply-dialog'
import { postingActionMode } from '../utils/posting-mode'
import { shareLink } from '../utils/share-link'
import { copyText } from '@web/core/utils/copy-text'
import { postingsBookmark, postingsGet, postingsUnbookmark } from '../api/fetchers'
import { serverReason, unanswered } from '@web/core/utils/server-reason'

const ClockIcon = () => (
  <svg className="ic" viewBox="0 0 24 24" width={16} height={16} aria-hidden="true">
    <path d="M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM12 7.5V12l3 2" />
  </svg>
)

const PostingActions = ({ posting, onToast }: { posting: PostingView; onToast: (message: string, options?: { tone: 'err' }) => void }) => {
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [applyOpen, setApplyOpen] = useState(false)
  const [guestOpen, setGuestOpen] = useState(false)
  const sampleNoteId = useId()
  const sample = posting.isSample === true
  const accountType = session?.user.accountType
  const mode = postingActionMode({
    webView: isWebView(),
    accountType: accountType === 'PERSONAL' || accountType === 'EMPLOYER' ? accountType : null,
  })
  const withdrawn = mode === 'personal' && posting.applicationWithdrawn === true
  const passed = mode === 'personal' && !posting.applied && isDeadlinePassed(posting.deadline)
  const offers = useAcceptedOffer(posting.id, passed)
  const bookmark = useMutation({
    mutationFn: async () => {
      try {
        await (posting.bookmarked ? postingsUnbookmark(posting.id) : postingsBookmark(posting.id))
      } catch (error) {
        const latest = unanswered(error) ? await postingsGet(posting.id).catch(() => null) : null
        if (latest?.bookmarked !== !posting.bookmarked) throw error
      }
    },
    onSuccess: async () => {
      if (!posting.bookmarked) onToast(BOOKMARKED_TOAST)
      await queryClient.invalidateQueries({ queryKey: ['posting', posting.id] })
      await queryClient.invalidateQueries({ queryKey: ['postings'] })
      await queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
    onError: (error) => onToast(unanswered(error) ? BOOKMARK_UNKNOWN : (serverReason(error) ?? BOOKMARK_FAILED), { tone: 'err' }),
  })
  if (mode === 'webview') return null
  const returnTo = `/postings/${posting.id}`
  const goLogin = () => {
    saveReturnTo(returnTo)
    navigate('/login')
  }
  const onBookmark = () => {
    if (mode === 'guest') {
      goLogin()
      return
    }
    bookmark.mutate()
  }
  const onApply = () => {
    const next = guestApplyAction(mode, posting.applied, sample, withdrawn)
    if (next === 'done' || next === 'ignore') return
    if (next === 'dialog') {
      setGuestOpen(true)
      return
    }
    setApplyOpen(true)
  }
  const share = async () => {
    const url = window.location.href
    const toast = await shareLink({
      url,
      finePointer: window.matchMedia('(pointer: fine)').matches,
      canShare: typeof navigator.canShare === 'function' ? (data) => navigator.canShare(data) : undefined,
      share: typeof navigator.share === 'function' ? (data) => navigator.share(data) : undefined,
      copy: copyText,
    })
    if (toast) onToast(toast, toast === LINK_COPY_FAILED_TOAST ? { tone: 'err' } : undefined)
  }
  const dday = dDay(posting.deadline)
  const when = monthDay(posting.deadline)
  const applicants = (posting as { applicantCount?: number }).applicantCount
  const applied = mode === 'personal' && posting.applied
  const ended = mode === 'guest' ? isDeadlinePassed(posting.deadline) : passed && !offers.accepted
  const blocked = sample ? SAMPLE_APPLY_BLOCKED : ended ? DEADLINE_PASSED_NOTE : null
  const note =
    ended && offers.failed && !sample && !withdrawn ? (
      <>
        {OFFERS_UNREAD_NOTE}{' '}
        <button type="button" className="text-link" onClick={offers.retry}>
          {OFFERS_UNREAD_RETRY}
        </button>
      </>
    ) : (
      blocked
    )
  const asideNoteId = `${sampleNoteId}-aside`
  const barNoteId = `${sampleNoteId}-bar`
  const primary = (className: string, noteId?: string) =>
    mode === 'employer' ? (
      <Link
        className={`btn pri lg ${className}`}
        to={
          canUseEmployerAi(session?.user.companyId != null && session.user.companyId !== '')
            ? `/employer/chat/new?postingId=${encodeURIComponent(posting.id)}`
            : EMPLOYER_VERIFY_PATH
        }
      >
        <Icon name="spark" size={18} filled />
        {EMPLOYER_POSTING_CTA}
      </Link>
    ) : withdrawn && !sample ? (
      <span className="job-note job-blocked c1 t3" id={noteId}>
        {WITHDRAWN_APPLY_BLOCKED}
      </span>
    ) : (
      <button
        type="button"
        className={`btn pri lg ${className}${applied || blocked ? ' dis' : ''}`}
        disabled={applied || blocked !== null}
        data-press="apply"
        aria-describedby={blocked && noteId ? noteId : undefined}
        onClick={onApply}
      >
        {applied ? APPLIED_LABEL : APPLY_LABEL}
      </button>
    )
  const secondary = (className: string) => (
    <>
      <button type="button" className={`btn sec ${className}${posting.bookmarked ? ' on' : ''}`} aria-label={BOOKMARK_LABEL} data-press="bookmark" aria-pressed={posting.bookmarked} disabled={bookmark.isPending} onClick={onBookmark}>
        <Icon name="bookmark" size={18} width={2.2} filled={posting.bookmarked} />
        <span className="job-lbl">{BOOKMARK_LABEL}</span>
      </button>
      <button type="button" className={`btn sec ${className}`} aria-label={SHARE_LABEL} data-press="share" onClick={() => void share()}>
        <Icon name="share" size={18} width={2.2} />
        <span className="job-lbl">{SHARE_LABEL}</span>
      </button>
    </>
  )
  return (
    <>
      <aside className="job-aside">
        <div className="box job-apply">
          <div className="pair">
            {posting.imageUrl ? (
              <img className="av co-mark lg" src={assetUrl(posting.imageUrl)} alt="" />
            ) : (
              <span className="av co-mark lg" style={{ background: brandColor(posting.company) }}>
                {[...posting.company][0]}
              </span>
            )}
            <span>
              <span className="c1 t3 w6">{posting.company}</span>
              <span className="b1 w7 cap">{posting.title}</span>
            </span>
          </div>
          <div className="job-meta b2 t2">
            {when || dday ? (
              <span className="job-when">
                <span className="deco">
                  <ClockIcon />
                </span>
                {[when ? `${when} 마감` : null, dday].filter(Boolean).join(' · ')}
              </span>
            ) : null}
            {applicants != null ? (
              <span>
                <span className="deco">
                  <Icon name="people" size={16} />
                </span>
                {applicantsLabel(applicants)}
              </span>
            ) : null}
          </div>
          {primary('block job-cta', asideNoteId)}
          {applied && !withdrawn ? <span className="job-note c1 t3">{APPLIED_HINT}</span> : null}
          {mode === 'employer' ? <span className="job-note c1 t3">{EMPLOYER_POSTING_NOTE}</span> : null}
          <div className="apply-row job-secondary">{secondary('')}</div>
        </div>
        {withdrawn && !sample ? null : (
          <p className={`c1 t3 job-hint${blocked ? ' job-hint-sample' : ''}`} id={blocked ? asideNoteId : undefined}>
            {note ?? APPLY_ASIDE}
          </p>
        )}
      </aside>
      <div className="bottom-bar job-bar">
        <span className="job-sum">
          <span className="c1 t3 w6 cap">{posting.company}</span>
          <span className="b1 w7 cap">{posting.title}</span>
        </span>
        {secondary('lg job-bar-btn')}
        <span className="job-bar-apply">
          {primary('job-bar-cta', barNoteId)}
          {blocked ? (
            <span className="job-bar-note c1" id={barNoteId}>
              {note}
            </span>
          ) : null}
        </span>
      </div>
      {applyOpen && !sample ? (
        <Suspense fallback={null}>
          <ApplySheet
            postingId={posting.id}
            company={posting.company}
            title={posting.title}
            onClose={() => setApplyOpen(false)}
            onToast={onToast}
            onApplied={() => {
              setApplyOpen(false)
              onToast(APPLIED_TOAST)
            }}
          />
        </Suspense>
      ) : null}
      {guestOpen ? (
        <GuestApplyDialog
          onClose={() => setGuestOpen(false)}
          onLogin={goLogin}
          onSignup={() => {
            saveReturnTo(returnTo)
          }}
        />
      ) : null}
    </>
  )
}

export default PostingActions
