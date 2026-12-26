import { profilesFollow, profilesGet, profilesUnfollow } from '../api/fetchers'
import { unanswered } from '@web/core/utils/server-reason'

export const changeFollow = async (userId: string, following: boolean) => {
  try {
    await (following ? profilesUnfollow(userId) : profilesFollow(userId))
  } catch (error) {
    const latest = unanswered(error) ? await profilesGet(userId).catch(() => null) : null
    if (latest?.following !== !following) throw error
  }
}
