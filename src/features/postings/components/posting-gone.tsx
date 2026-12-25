import { Link } from 'react-router-dom'
import StateBlock from '../../../shared/ui/state-block'
import { POSTING_GONE_BACK, POSTING_MISSING_TITLE } from '../constants'

const PostingGone = () => (
  <StateBlock
    boxed
    icon="warn"
    title={POSTING_MISSING_TITLE}
    action={
      <Link className="btn sec sm" to="/employer/postings">
        {POSTING_GONE_BACK}
      </Link>
    }
  />
)

export default PostingGone
