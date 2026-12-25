import { APP_STORE_URL } from '@web/core/config/app-store'

export const openAppStore = () => {
  window.location.assign(APP_STORE_URL)
}
