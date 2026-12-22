import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useEmployerConversations } from '../api/hooks'
import Icon from '../../../shared/ui/icon'
import { CHAT_LIST_LABEL, usedText } from '../utils/chat-copy'
import ChatSide from './chat-side'
import UsageMeter from './usage-meter'
import { useChatUsage } from '../hooks'
import { CHAT_NEW } from '../constants'

type ChatAppProps = {
  screen: 'list' | 'new' | 'thread'
  activeId?: string
  title?: string
  dock?: ReactNode
  announce?: string
  admin?: boolean
  children: ReactNode
}

const ChatApp = ({ screen, activeId, title, dock, announce, admin = false, children }: ChatAppProps) => {
  const conversations = useEmployerConversations()
  const usage = useChatUsage()
  const navigate = useNavigate()
  const onDeleted = (id: string) => {
    if (id === activeId) navigate('/employer/chat/new')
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
        onDeleted={onDeleted}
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
    </main>
  )
}

export default ChatApp
