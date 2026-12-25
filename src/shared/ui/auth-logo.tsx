import { NavLink } from 'react-router-dom'
import { BRAND } from './constants'

const AuthLogo = () => (
  <NavLink to="/" end className="auth-logo">
    {BRAND.slice(0, -1)}
    <i>{BRAND.slice(-1)}</i>
  </NavLink>
)

export default AuthLogo
