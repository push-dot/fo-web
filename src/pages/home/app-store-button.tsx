import { APP_STORE_LABEL, APP_STORE_URL } from './constants'

const AppStoreButton = () => (
  <a className="btn pri lg pb-store" href={APP_STORE_URL}>
    {APP_STORE_LABEL}
  </a>
)

export default AppStoreButton
