import type { ApplicantSummary, ApplicationStage, EmployerStage } from '@push/api-client'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { useApplicantCounts, employerStageLabel, useEmployerApplicants, ApplicantRow, stageConflict, stagePostingClosed, stageTabs, APPLICANTS_HEAD, useStageMove } from '@web/features/applications'
import { useEmployerPosting, badgeOf, isPostingGone, PostingGone } from '@web/features/postings'
import Icon from '@web/ui/icon'
import StateBlock from '@web/ui/state-block'
import ErrorState from '@web/ui/error-state'
import { unanswered } from '@web/core/utils/server-reason'
import Toast, { useToast } from '@web/ui/toast'
import { APPLICANTS_EMPTY, APPLICANTS_EMPTY_BODY, APPLICANTS_FAILED, APPLICANTS_LOADING, APPLICANTS_NOTE, APPLICANTS_TITLE, POSTINGS_TITLE, STAGE_CONFLICT, STAGE_POSTING_CLOSED, STAGE_RETRY, STAGE_UNKNOWN, VIEW_POSTING, stageEmpty, stageMoved, stageNotMoved } from './constants'

const ApplicantsPage = () => {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const asked = params.get('stage')
  const stage = stageTabs(undefined).find((tab) => tab.stage === asked)?.stage ?? null
  const setStage = (next: ApplicationStage | null) => setParams(next ? { stage: next } : {}, { replace: true, preventScrollReset: true })
  const toast = useToast()
  const posting = useEmployerPosting(id)
  const counts = useApplicantCounts(id)
  const applicants = useEmployerApplicants(id, stage)
  const move = useStageMove(id)
  const tabs = stageTabs(counts.data)
  const badge = posting.data ? badgeOf(posting.data) : null
  const moveTo = (row: ApplicantSummary, next: EmployerStage) => {
    const name = row.applicant.displayName
    const label = employerStageLabel(next)
    move.mutate(
      { applicationId: row.applicationId, stage: next, expectedRevision: row.revision },
      {
        onSuccess: () => toast.show(stageMoved(name, label)),
        onError: (error) =>
          stageConflict(error)
            ? toast.show(STAGE_CONFLICT, { tone: 'err' })
            : stagePostingClosed(error)
              ? toast.show(STAGE_POSTING_CLOSED, { tone: 'err' })
              : toast.show(unanswered(error) ? STAGE_UNKNOWN : stageNotMoved(name, label), { tone: 'err', action: { label: STAGE_RETRY, onClick: () => moveTo(row, next) } }),
      },
    )
  }
  const rows = applicants.data?.data ?? []
  return (
    <main className="page biz-page">
      <header className="head">
        <h1 className="h1">{APPLICANTS_TITLE}</h1>
      </header>
      <nav className="biz-crumb b2 t3" aria-label={POSTINGS_TITLE}>
        <Link className="t3" to="/employer/postings">
          {POSTINGS_TITLE}
        </Link>
        {posting.data && badge ? (
          <>
            <Icon name="next" size={16} width={2.2} />
            <span className="w7 biz-crumb-now">{posting.data.title}</span>
            <span className={`badge ${badge.tone}`}>{badge.label}</span>
          </>
        ) : null}
      </nav>
      {isPostingGone(posting.error) ? null : (
        <div className="tabs" role="tablist">
          {tabs.map((tab) => (
            <button key={tab.label} type="button" role="tab" aria-selected={stage === tab.stage} onClick={() => setStage(tab.stage)}>
              {tab.label}
              {tab.count === undefined ? null : <> <span className="num">{tab.count}</span></>}
            </button>
          ))}
        </div>
      )}
      {isPostingGone(posting.error) ? (
        <PostingGone />
      ) : (applicants.isError && !applicants.data) || !id ? (
        <ErrorState title={APPLICANTS_FAILED} onRetry={() => void applicants.refetch()} boxed />
      ) : !applicants.data ? (
        <p className="b2 t3 stack">{APPLICANTS_LOADING}</p>
      ) : rows.length === 0 ? (
        <StateBlock
          icon="people"
          boxed
          title={stage ? stageEmpty(tabs.find((tab) => tab.stage === stage)?.label ?? '') : APPLICANTS_EMPTY}
          description={stage ? undefined : APPLICANTS_EMPTY_BODY}
          action={
            stage ? undefined : (
              <Link className="btn sec sm" to={`/postings/${id}`}>
                {VIEW_POSTING}
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="box biz-card applicants-cols">
            <div className="biz-head c1 w7 t3" aria-hidden="true">
              <span className="biz-av" />
              <span className="biz-main">{APPLICANTS_HEAD[0]}</span>
              <span className="biz-docs">{APPLICANTS_HEAD[1]}</span>
              <span className="biz-date">{APPLICANTS_HEAD[2]}</span>
              <span className="stage-pick">{APPLICANTS_HEAD[3]}</span>
            </div>
            <ul className="biz-list">
              {rows.map((row) => (
                <ApplicantRow key={row.applicationId} postingId={id} applicant={row} busy={move.isPending} onMove={moveTo} />
              ))}
            </ul>
          </div>
          <p className="c1 t3">{APPLICANTS_NOTE}</p>
        </>
      )}
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </main>
  )
}

export default ApplicantsPage
