import type { Profile } from '@push/api-client'
import { copyText } from '../../../shared/utils/copy-text'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { useSession } from '../../../shared/auth/use-session'
import Icon from '../../../shared/ui/icon'
import Toast, { useToast } from '../../../shared/ui/toast'
import { FOLLOW_FAILED, FOLLOW_UNAVAILABLE, LINK_COPIED, LINK_COPY_FAILED, OFFER_ONCE } from '../constants'
import { OfferSheet } from '../../offers'
import { BlockMenu } from '../../settings'
import { profilesFollow, profilesUnfollow } from '../api/fetchers'
import { serverReason, unavailable } from '../../../shared/utils/server-reason'

const ProfileTools = ({ profile, onType }: { profile: Profile & { blocked?: boolean }; onType?: (text: string) => void }) => {
  const session = useSession()
  const queryClient = useQueryClient()
  const { message, tone, show } = useToast()
  const [offerOpen, setOfferOpen] = useState(false)
  const self = session?.user.id === profile.userId
  const blocked = profile.blocked === true
  const follow = useMutation({
    mutationFn: () => (profile.following ? profilesUnfollow(profile.userId) : profilesFollow(profile.userId)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile', profile.userId] })
    },
    onError: (error) => {
      show(unavailable(error) ? FOLLOW_UNAVAILABLE : (serverReason(error) ?? FOLLOW_FAILED), { tone: 'err' })
      if (unavailable(error)) void queryClient.invalidateQueries({ queryKey: ['profile', profile.userId] })
    },
  })
  const share = async () => {
    const url = window.location.href
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url })
      } catch {
        return
      }
      return
    }
    if (await copyText(url)) show(LINK_COPIED)
    else show(LINK_COPY_FAILED, { tone: 'err' })
  }
  return (
    <>
      <aside className="profile-aside">
        <div className="box profile-apply">
          <div className="profile-cta">
            {self || blocked ? null : (
              <button type="button" className="btn pri lg block offer-btn" disabled={profile.offered === true} onClick={() => setOfferOpen(true)}>
                <Icon name="send" size={18} />
                제안하기
              </button>
            )}
            <div className="apply-row">
              {self || blocked ? null : (
                <button type="button" className="btn sec" aria-pressed={profile.following === true} disabled={follow.isPending} onClick={() => follow.mutate()}>
                  {profile.following ? '팔로우 취소' : '팔로우'}
                </button>
              )}
              <button type="button" className="btn sec share-btn" aria-label="공유" onClick={() => void share()}>
                <Icon name="share" size={18} width={2.2} />
                <span>공유</span>
              </button>
              {self || !session ? null : <BlockMenu blocked={blocked} report={{ targetType: 'user', targetId: profile.userId }} person={{ id: profile.userId, displayName: profile.displayName }} />}
            </div>
          </div>
          {self || blocked ? null : <p className="c1 t3">{OFFER_ONCE}</p>}
        </div>
      </aside>
      {offerOpen ? (
        <OfferSheet
          profile={profile}
          onType={onType}
          onGone={() => void queryClient.invalidateQueries({ queryKey: ['profile', profile.userId] })}
          onClose={() => {
            onType?.('')
            setOfferOpen(false)
          }}
          onSent={(text) => {
            onType?.('')
            setOfferOpen(false)
            show(text)
            void queryClient.invalidateQueries({ queryKey: ['profile', profile.userId] })
          }}
        />
      ) : null}
      <Toast message={message} tone={tone} />
    </>
  )
}

export default ProfileTools
