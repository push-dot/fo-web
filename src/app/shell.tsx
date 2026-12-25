import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import AgentMark from '@web/ui/agent-mark'
import Icon from '@web/ui/icon'
import { saveReturnTo } from '@web/core/session/return-path'
import { useSession } from '@web/core/session/use-session'
import { isAuthChrome } from './auth-chrome'
import { hostHref } from '@web/core/config/hosts'
import { CONTENT_ID, NAV } from '@web/core/routes/constants'
import { AUTH_BIZ, AUTH_LOGOUT, FOOTER_BUSINESS, FOOTER_LINKS, FOOTER_MARK, HEADER_SEARCH_LABEL } from './shell-texts'
import AuthLogo from '@web/ui/auth-logo'
import { BRAND, SEARCH_PLACEHOLDER } from '@web/ui/constants'
import { SEARCH_QUERY_MAX } from '../features/search'
import AccountMenu from './account-menu'
import SkipLink from './skip-link'
import { EMPLOYER_LINKS, topEndLinks } from './shell-links'
import TabBar from './tab-bar'
import { LOCKED_HINT, tabBarShown } from './tab-items'
import { useUnreadCount, NotificationBell, NoticeBanner } from '../features/notifications'
import { useOffers } from '../features/offers'
import { useAuthMe, useSignOut } from '../features/auth'

const MAIN_NAV = [
  { to: '/', label: NAV.home, end: true, lock: false },
  { to: '/jobs', label: NAV.jobs, end: false, lock: false },
  { to: '/hub', label: NAV.hub, end: false, lock: true },
  { to: '/social', label: NAV.social, end: false, lock: true },
] as const

const navOn = (pathname: string, to: string) => {
  if (to === '/') return pathname === '/'
  if (to === '/jobs') return pathname.startsWith('/jobs') || pathname.startsWith('/postings')
  if (to === '/hub') return pathname.startsWith('/hub') || pathname.startsWith('/profiles')
  if (to === '/social') return pathname.startsWith('/social') || pathname.startsWith('/posts')
  return pathname === to || pathname.startsWith(`${to}/`)
}

const Shell = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const signOut = useSignOut()
  const auth = isAuthChrome(location.pathname)
  const queryText = location.pathname === '/search' ? '' : (new URLSearchParams(location.search).get('q') ?? '')
  const [searchDraft, setSearchDraft] = useState(queryText)
  useEffect(() => {
    setSearchDraft(queryText)
  }, [queryText])
  const employer = session?.user.accountType === 'EMPLOYER'
  const verifyBar = location.pathname === '/employer/verify' && employer && Boolean(session)
  const me = useAuthMe(auth && verifyBar)
  const chatScreen = !auth && location.pathname.startsWith('/employer/chat')
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    navRef.current?.querySelector('a.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const strip = document.querySelector<HTMLElement>('.side')
    const on = strip?.querySelector<HTMLElement>('.side-link.on')
    if (strip && on && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2
  }, [location.pathname, location.search, employer])
  const end = topEndLinks(Boolean(session))
  const live = Boolean(session) && !auth
  const unread = useUnreadCount(live).data ?? 0
  const received = useOffers('received', live)
  const offerCount = received.data?.data.filter((item) => item.status === 'SENT').length ?? 0
  const tabs = !auth && tabBarShown(location.pathname)
  const footer = !auth && !chatScreen && !location.pathname.startsWith('/offers')
  const tall = footer && !location.pathname.startsWith('/employer')
  const shellClass = ['shell', 'browser', auth ? 'auth-shell' : '', chatScreen ? 'chat-screen' : '', tabs ? 'has-tabs' : '', tall ? 'tall' : ''].filter(Boolean).join(' ')
  return (
    <div className={shellClass}>
      {auth ? null : <SkipLink />}
      {auth ? (
        <header className="auth-bar">
          <AuthLogo />
          {verifyBar && session ? (
            <>
              <span className="badge biz auth-biz">{AUTH_BIZ}</span>
              <span className="auth-session">
                {`${me.data?.email ?? session.user.displayName} · `}
                <button
                  type="button"
                  onClick={() => void signOut()}
                >
                  {AUTH_LOGOUT}
                </button>
              </span>
            </>
          ) : null}
        </header>
      ) : (
        <header className="hd">
          <div className="wrap">
            <NavLink to="/" end className="wordmark">
              {BRAND.slice(0, -1)}
              <i>{BRAND.slice(-1)}</i>
            </NavLink>
            <nav className="nav" ref={navRef}>
              {MAIN_NAV.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={() => (navOn(location.pathname, link.to) ? 'on' : '')}>
                  {link.label}
                  {!session && link.lock ? (
                    <svg className="ic lock" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Zm2-.2V7.5a3.5 3.5 0 0 1 7 0v2.8" />
                    </svg>
                  ) : null}
                  {!session && link.lock ? <span className="sr-only">{LOCKED_HINT}</span> : null}
                </NavLink>
              ))}
              {employer
                ? EMPLOYER_LINKS.map((link) => (
                    <NavLink key={link.to} to={link.to} className={() => (navOn(location.pathname, link.to) ? 'on' : '')}>
                      {link.to === '/employer/chat' ? <AgentMark /> : null}
                      {link.label}
                    </NavLink>
                  ))
                : null}
            </nav>
            {end.some((link) => link.to === '/search') ? (
              <form
                className="sbox"
                role="search"
                action="/search"
                aria-label={HEADER_SEARCH_LABEL}
                onSubmit={(event: FormEvent) => {
                  event.preventDefault()
                  const next = new URLSearchParams()
                  const term = searchDraft.trim()
                  if (term) next.set('q', term)
                  const type = new URLSearchParams(location.search).get('type')
                  if (type && location.pathname === '/search') next.set('type', type)
                  const search = next.toString()
                  navigate(search ? `/search?${search}` : '/search')
                }}
              >
                <button type="submit" className="sbox-go" aria-label={NAV.search}>
                  <Icon name="search" size={20} width={2.2} />
                </button>
                <input name="q" maxLength={SEARCH_QUERY_MAX} aria-label={NAV.search} placeholder={SEARCH_PLACEHOLDER} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
              </form>
            ) : null}
            <div className="hd-end">
              {end.some((link) => link.to === '/notifications') ? <NotificationBell unread={unread} /> : null}
              {session ? (
                <NavLink to="/offers" className="hbtn" aria-label={offerCount > 0 ? `${NAV.offers} ${offerCount}개` : NAV.offers}>
                  <Icon name="inbox" size={22} />
                  {offerCount > 0 ? <span className="nb">{offerCount}</span> : null}
                </NavLink>
              ) : null}
              {session ? (
                <AccountMenu />
              ) : (
                <>
                  <NavLink to="/login" className="btn sec sm" onClick={() => saveReturnTo(`${location.pathname}${location.search}`)}>
                    {NAV.login}
                  </NavLink>
                  <NavLink to="/signup" className="btn pri sm" onClick={() => saveReturnTo(`${location.pathname}${location.search}`)}>
                    {NAV.signup}
                  </NavLink>
                </>
              )}
            </div>
          </div>
        </header>
      )}
      <div className="shell-main" id={CONTENT_ID} tabIndex={-1}>
        {live ? <NoticeBanner /> : null}
        <Outlet />
      </div>
      {!footer ? null : (
        <footer className="ft">
          <div className="wrap">
            <span className="wordmark">
              {BRAND.slice(0, -1)}
              <i>{BRAND.slice(-1)}</i>
            </span>
            {FOOTER_LINKS.map((link) => (
              <Link key={link.label} to={hostHref(link.to)} className={link.to === '/privacy' ? 'w7' : undefined}>
                {link.label}
              </Link>
            ))}
            <span className="ft-mark">{FOOTER_MARK}</span>
          </div>
          {FOOTER_BUSINESS.length === 0 ? null : (
            <address className="wrap ft-biz">
              {FOOTER_BUSINESS.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          )}
        </footer>
      )}
      {tabs ? <TabBar kind={!session ? 'guest' : employer ? 'employer' : 'personal'} /> : null}
    </div>
  )
}

export default Shell
