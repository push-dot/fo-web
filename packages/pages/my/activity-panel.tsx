import { ApplyPanel, CalendarPanel } from '@web/features/applications'
import { BookmarkPanel } from '@web/features/postings'
import { ACTIVITY_CHIP_KEY } from './constants'
import { FollowPanel } from '@web/features/profile'
import { PostsPanel } from '@web/features/social'

const PANELS = {
  applications: ApplyPanel,
  calendar: CalendarPanel,
  bookmarks: BookmarkPanel,
  follows: FollowPanel,
  posts: PostsPanel,
} as const

const ActivityPanel = ({ chip }: { chip: string }) => {
  const Panel = PANELS[ACTIVITY_CHIP_KEY[chip as keyof typeof ACTIVITY_CHIP_KEY]]
  return <Panel />
}

export default ActivityPanel
