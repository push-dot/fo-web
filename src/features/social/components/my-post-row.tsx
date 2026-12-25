import type { Post } from '@push/api-client'
import { Link } from 'react-router-dom'

import { postCategoryLabel } from '../utils/category-label'
import { compactCount } from '../../../shared/utils/format'
import Icon from '../../../shared/ui/icon'
import { postAge } from '../utils/post-age'
import { useOwns } from '../hooks'
import OwnPostMenu from './own-post-menu'
import HiddenMark from './hidden-mark'
import { editedMark } from '../utils/edit'

const MyPostRow = ({ post }: { post: Post }) => {
  const category = postCategoryLabel(post.category)
  const owns = useOwns(post.author.id)
  return (
    <li className={owns ? 'post-item' : undefined}>
      <Link to={`/posts/${post.id}`} className="my-post">
        <span className="c1 t3">{`${category} · ${postAge(post.createdAt)}${editedMark(post)}`}</span>
        <HiddenMark item={post} kind="post" />
        <span className="h3">{post.title}</span>
        <span className="b2 t2 my-post-excerpt">{post.body}</span>
        <span className="c1 t3 my-post-meta">
          <Icon name="chat" size={14} />
          {compactCount(post.commentCount)}
        </span>
      </Link>
      {owns ? <OwnPostMenu post={post} /> : null}
    </li>
  )
}

export default MyPostRow
