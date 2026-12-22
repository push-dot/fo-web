import { APP_STORE_URL } from '../../shared/config/app-store'

export const openAppStore = () => {
  window.location.assign(APP_STORE_URL)
}
