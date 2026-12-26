import type { Comment } from '@push/api-client'
import { copyText } from '@web/core/utils/copy-text'
import { sharePage } from '@web/core/utils/share-page'
import { BLOCK_COPY, BlockDialog } from '@web/features/settings'
import { ApiError, authorLabel, postCategoryLabel, postImageAlt, usePost, usePostComments, postsComment, AuthorAvatar, CommentItem, COMMENT_MAX, EmployerBadge, ReplyRow, threadComments, useViewerAuthor, DeleteDialog, DELETE_ACTION, purgePost, postsDelete, postsDeleteComment, useOwns, ComposerSheet, EDIT_COPY, editedMark, postsEditComment, HiddenMark } from '@web/features/social'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import LeaveDialog from '@web/ui/leave-dialog'
import { useUnsavedGuard, useUnsavedStash } from '@web/core/utils/use-unsaved'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { assetUrl } from '@web/core/api/client'
import { compactCount, relativeTime } from '@web/core/utils/format'
import Icon from '@web/ui/icon'
import LoadFail from '@web/ui/load-fail'
import Menu from '@web/ui/menu'
import Popover from '@web/ui/popover'
import type { MenuItem } from '@web/ui/types'
import Skeleton from '@web/ui/skeleton'
import ErrorState from '@web/ui/error-state'
import Toast, { useToast } from '@web/ui/toast'
import { REPORT_COPY, ReportDialog } from '@web/features/report'
import NotFoundPage from '../not-found/not-found-page'
import { COMMENT_EMPTY, COMMENT_ERROR, COMMENT_UNKNOWN, COMMENT_UNAVAILABLE, REPLY_UNAVAILABLE, COMMENT_PLACEHOLDER, LINK_COPIED, LINK_FAILED, SOCIAL_TITLE } from './constants'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { readFailed, serverReason, unanswered, unavailable } from '@web/core/utils/server-reason'
import { focusHeading } from '@web/ui/focus'

type ReplyTarget = { rootId: string; parentId: string; name: string }

type Typed = { body: string; reply: ReplyTarget | null; replyText: string }

const PostView = ({ id }: { id: string }) => {
  const { key, kept } = useUnsavedStash<Typed>(`comment:${id}`)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const postQuery = usePost(id)
  const commentsQuery = usePostComments(id)
  const viewer = useViewerAuthor()
  const { message, show } = useToast()
  const [body, setBody] = useState(kept?.body ?? '')
  const [replyText, setReplyText] = useState(kept?.replyText ?? '')
  const [reply, setReply] = useState<ReplyTarget | null>(kept?.reply ?? null)
  const [leaving, setLeaving] = useState(false)
  const written = !leaving && Boolean(body.trim() || (reply && replyText.trim()))
  const blocker = useUnsavedGuard(key, { body, reply, replyText }, written)
  const leave = <LeaveDialog blocker={blocker} />
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const post = postQuery.data
  const [deleting, setDeleting] = useState(false)
  const [blocking, setBlocking] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [editing, setEditing] = useState(() => (location.state as { edit?: boolean } | null)?.edit === true)
  const [typed, setTyped] = useState('')
  const owns = useOwns(post?.author.id ?? '')
  const [gone] = useState(() => new Set<string>())
  useEffect(
    () => () => {
      for (const postId of gone) {
        queryClient.removeQueries({ queryKey: ['post', postId] })
        queryClient.removeQueries({ queryKey: ['comments', postId] })
      }
    },
    [gone, queryClient],
  )
  const comments = commentsQuery.data?.data ?? []
  const linked = location.hash.slice(1)
  const shownComments = comments.length
  useEffect(() => {
    if (linked && shownComments) document.getElementById(linked)?.scrollIntoView({ block: 'center' })
  }, [linked, shownComments])
  const ready = body.trim().length >= 1 && body.trim().length <= COMMENT_MAX
  const send = useMutation({
    mutationFn: (input: { text: string; parentId?: string }) => postsComment(id, input.text, input.parentId),
    onSuccess: async (_created, input) => {
      if (input.parentId) {
        setReplyText('')
        setReply(null)
      } else setBody('')
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ['comments', id] })
      await queryClient.invalidateQueries({ queryKey: ['post', id] })
      await queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
    onError: (failure, input) => {
      if (!unavailable(failure)) {
        setError(unanswered(failure) ? COMMENT_UNKNOWN : (serverReason(failure) ?? '댓글을 올리지 못했어요. 잠시 후 다시 시도해 주세요.'))
        return
      }
      setError(input.parentId ? REPLY_UNAVAILABLE : COMMENT_UNAVAILABLE)
      if (input.parentId) setReply(null)
      void queryClient.invalidateQueries({ queryKey: ['comments', id] })
      void queryClient.invalidateQueries({ queryKey: ['post', id] })
    },
  })
  const sendOnce = useSingleFlight(send.mutate)
  const startReply = (root: Comment, target: Comment) => {
    setReply({ rootId: root.id, parentId: root.deleted ? target.id : root.id, name: authorLabel(target.author) })
    setReplyText('')
  }
  const leaveDeleted = () => {
    gone.add(id)
    purgePost(queryClient, id)
    setLeaving(true)
  }
  useEffect(() => {
    if (!leaving) return
    if (location.key === 'default') navigate('/social', { replace: true })
    else navigate(-1)
  }, [leaving])
  const afterCommentDeleted = () => {
    setReply(null)
    focusHeading('.post-comments h2')
    for (const queryKey of [['comments', id], ['post', id], ['posts'], ['my-posts'], ['my-commented-posts'], ['notifications']]) void queryClient.invalidateQueries({ queryKey })
  }
  const copyLink = async () => {
    show((await copyText(window.location.href)) ? LINK_COPIED : LINK_FAILED)
  }
  const share = async () => {
    const copied = await sharePage({ url: window.location.href, title: post?.title })
    if (copied !== null) show(copied ? LINK_COPIED : LINK_FAILED)
  }
  if (postQuery.error instanceof ApiError && postQuery.error.status === 404) return (
      <>
        <NotFoundPage kept={[body, replyText, typed].filter((text) => text.trim()).join('\n\n')} />
        {leave}
      </>
    )
  if (readFailed(postQuery))
    return (
      <>
        <LoadFail onRetry={() => void postQuery.refetch()} />
        {leave}
      </>
    )
  if (!post)
    return (
      <main className="page post-page">
        <Skeleton rows={5} />
        {leave}
      </main>
    )
  const category = postCategoryLabel(post.category)
  const items: MenuItem[] = [
    { label: '공유하기', icon: 'share', onSelect: () => void share() },
    { label: '링크 복사', icon: 'link', onSelect: () => void copyLink() },
  ]
  if (!owns && !post.author.employer) items.push({ label: REPORT_COPY.action, onSelect: () => setReporting(true) })
  if (!owns && !post.author.employer) items.push({ label: BLOCK_COPY.action, danger: true, onSelect: () => setBlocking(true) })
  if (owns) items.push({ label: EDIT_COPY.action, icon: 'pencil', onSelect: () => setEditing(true) })
  if (owns) items.push({ label: DELETE_ACTION, icon: 'trash', danger: true, onSelect: () => setDeleting(true) })
  return (
    <main className="page post-page">
      <Link to="/social" className="back b2">
        <Icon name="back" size={18} width={2.2} />
        {SOCIAL_TITLE}
      </Link>
      <article className="post-detail">
        <header className="post-top">
          <AuthorAvatar author={post.author} size={48} />
          <span className="post-who">
            <span className="b1 w7 post-name">
              {authorLabel(post.author)}
              {post.author.employer ? <EmployerBadge /> : null}
            </span>
            <span className="c1 t3">{`${category} · ${relativeTime(post.createdAt)} · 조회 ${compactCount(post.viewCount)}${editedMark(post)}`}</span>
          </span>
          <div className="post-more">
            <button type="button" className="hbtn" aria-label="더 보기" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <Icon name="more" size={22} width={2.4} />
            </button>
            {menuOpen ? (
              <Popover label="글 메뉴" className="post-pop" onClose={() => setMenuOpen(false)}>
                <Menu items={items} onClose={() => setMenuOpen(false)} />
              </Popover>
            ) : null}
          </div>
        </header>
        <HiddenMark item={post} kind="post" />
        <h1 className="h1">{post.title}</h1>
        <p className="b1 t2 post-body">{post.body}</p>
        {post.imageUrls.length > 0 ? (
          <div className="post-images">
            {post.imageUrls.map((url, index) => (
              <img key={url} src={assetUrl(url)} alt={postImageAlt(post.title, index)} loading="lazy" decoding="async" />
            ))}
          </div>
        ) : null}
      </article>
      <section className="post-comments">
        <h2 className="h3">{`댓글 ${commentsQuery.data ? comments.filter((comment) => !comment.deleted).length : post.commentCount}`}</h2>
        {commentsQuery.isLoading ? <Skeleton rows={2} /> : null}
        {commentsQuery.isError && comments.length === 0 ? <ErrorState title={COMMENT_ERROR} onRetry={() => void commentsQuery.refetch()} /> : null}
        {commentsQuery.isSuccess && comments.length === 0 ? <p className="b2 t3">{COMMENT_EMPTY}</p> : null}
        <div className="comment-list">
          {threadComments(comments).map(({ root, replies }) => (
            <div key={root.id}>
              <CommentItem comment={root} active={reply?.rootId === root.id} onReply={() => startReply(root, root)} onDelete={() => postsDeleteComment(id, root.id)} onEdit={(text) => postsEditComment(id, root.id, text)} onType={setTyped} onDeleted={afterCommentDeleted} />
              {replies.map((item) => (
                <CommentItem key={item.id} comment={item} reply onReply={() => startReply(root, item)} onDelete={() => postsDeleteComment(id, item.id)} onEdit={(text) => postsEditComment(id, item.id, text)} onType={setTyped} onDeleted={afterCommentDeleted} />
              ))}
              {reply?.rootId === root.id ? (
                <ReplyRow
                  viewer={viewer}
                  target={reply.name}
                  text={replyText}
                  pending={send.isPending}
                  onChange={setReplyText}
                  onCancel={() => setReply(null)}
                  onSubmit={() => sendOnce({ text: `@${reply.name} ${replyText.trim()}`, parentId: reply.parentId })}
                />
              ) : null}
            </div>
          ))}
        </div>
        <form
          className="comment-pill"
          onSubmit={(event) => {
            event.preventDefault()
            if (ready && !send.isPending) sendOnce({ text: body.trim() })
          }}
        >
          <input className="b1" aria-label="댓글" value={body} maxLength={COMMENT_MAX} placeholder={COMMENT_PLACEHOLDER} onChange={(event) => setBody(event.target.value)} />
          <button type="submit" className={ready ? 'hbtn on' : 'hbtn'} aria-label="보내기" disabled={!ready || send.isPending}>
            <Icon name="arrowUp" size={20} width={2.4} />
          </button>
        </form>
        {error ? <p className="auth-error" role="alert">{error}</p> : null}
      </section>
      {editing && owns ? <ComposerSheet initialCategory={null} post={post} onClose={() => setEditing(false)} onType={setTyped} alsoDirty={written} /> : null}
      {reporting ? <ReportDialog targetType="post" targetId={post.id} onClose={() => setReporting(false)} block={{ label: BLOCK_COPY.action, onSelect: () => setBlocking(true) }} /> : null}
      {blocking ? (
        <BlockDialog
          person={post.author}
          onClose={() => setBlocking(false)}
          onDone={(text) => {
            setBlocking(false)
            show(text)
            void postQuery.refetch().then((result) => result.error instanceof ApiError && result.error.status === 404 && leaveDeleted())
          }}
        />
      ) : null}
      {deleting ? <DeleteDialog kind="post" onDelete={() => postsDelete(id)} onDeleted={leaveDeleted} onClose={() => setDeleting(false)} /> : null}
      <Toast message={message} />
      {leave}
    </main>
  )
}

const PostPage = () => {
  const { id = '' } = useParams()
  return <PostView key={id} id={id} />
}

export default PostPage
