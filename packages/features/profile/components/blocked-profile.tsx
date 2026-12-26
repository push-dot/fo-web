import type { Profile } from '@push/api-client'
import { brandColor } from '@push/shared'

import { assetUrl } from '@web/core/api/client'
import Toast, { useToast } from '@web/ui/toast'
import { initials } from '@web/core/utils/format'
import { BLOCKED_COPY, unblockFailure, useUnblockPerson } from '../../settings'
import { BLOCKED_PROFILE_NOTE } from '../constants'

const BlockedProfile = ({ profile }: { profile: Profile }) => {
  const { message, tone, show } = useToast()
  const unblock = useUnblockPerson(profile.userId, (error) => {
    if (error) show(unblockFailure(error), { tone: 'err' })
  })
  return (
    <main className="page browser-profile">
      <header className="pf-head">
        {profile.avatarUrl ? (
          <img className="av" src={assetUrl(profile.avatarUrl)} alt="" />
        ) : (
          <span className="av" style={{ background: brandColor(profile.displayName) }}>
            {initials(profile.displayName)}
          </span>
        )}
        <div className="pf-id">
          <h1 className="h1">{profile.displayName}</h1>
          <p className="b1 t2">{BLOCKED_PROFILE_NOTE}</p>
          <button type="button" className="btn sec sm" onClick={() => unblock()}>
            {BLOCKED_COPY.unblock}
          </button>
        </div>
      </header>
      <Toast message={message} tone={tone} />
    </main>
  )
}

export default BlockedProfile
