import { CONTENT_ID } from '@web/core/routes/constants'
import { SKIP_TO_CONTENT } from './shell-texts'

const SkipLink = () => (
  <a className="skip-link" href={`#${CONTENT_ID}`}>
    {SKIP_TO_CONTENT}
  </a>
)

export default SkipLink
