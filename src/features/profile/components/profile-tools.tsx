import type { Profile } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { useSession } from '../../../shared/auth/use-session'
import Icon from '../../../shared/ui/icon'
import Toast, { useToast } from '../../../shared/ui/toast'
import { FOLLOW_FAILED, LINK_COPIED, OFFER_ONCE } from '../constants'
import { OfferSheet } from '../../offers'
import { profilesFollow, profilesUnfollow } from '../api/fetchers'
import { serverReason } from '../../../shared/utils/server-reason'

const ProfileTools = ({ profile }: { profile: Profile }) => {
  const session = useSession()
  const queryClient = useQueryClient()
  const { message, tone, show } = useToast()
  const [offerOpen, setOfferOpen] = useState(false)
  const self = session?.user.id === profile.userId
  const follow = useMutation({
    mutationFn: () => (profile.following ? profilesUnfollow(profile.userId) : profilesFollow(profile.userId)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile', profile.userId] })
    },
    onError: (error) => show(serverReason(error) ?? FOLLOW_FAILED, { tone: 'err' }),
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
    await navigator.clipboard.writeText(url)
    show(LINK_COPIED)
  }
  return (
    <>
      <aside className="profile-aside">
        <div className="box profile-apply">
          <div className="profile-cta">
            {self ? null : (
              <button type="button" className="btn pri lg block offer-btn" disabled={profile.offered === true} onClick={() => setOfferOpen(true)}>
                <Icon name="send" size={18} />
                제안하기
              </button>
            )}
            <div className="apply-row">
              {self ? null : (
                <button type="button" className="btn sec" aria-pressed={profile.following === true} disabled={follow.isPending} onClick={() => follow.mutate()}>
                  {profile.following ? '팔로우 취소' : '팔로우'}
                </button>
              )}
              <button type="button" className="btn sec share-btn" aria-label="공유" onClick={() => void share()}>
                <Icon name="share" size={18} width={2.2} />
                <span>공유</span>
              </button>
            </div>
          </div>
          {self ? null : <p className="c1 t3">{OFFER_ONCE}</p>}
        </div>
      </aside>
      {offerOpen ? (
        <OfferSheet
          profile={profile}
          onClose={() => setOfferOpen(false)}
          onSent={(text) => {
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
