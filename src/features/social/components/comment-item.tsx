import type { Comment } from '@push/api-client'

import { authorLabel } from '../utils/author-label'
import { relativeTime } from '../../../shared/utils/format'
import AuthorAvatar from './author-avatar'
import EmployerBadge from './employer-badge'
import OwnerMenu from './owner-menu'
import { DELETE_COPY } from '../constants'
import { useOwns } from '../hooks'
import { BlockMenu, BLOCK_OFFERED } from '../../settings'

type CommentItemProps = {
  comment: Comment
  reply?: boolean
  active?: boolean
  onReply: () => void
  onDelete: () => Promise<unknown>
  onDeleted: () => void
}

const CommentItem = ({ comment, reply = false, active = false, onReply, onDelete, onDeleted }: CommentItemProps) => {
  const owns = useOwns(comment.author.id)
  if (comment.deleted)
    return (
      <div className={reply ? 'cm reply' : 'cm'}>
        <p className="b2 t3">{comment.body}</p>
      </div>
    )
  return (
  <div className={reply ? 'cm reply' : 'cm'}>
    <AuthorAvatar author={comment.author} size={36} />
    <span className="cm-body">
      <span className="b2 w7 cm-name">
        {authorLabel(comment.author)}
        {comment.author.employer ? <EmployerBadge /> : null}
        <span className="c1 t3 w6">{relativeTime(comment.createdAt)}</span>
      </span>
      <span className="b2 t2 cm-text">{comment.body}</span>
      <button type="button" className={active ? 'cm-reply c1 ac w7' : 'cm-reply c1 t3 w6'} onClick={onReply}>
        답글 달기
      </button>
    </span>
    {owns ? <OwnerMenu kind="comment" label={`${comment.body.slice(0, 20)} ${DELETE_COPY.comment.menu}`} onDelete={onDelete} onDeleted={onDeleted} /> : null}
    {!BLOCK_OFFERED || owns || comment.author.employer ? null : <BlockMenu person={comment.author} label={`${comment.body.slice(0, 20)} 댓글 메뉴`} />}
  </div>
  )
}

export default CommentItem
