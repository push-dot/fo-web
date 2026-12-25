import type { Post } from '@push/api-client'
import { Link } from 'react-router-dom'

import { authorLabel } from '../utils/author-label'
import { postCategoryLabel } from '../utils/category-label'
import { postImageAlt } from '../utils/post-image-alt'
import { assetUrl } from '../../../shared/api/client'
import { relativeTime } from '../../../shared/utils/format'
import Icon from '../../../shared/ui/icon'
import AuthorAvatar from './author-avatar'
import EmployerBadge from './employer-badge'
import OwnPostMenu from './own-post-menu'
import HiddenMark from './hidden-mark'
import { editedMark } from '../utils/edit'
import { useOwns } from '../hooks'
import { POST_THUMBS } from '../constants'

const PostCard = ({ post }: { post: Post }) => {
  const category = postCategoryLabel(post.category)
  const owns = useOwns(post.author.id)
  const card = (
    <Link to={`/posts/${post.id}`} className="post-card">
      <span className="post-head">
        <AuthorAvatar author={post.author} size={40} />
        <span className="post-who">
          <span className="b2 w7 post-name">
            {authorLabel(post.author)}
            {post.author.employer ? <EmployerBadge /> : null}
          </span>
          <span className="c1 t3">{`${category} · ${relativeTime(post.createdAt)}${editedMark(post)}`}</span>
        </span>
      </span>
      <HiddenMark item={post} kind="post" />
      <strong className="h3">{post.title}</strong>
      <p className="b2 t2 post-excerpt">{post.body}</p>
      {post.imageUrls.length > 0 ? (
        <span className="post-thumbs">
          {post.imageUrls.slice(0, POST_THUMBS).map((url, index) => (
            <img key={url} src={assetUrl(url)} alt={postImageAlt(post.title, index)} loading="lazy" decoding="async" />
          ))}
        </span>
      ) : null}
      <span className="c1 t3 post-count">
        <Icon name="chat" size={15} />
        <span className="sr-only">댓글</span>
        {post.commentCount}
      </span>
    </Link>
  )
  if (!owns) return card
  return (
    <div className="post-item">
      {card}
      <OwnPostMenu key={post.id} post={post} />
    </div>
  )
}

export default PostCard
