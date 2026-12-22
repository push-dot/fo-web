import { APP_STORE_LABEL, APP_STORE_PENDING, APP_STORE_URL, appStoreLive } from '../../shared/config/app-store'

const AppStoreButton = () => {
  if (!appStoreLive()) return <span className="pb-store-note">{APP_STORE_PENDING}</span>
  return (
    <a className="btn pri lg pb-store" href={APP_STORE_URL}>
      {APP_STORE_LABEL}
    </a>
  )
}

export default AppStoreButton