import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ConversationListItem } from '@push/api-client'

import { useDeleteConversation, useEmployerConversations } from '../api/hooks'
import { useMyCompany } from '../../company'
import Icon from '../../../shared/ui/icon'
import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import { CHAT_LIST_LABEL, usedText } from '../utils/chat-copy'
import { conversationBusy } from '../utils/chat-list-mark'
import ChatRename from './chat-rename'
import ChatSide from './chat-side'
import UsageMeter from './usage-meter'
import { useChatUsage } from '../hooks'
import { CHAT_DELETE_BODY, CHAT_DELETE_CONFIRM, CHAT_DELETE_TITLE, CHAT_NEW, chatDeleteError } from '../constants'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'

type ChatAppProps = {
  screen: 'list' | 'new' | 'thread'
  activeId?: string
  title?: string
  dock?: ReactNode
  announce?: string
  children: ReactNode
}

const ChatApp = ({ screen, activeId, title, dock, announce, children }: ChatAppProps) => {
  const conversations = useEmployerConversations()
  const usage = useChatUsage()
  const admin = useMyCompany().data?.role === 'ADMIN'
  const navigate = useNavigate()
  const remove = useDeleteConversation()
  const [pending, setPending] = useState<{ id: string; title: string } | null>(null)
  const [renaming, setRenaming] = useState<ConversationListItem | null>(null)
  const renamed = conversations.data?.data.find((conversation) => conversation.id === renaming?.id) ?? renaming
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const pendingConversation = pending
    ? conversations.data?.data.find((conversation) => conversation.id === pending.id)
    : undefined
  const removeOnce = useSingleFlight<string, Parameters<typeof remove.mutate>[1] & object>(remove.mutate)
  const deleteBusy = remove.isPending || (pendingConversation ? conversationBusy(pendingConversation) : false)

  const requestDelete = (conversation: ConversationListItem) => {
    setDeleteError(null)
    setPending({ id: conversation.id, title: conversation.title })
  }

  const closeDelete = () => {
    setPending(null)
    setDeleteError(null)
    remove.reset()
  }

  const confirmDelete = () => {
    if (!pending) return
    const id = pending.id
    setDeleteError(null)
    removeOnce(id, {
      onSuccess: () => {
        setPending(null)
        setDeleteError(null)
        if (id === activeId) navigate('/employer/chat/new')
      },
      onError: (caught) => setDeleteError(chatDeleteError(caught)),
    })
  }

  return (
    <main className={`chat-app-main ${screen}`}>
      <ChatSide
        conversations={conversations.data?.data ?? []}
        activeId={activeId}
        loading={!conversations.data && !conversations.isError}
        failed={conversations.isError}
        usage={usage}
        admin={admin}
        onDelete={requestDelete}
        onRename={setRenaming}
      />
      <section className="chat-thread">
        <div className="chat-top">
          <Link className="hbtn" to="/employer/chat" aria-label={CHAT_LIST_LABEL}>
            <Icon name="menu" size={20} width={2.2} />
          </Link>
          <span className="chat-top-title">
            <span className="b2 w7 cap">{title || CHAT_NEW}</span>
            {usage ? (
              <span className="c2 t3 chat-top-usage">
                <UsageMeter usage={usage} className="chat-top-meter" />
                <span className="cap">{`${usage.plan} · ${usedText(usage.percent)}`}</span>
              </span>
            ) : null}
          </span>
          <Link className="btn sec sm chat-top-new" to="/employer/chat/new">
            <Icon name="plus" size={20} width={2.4} />
            {CHAT_NEW}
          </Link>
        </div>
        <div className="chat-scroll">{children}</div>
        <p className="sr-only" role="status">
          {announce}
        </p>
        {dock ? <div className="chat-dock">{dock}</div> : null}
      </section>
      {renamed ? <ChatRename id={renamed.id} title={renamed.title} revision={renamed.revision} onClose={() => setRenaming(null)} /> : null}
      {pending ? (
        <ConfirmDialog
          title={CHAT_DELETE_TITLE}
          body={
            <div>
              <p className="w7">{pending.title || CHAT_NEW}</p>
              <p>{CHAT_DELETE_BODY}</p>
              {deleteError ? (
                <p className="red" role="alert">
                  {deleteError}
                </p>
              ) : null}
            </div>
          }
          confirmLabel={CHAT_DELETE_CONFIRM}
          danger
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onClose={closeDelete}
        />
      ) : null}
    </main>
  )
}

export default ChatApp