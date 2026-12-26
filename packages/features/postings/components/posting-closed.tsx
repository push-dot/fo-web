import { useNavigate } from 'react-router-dom'
import { useSession } from '@web/core/session/use-session'
import Icon from '@web/ui/icon'
import PageState from '@web/ui/page-state'
import { POSTING_CLOSED_BODY, POSTING_CLOSED_TITLE, POSTING_GONE_BACK } from '../constants'

const PostingClosed = () => {
  const navigate = useNavigate()
  const employer = useSession()?.user.accountType === 'EMPLOYER'
  return (
    <PageState
      top={
        <span className="state-tile big">
          <Icon name="warn" size={36} />
        </span>
      }
      title={POSTING_CLOSED_TITLE}
      body={POSTING_CLOSED_BODY}
    >
      <button type="button" className="btn pri" onClick={() => navigate(employer ? '/employer/postings' : '/jobs')}>
        {POSTING_GONE_BACK}
      </button>
    </PageState>
  )
}

export default PostingClosed
