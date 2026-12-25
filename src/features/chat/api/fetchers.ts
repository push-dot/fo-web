import {
  conversationsList as fetchConversations,
  conversationsMessages as fetchMessages,
  conversationsTurns as fetchTurns,
  conversationsAttach,
  conversationsCancel,
  conversationsCreateEmployer,
  conversationsDelete,
  conversationsFollow,
  conversationsResolveApproval,
  conversationsStream,
} from '../../../shared/api/operations'
import type { TurnDeps } from '../utils/chat-turn'
import { everyPage } from '../../../shared/utils/every-page'

export const conversationsAll = () => everyPage((page) => fetchConversations({ audience: 'EMPLOYER', ...page }))

export const conversationsMessages = (...args: Parameters<typeof fetchMessages>) =>
  fetchMessages(...args)

export const conversationsTurns = (...args: Parameters<typeof fetchTurns>) => fetchTurns(...args)

export { conversationsAttach, conversationsCreateEmployer, conversationsDelete }

export const chatTurnDeps: TurnDeps = {
  stream: conversationsStream,
  follow: conversationsFollow,
  resolve: conversationsResolveApproval,
  cancel: conversationsCancel,
}
