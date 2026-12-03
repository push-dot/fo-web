import { CONTENT_ID, SKIP_TO_CONTENT } from './constants'

const SkipLink = () => (
  <a className="skip-link" href={`#${CONTENT_ID}`}>
    {SKIP_TO_CONTENT}
  </a>
)

export default SkipLink
