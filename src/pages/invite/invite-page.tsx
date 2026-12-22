import { lazy, Suspense, useEffect, useState, type MouseEvent } from 'react'
import { useParams } from 'react-router-dom'
import { APP_STORE_URL, appStoreLive } from '../../shared/config/app-store'
import { usePageMeta } from '../../shared/seo/use-page-meta'
import { copyText } from './copy-text'
import { INVITE_COPY } from './constants'
import { currentDevice } from './device'
import { appInviteUrl, inviteUrl } from './invite-code'
import { currentLocale } from './locale'
import { openAppStore } from './navigate'
import { claimTabStoreJump } from './storage'

const QrCode = lazy(() => import('./qr-code'))

const InvitePage = () => {
  const { code = '' } = useParams()
  const [locale] = useState(currentLocale)
  const [device] = useState(currentDevice)
  const [copied, setCopied] = useState(false)
  const copy = INVITE_COPY[locale]
  const live = appStoreLive()
  const webUrl = inviteUrl(window.location.origin, code)
  const appUrl = appInviteUrl(code)

  usePageMeta({
    title: copy.title,
    absoluteTitle: true,
    description: copy.lead,
    image: '/icon-512.png',
    imageWidth: 512,
    imageHeight: 512,
    noindex: true,
    path: '/',
  })

  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = locale
    return () => {
      document.documentElement.lang = previous || 'ko'
    }
  }, [locale])

  useEffect(() => {
    if (device !== 'ios' || !live) return
    if (!claimTabStoreJump(code)) return
    openAppStore()
  }, [code, device, live])

  const onStore = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    void copyText(webUrl)
      .catch(() => false)
      .then((ok) => {
        if (ok) setCopied(true)
        openAppStore()
      })
  }

  return (
    <div className="browser auth-shell">
      <div className="shell-main">
        <main className="auth-card invite-card">
          <header className="auth-lead">
            <h1>{copy.title}</h1>
            <p>{copy.lead}</p>
          </header>
          {device === 'android' ? <p className="invite-line">{copy.android}</p> : null}
          {device === 'computer' ? (
            <div className="invite-computer">
              <Suspense fallback={<span className="invite-qr" aria-hidden="true" />}>
                <QrCode value={webUrl} label={copy.qrAlt} />
              </Suspense>
              <p className="invite-line">{copy.qrLine}</p>
              <p className="invite-line">{live ? copy.installLine : copy.pendingLine}</p>
            </div>
          ) : null}
          {device === 'ios' ? (
            <div className="invite-actions">
              {live ? (
                <>
                  <a className="btn pri lg block" href={APP_STORE_URL} onClick={onStore}>
                    {copy.storeButton}
                  </a>
                  <a className="btn sec lg block" href={appUrl}>
                    {copy.openApp}
                  </a>
                </>
              ) : (
                <a className="btn pri lg block" href={appUrl}>
                  {copy.openApp}
                </a>
              )}
              <p className="invite-line">{live ? copy.installLine : copy.pendingLine}</p>
              {copied ? (
                <p className="invite-copied" role="status">
                  {copy.copied}
                </p>
              ) : null}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  )
}

export default InvitePage