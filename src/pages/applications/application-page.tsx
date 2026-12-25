import { brandColor } from '@push/shared'
import { Link, useParams } from 'react-router-dom'

import { APPLICATION_LOAD_ERROR, ApplicationStageCard, SentCopySection, useApplication, WithdrawApplication, type OwnApplication } from '@web/features/applications'
import { PostingSections, useAppliedPosting } from '@web/features/postings'
import type { PostingView } from '@web/testing/mock'
import ErrorState from '@web/ui/error-state'
import Icon from '@web/ui/icon'
import { LOAD_FAIL } from '@web/ui/page-state'
import Skeleton from '@web/ui/skeleton'
import Toast, { useToast } from '@web/ui/toast'
import NotFoundPage from '@web/pages/not-found/not-found-page'
import { ACTIVITY_APPLICATIONS_PATH, ACTIVITY_APPLICATIONS_TITLE } from './constants'

const ApplicationPage = () => {
  const { id = '' } = useParams()
  const { application, gone, failed, retry } = useApplication(id)
  const toast = useToast()
  const posting = useAppliedPosting((application as OwnApplication | undefined)?.postingId).data as PostingView | undefined
  if (gone) return <NotFoundPage />
  return (
    <main className="page application-page">
      <Link to={ACTIVITY_APPLICATIONS_PATH} className="back b2">
        <Icon name="back" size={18} width={2.2} />
        {ACTIVITY_APPLICATIONS_TITLE}
      </Link>
      {application ? (
        <>
          <header className="head">
            <div className="cover-meta">
              <span className="av co-mark" style={{ background: brandColor(application.company) }} aria-hidden="true">
                {[...application.company][0]}
              </span>
              <span className="b1 w7">{application.company}</span>
            </div>
            <h1 className="h1">{application.title}</h1>
          </header>
          <ApplicationStageCard application={application} />
          <SentCopySection id={application.id} appliedAt={application.appliedAt ?? application.createdAt} toCompany={(application as OwnApplication).sentToCompany !== false} onFailed={(text) => toast.show(text, { tone: 'err' })} />
          {posting ? <PostingSections posting={posting} /> : null}
          <WithdrawApplication application={application} onDone={(text) => toast.show(text)} onFailed={(text) => toast.show(text, { tone: 'err' })} />
        </>
      ) : failed ? (
        <ErrorState boxed title={APPLICATION_LOAD_ERROR} description={LOAD_FAIL.body} onRetry={retry} />
      ) : (
        <Skeleton rows={6} />
      )}
      <Toast message={toast.message} tone={toast.tone} />
    </main>
  )
}

export default ApplicationPage
