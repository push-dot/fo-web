import ChatMarkdown from './chat-markdown'

const ChatSay = ({ text, soft, live }: { text: string; soft?: boolean; live?: boolean }) => (
  <div className="chat-say">
    <span className="ai-dot ac" aria-hidden="true" />
    <div className={soft ? 'b1 t2 chat-md' : 'b1 chat-md'}>
      <ChatMarkdown text={text} live={live} />
    </div>
  </div>
)

export default ChatSay
