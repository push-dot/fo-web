import { ApiError } from '@push/api-client'
import {
  postsDelete as postsDeleteOp,
  postsDeleteComment as postsDeleteCommentOp,
  mePosts as fetchMyPosts,
  postsComments as fetchComments,
  postsGet as fetchPost,
  postsList as fetchPosts,
  postsComment as postsCommentOp,
  uploadsImage as uploadsImageOp,
  postsCreate as postsCreateOp,
  postsEdit as postsEditOp,
  postsEditComment as postsEditCommentOp,
} from '../../../shared/api/operations'

export const postsGet = (...args: Parameters<typeof fetchPost>) => fetchPost(...args)

export const postsList = (...args: Parameters<typeof fetchPosts>) => fetchPosts(...args)

export const postsComments = (...args: Parameters<typeof fetchComments>) => fetchComments(...args)

export const mePosts = (...args: Parameters<typeof fetchMyPosts>) => fetchMyPosts(...args)

export const postsComment = (...args: Parameters<typeof postsCommentOp>) => postsCommentOp(...args)

export const uploadsImage = (...args: Parameters<typeof uploadsImageOp>) => uploadsImageOp(...args)

export const postsCreate = (...args: Parameters<typeof postsCreateOp>) => postsCreateOp(...args)

const goneIsDeleted = (error: unknown) => {
  if (error instanceof ApiError && error.status === 404) return
  throw error
}

export const postsDelete = (id: string) => postsDeleteOp(id).catch(goneIsDeleted)

export const postsDeleteComment = (id: string, commentId: string) => postsDeleteCommentOp(id, commentId).catch(goneIsDeleted)

export const postsEdit = (...args: Parameters<typeof postsEditOp>) => postsEditOp(...args)

export const postsEditComment = (...args: Parameters<typeof postsEditCommentOp>) => postsEditCommentOp(...args)
