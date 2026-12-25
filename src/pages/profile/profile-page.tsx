import { CAREER_STATUSES, BlockChangeToast, BlockedProfile, BrowserProfile, isProfileGone, profilesGet, profileStats, VerifiedCompanyBadge } from '../../features/profile'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuthMe } from '../../features/auth'
import { useSession } from '../../shared/auth/use-session'
import { assetUrl } from '../../shared/api/client'
import { isWebView, send, webViewFrom } from '../../shared/utils/bridge'
import { initials, periodLabel, roleLabel } from '../../shared/utils/format'
import { useDetail } from '../../shared/utils/use-detail'
import Status from '../../shared/ui/status'
import NotFoundPage from '../not-found/not-found-page'

const ProfilePage = () => {
  const { id = '' } = useParams()
  const me = useAuthMe()
  const session = useSession()
  const { data: p, error, isPlaceholderData } = useDetail(['profile', id], () => profilesGet(id), (p) => p.displayName, 'always')
  const [typed, setTyped] = useState('')
  if (!isWebView() && isProfileGone(error)) return <NotFoundPage kept={typed} />
  if (!p || (isPlaceholderData && session && session.user.id !== id)) return <Status error={!!error} what="프로필" />
  const blocked = 'blocked' in p && p.blocked === true
  if (blocked || !isWebView())
    return (
      <>
        {blocked ? <BlockedProfile profile={p} /> : <BrowserProfile profile={p} onType={setTyped} />}
        <BlockChangeToast key={p.userId} blocked={blocked} />
      </>
    )
  const mine = me.data?.id === p.userId
  const status = CAREER_STATUSES.find((s) => s.key === p.careerStatus)?.label
  const stats = profileStats(p, webViewFrom())
  return (
    <>
      <main className="page profile wv">
      <header className="profile-head">
        {p.avatarUrl ? (
          <img className="av" src={assetUrl(p.avatarUrl)} alt="" />
        ) : (
          <div className="av" aria-hidden="true">
            {initials(p.displayName)}
          </div>
        )}
        <h1 className="h1">{p.displayName}</h1>
        <span className="b2 t2">{p.headline}</span>
        <span className="badges">
          {p.jobCategory || p.tenureYears != null ? <span className="badge grey">{roleLabel(p.jobCategory, p.tenureYears)}</span> : null}
          {status ? <span className="badge grey">{status}</span> : null}
        </span>
        <VerifiedCompanyBadge profile={p} />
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
      {p.intro ? (
        <section className="section">
          <h2 className="h3">소개</h2>
          <p className="b2 t2">{p.intro}</p>
        </section>
      ) : null}
      {p.careers.length ? (
        <section className="section timeline">
          <h2 className="h3">경력</h2>
          {p.careers.map((c, i) => (
            <div className="tl-row" key={`${c.company}-${c.startedOn}`}>
              <span className="tl-rail">
                <span className={c.endedOn ? 'tl-dot' : 'tl-dot now'} />
                {i < p.careers.length - 1 ? <span className="tl-line" /> : null}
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
      {p.skills.length ? (
        <section className="section">
          <h2 className="h3">기술 스택</h2>
          <div className="badges">
            {p.skills.map((s) => (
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
