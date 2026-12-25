import type { Post } from '@push/api-client'
import { useQueryClient } from '@tanstack/react-query'

import { postsDelete } from '../api/fetchers'
import { DELETE_COPY } from '../constants'
import { purgePost } from '../utils/purge-post'
import { focusHeading } from '../../../shared/ui/focus'
import OwnerMenu from './owner-menu'

const OwnPostMenu = ({ post }: { post: Post }) => {
  const queryClient = useQueryClient()
  return (
    <OwnerMenu
      kind="post"
      label={`${post.title} ${DELETE_COPY.post.menu}`}
      onDelete={() => postsDelete(post.id)}
      onDeleted={() => {
        focusHeading()
        purgePost(queryClient, post.id)
      }}
    />
  )
}

export default OwnPostMenu
