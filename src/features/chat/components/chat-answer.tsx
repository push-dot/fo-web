import { Fragment, type ReactNode } from 'react'
import { answerParts, splitLead, startsWithHeading } from '../utils/answer-text'
import ChatDraftCard from './chat-draft-card'
import ChatMarkdown from './chat-markdown'
import ChatQuestions from './chat-questions'
import ChatSay from './chat-say'

type ChatAnswerProps = { text: string; live: boolean; after: 'start' | 'plan'; insert?: ReactNode }

const ChatAnswer = ({ text, live, after, insert }: ChatAnswerProps) => {
  const noted = after === 'plan' && !startsWithHeading(text)
  const parts = insert || noted ? splitLead(answerParts(text)) : answerParts(text)
  return (
    <>
      {parts.map((part, index) => {
        const last = index === parts.length - 1
        const body =
          part.kind === 'questions' ? (
            <ChatQuestions items={part.items} caret={live && last} />
          ) : part.kind === 'draft' ? (
            <ChatDraftCard draft={part.draft} />
          ) : noted && index === 0 ? (
            <div className="c1 t3 chat-note chat-md">
              <ChatMarkdown text={part.text} live={live && last} />
            </div>
          ) : (
            <ChatSay text={part.text} soft={Boolean(insert) && index > 0} live={live && last} />
          )
        return (
          <Fragment key={index}>
            {body}
            {index === 0 ? insert : null}
          </Fragment>
        )
      })}
      {parts.length === 0 ? insert : null}
    </>
  )
}

export default ChatAnswer
