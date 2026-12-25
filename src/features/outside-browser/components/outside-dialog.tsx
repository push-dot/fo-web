import type { AccountType } from '@push/api-client'
import { useState } from 'react'
import { peekReturnTo } from '../../../shared/auth/return-path'
import { copyText } from '../../../shared/utils/copy-text'
import { inAppBrowser, openOutsideUrl } from '../../../shared/utils/in-app-browser'
import Dialog from '../../../shared/ui/dialog'
import { OUTSIDE_CLOSE, OUTSIDE_COPIED, OUTSIDE_COPY, OUTSIDE_COPY_FAILED, OUTSIDE_OPEN, OUTSIDE_STEPS, OUTSIDE_TITLE } from '../constants'
import { outsideAddress } from '../utils/outside-address'

const OutsideDialog = ({ accountType, onClose }: { accountType: AccountType; onClose: () => void }) => {
  const [copied, setCopied] = useState<boolean | null>(null)
  const browser = inAppBrowser()
  if (!browser) return null
  const system = browser.android ? 'android' : 'ios'
  const address = outsideAddress(window.location.href, peekReturnTo(), accountType)
  const open = openOutsideUrl(browser, address)
  return (
    <Dialog label={OUTSIDE_TITLE} onClose={onClose} className="outside-dialog">
      <h2>{OUTSIDE_TITLE}</h2>
      <p>{OUTSIDE_STEPS[browser.app][system]}</p>
      <div className="browser"><div className="auth-stack tight">
        {open ? (
          <a className="auth-btn ink" href={open}>
            {OUTSIDE_OPEN[system]}
          </a>
        ) : null}
        <button type="button" className={open ? 'auth-btn line' : 'auth-btn ink'} onClick={() => void copyText(address).then(setCopied)}>
          {OUTSIDE_COPY}
        </button>
        <p role="status">{copied === null ? '' : copied ? OUTSIDE_COPIED : OUTSIDE_COPY_FAILED}</p>
        {copied === false ? <p className="outside-address">{address}</p> : null}
        <button type="button" className="text-link" onClick={onClose}>
          {OUTSIDE_CLOSE}
        </button>
      </div></div>
    </Dialog>
  )
}

export default OutsideDialog
