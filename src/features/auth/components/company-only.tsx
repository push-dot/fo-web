import { Link } from 'react-router-dom'
import Icon from '../../../shared/ui/icon'
import PageState from '../../../shared/ui/page-state'
import { COMPANY_ONLY } from '../constants'

const CompanyOnly = () => (
  <PageState
    top={
      <span className="state-tile big">
        <Icon name="company" size={36} />
      </span>
    }
    title={COMPANY_ONLY.title}
    body={COMPANY_ONLY.body}
  >
    <Link className="btn sec" to="/">
      {COMPANY_ONLY.home}
    </Link>
    <Link className="btn pri" to={COMPANY_ONLY.signupTo}>
      {COMPANY_ONLY.signup}
    </Link>
  </PageState>
)

export default CompanyOnly
