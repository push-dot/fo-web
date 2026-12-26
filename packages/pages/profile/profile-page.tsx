import { CAREER_STATUSES, BlockChangeToast, BlockedProfile, BrowserProfile, isProfileGone, profilesGet, profileStats, VerifiedCompanyBadge } from '@web/features/profile'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuthMe } from '@web/auth'
import { useSession } from '@web/core/session/use-session'
import { assetUrl } from '@web/core/api/client'
import { isWebView, send, webViewFrom } from '@web/core/utils/bridge'
import { initials, periodLabel, roleLabel } from '@web/core/utils/format'
import { useDetail } from '@web/core/utils/use-detail'
import Status from '@web/ui/status'
import NotFoundPage from '../not-found/not-found-page'
import { readFailed } from '@web/core/utils/server-reason'

const ProfilePage = () => {
  const { id = '' } = useParams()
  const me = useAuthMe()
  const session = useSession()
  const query = useDetail(['profile', id], () => profilesGet(id), (p) => p.displayName, 'always')
  const { data: p, error, isPlaceholderData, refetch } = query
  const [typed, setTyped] = useState('')
  if (!isWebView() && isProfileGone(error)) return <NotFoundPage kept={typed} />
  const stale = isPlaceholderData && !!p && (('blocked' in p && p.blocked === true) || (!!session && session.user.id !== id))
  const shown = stale || readFailed(query) ? undefined : p
  const blocked = !!shown && 'blocked' in shown && shown.blocked === true
  if (!shown || blocked || !isWebView())
    return (
      <>
        {!shown ? <Status error={!!error} what="프로필" onRetry={() => void refetch()} /> : blocked ? <BlockedProfile profile={shown} /> : <BrowserProfile profile={shown} onType={setTyped} />}
        <BlockChangeToast key={id} blocked={shown ? blocked : undefined} />
      </>
    )
  const mine = me.data?.id === shown.userId
  const status = CAREER_STATUSES.find((s) => s.key === shown.careerStatus)?.label
  const stats = profileStats(shown, webViewFrom())
  return (
    <>
      <main className="page profile wv">
      <header className="profile-head">
        {shown.avatarUrl ? (
          <img className="av" src={assetUrl(shown.avatarUrl)} alt="" />
        ) : (
          <div className="av" aria-hidden="true">
            {initials(shown.displayName)}
          </div>
        )}
        <h1 className="h1">{shown.displayName}</h1>
        <span className="b2 t2">{shown.headline}</span>
        <span className="badges">
          {shown.jobCategory || shown.tenureYears != null ? <span className="badge grey">{roleLabel(shown.jobCategory, shown.tenureYears)}</span> : null}
          {status ? <span className="badge grey">{status}</span> : null}
        </span>
        <VerifiedCompanyBadge profile={shown} />
        {stats.length ? (
          <span className="stats">
            {stats.map((stat) => (
              <span className="b2" key={stat.label}>
                <b className="w7">{stat.value}</b> <span className="t2">{stat.label}</span>
              </span>
            ))}
          </span>
        ) : null}
        {mine ? (
          <span className="badges">
            <button type="button" className="btn sec sm" onClick={() => send({ type: 'open', path: '/(tabs)/(my)/edit-profile/basic' })}>
              기본 정보 편집
            </button>
          </span>
        ) : null}
      </header>
      {shown.intro ? (
        <section className="section">
          <h2 className="h3">소개</h2>
          <p className="b2 t2">{shown.intro}</p>
        </section>
      ) : null}
      {shown.careers.length ? (
        <section className="section timeline">
          <h2 className="h3">경력</h2>
          {shown.careers.map((c, i) => (
            <div className="tl-row" key={`${c.company}-${c.startedOn}`}>
              <span className="tl-rail">
                <span className={c.endedOn ? 'tl-dot' : 'tl-dot now'} />
                {i < shown.careers.length - 1 ? <span className="tl-line" /> : null}
              </span>
              <span className="tl-body">
                <span className="b1 w7">
                  {c.company} · {c.role}
                </span>
                <span className="c1 t3">{periodLabel(c)}</span>
                {c.description ? <span className="b2 t2 tl-desc">{c.description}</span> : null}
              </span>
            </div>
          ))}
        </section>
      ) : null}
      {shown.skills.length ? (
        <section className="section">
          <h2 className="h3">기술 스택</h2>
          <div className="badges">
            {shown.skills.map((s) => (
              <span className="badge grey" key={s}>
                {s}
              </span>
            ))}
          </div>
        </section>
      ) : null}
    </main>
    </>
  )
}

export default ProfilePage
