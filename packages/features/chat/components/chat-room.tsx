import { ApiError, isConsentRequired } from '../api'
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useApplicantsByPosting } from '../../applications'
import { creditState, useCompanyBilling, usePaymentsOpen } from '@web/features/billing'
import { useEmployerPlan, useMyCompany, VERIFY_LINK } from '../../company'
import { useAiNotice, useEmployerConversations, useEmployerMessages, useEmployerTurns, useAccessMode } from '../api/hooks'
import { useMyPostings } from '../../postings'
import { quietFailure, applicationTrail, threadItems, type LiveTurn } from '../utils/chat-thread'
import { chatRouteState } from '../utils/chat-gate'
import { applicantPostings, chatPeople } from '../utils/chat-people'
import { EMPTY_TURN, turnRunning, waitingSurface } from '../utils/chat-turn'
import { routeSurfaceAction } from '../utils/surface-action'
import { useChatSession, type Outgoing, ChatActionsContext } from '../hooks'
import { requestAiNotice } from '@web/core/utils/ai-notice-store'
import { aiTransferAllowed } from '../utils/ai-transfer'
import { createSurfaceHost, type SurfaceAction } from '@web/ui/a2ui'
import type { ChatIntent } from '../utils/employer-chat'
import { pdfLocked } from '../utils/plan-lock'
import { PLAN_NAME } from '@web/features/billing'
import Toast, { useToast } from '@web/ui/toast'
import { pdfProblem } from '../utils/pdf-problem'
import LoadFail from '@web/ui/load-fail'
import type { ChatActions, ChatPerson } from '../types'
import AiNotice from './ai-notice'
import ChatSay from './chat-say'
import ChatApp from './chat-app'
import ChatComposer from './chat-composer'
import { APPROVAL_NEEDED, CHOICE_NEEDED, COPIED, QUESTIONS_COPY_FAILED, DRAFT_REDO_ASK, PDF_NOTE, RETRY_SAVE_ASK } from '../utils/chat-copy'
import ChatLimitCard from './chat-limit-card'
import ChatLock from './chat-lock'
import ChatStarter from './chat-starter'
import ChatThreadList from './chat-thread-list'
import { CHAT_PEOPLE_FAILED, CHAT_PEOPLE_RETRY, AI_NOTICE_TITLE, APPROVAL_FAILURE, CHAT_BUSY, CHAT_FAILED, CHAT_GONE, CHAT_LOADING, CHAT_WRITING, PDF_LOCK, stopFailedText, streamErrorText } from '../constants'

const ChatRoomBody = ({ id, screen }: { id?: string; screen: 'list' | 'new' | 'thread' }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const route = useRef<(action: SurfaceAction) => void>(() => undefined)
  const [surfaces] = useState(() => createSurfaceHost((action) => route.current(action)))
  const routed = chatRouteState(location.state)
  useEffect(() => {
    if ((location.state as { typing?: boolean } | null)?.typing) document.getElementById('chat-input')?.focus()
  }, [])
  const { plan, settled } = useEmployerPlan()
  const admin = useMyCompany().data?.role === 'ADMIN'
  const payable = usePaymentsOpen()
  const billing = useCompanyBilling().data
  const mode = useAccessMode()
  const [intent, setIntent] = useState<ChatIntent>(routed.intent)
  const [text, setText] = useState(routed.text ?? '')
  const [applicationId, setApplicationId] = useState(routed.applicationId ?? '')
  const [file, setFile] = useState<File | null>(null)
  const conversations = useEmployerConversations()
  const messages = useEmployerMessages(id)
  const turns = useEmployerTurns(id)
  const storedMessages = messages.data?.pages.flatMap((page) => page.data) ?? []
  const storedTurns = turns.data?.pages.flatMap((page) => page.data) ?? []
  const running = storedTurns.find(turnRunning)
  useEffect(() => {
    const gone = messages.error instanceof ApiError && messages.error.status === 404
    if (messages.isError && !gone && Math.max(conversations.dataUpdatedAt, turns.dataUpdatedAt) > messages.errorUpdatedAt) void messages.refetch()
    if (conversations.isError && Math.max(messages.dataUpdatedAt, turns.dataUpdatedAt) > conversations.errorUpdatedAt) void conversations.refetch()
  }, [conversations.dataUpdatedAt, messages.dataUpdatedAt, turns.dataUpdatedAt])
  const postings = useMyPostings()
  const peoplePostings = applicantPostings(postings.data?.data ?? [], routed.postingId)
  const applicants = useApplicantsByPosting(peoplePostings.map((item) => item.id))
  const people: ChatPerson[] = chatPeople(peoplePostings, applicants.lists)
  const peopleFailed = postings.isError || applicants.failed
  const retryPeople = () => {
    if (postings.isError) void postings.refetch()
    applicants.retry()
  }
  const session = useChatSession({
    id,
    people,
    accessMode: mode.accessMode,
    messages: storedMessages,
    running,
    composer: { setText, setFile, setApplicationId },
    copy: {
      busy: CHAT_BUSY,
      approvalNeeded: APPROVAL_NEEDED,
      choiceNeeded: CHOICE_NEEDED,
      pollNotice: streamErrorText(new ApiError('internal error', 'INTERNAL', 0), payable),
      streamError: (error) => {
        if (!isConsentRequired(error)) return streamErrorText(error, payable)
        requestAiNotice()
        return AI_NOTICE_TITLE
      },
      stopFailed: stopFailedText,
    },
    surfaces,
  })
  const { store, shell, sending, gate } = session

  const hasTurn = useSyncExternalStore(store.subscribe, store.has)
  const liveSurface = useSyncExternalStore(store.subscribe, store.surfaceId)
  const live: LiveTurn | null = shell && { ...shell, turn: hasTurn ? EMPTY_TURN : null }
  const items = quietFailure(threadItems(storedMessages, storedTurns, live), Boolean(session.alert))
  const trail = applicationTrail(items)
  const lastItem = items.at(-1)
  const waiting =
    lastItem?.kind === 'turn'
      ? lastItem.live
        ? liveSurface
        : waitingSurface(lastItem.turn)?.surfaceId
      : undefined
  const awaiting = useSyncExternalStore(surfaces.subscribe, () =>
    waiting ? surfaces.read(waiting, 'open') === true : false,
  )
  const thread = conversations.data?.data.find((item) => item.id === id)
  const title = thread?.title
  const posting = postings.data?.data.find((item) => item.id === thread?.postingId)
  const pdfDisabled = !settled || pdfLocked(plan)
  const planName = plan ? PLAN_NAME[plan] : null

  const current = useRef({ sending, intent, applicationId, last: trail.last, toast })
  useEffect(() => {
    current.current = { sending, intent, applicationId, last: trail.last, toast }
  })
  useEffect(() => {
    if (!routed.text) return
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: { intent: routed.intent, postingId: routed.postingId, applicationId: routed.applicationId },
    })
  })
  const { send, answer, stop } = session
  const closes = waiting && awaiting ? waiting : undefined
  useEffect(() => {
    route.current = (action) =>
      routeSurfaceAction(action, {
        waiting,
        answer: (surfaceId, body) => {
          document.getElementById('chat-input')?.focus()
          answer(surfaceId, body)
        },
        openPosting: (postingId) => navigate(`/postings/${postingId}`),
        openPlan: () => navigate('/employer/plans'),
        change: () => document.getElementById('chat-input')?.focus(),
        result: {
          retry_save: () => send({ text: RETRY_SAVE_ASK, intent: current.current.intent, applicationId: '', file: null }),
        },
      })
  })
  const actions: ChatActions = {
    busy: sending,
    surfaces,
    waiting,
    people,
    posting: posting && { id: posting.id, title: posting.title },
    send: (value, nextIntent) => {
      const now = current.current
      if (now.sending) return
      if (nextIntent) setIntent(nextIntent)
      send({
        text: value,
        intent: nextIntent ?? now.intent,
        applicationId: now.applicationId || now.last || '',
        file: null,
        closes,
      })
    },
    focus: () => document.getElementById('chat-input')?.focus(),
    redraft: () => send({ text: DRAFT_REDO_ASK, intent: 'posting', applicationId: '', file: null }),
    copied: (done) => current.current.toast.show(done ? COPIED : QUESTIONS_COPY_FAILED, done ? undefined : { tone: 'err' }),
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = text.trim()
    if (!value || sending) return
    setText('')
    send({ text: value, intent, applicationId, file, closes } satisfies Outgoing)
  }

  const composer = (
    <ChatComposer
      text={text}
      sending={sending}
      awaiting={awaiting}
      applicationId={applicationId}
      people={people}
      file={file}
      pdfLocked={pdfDisabled}
      accessMode={mode.accessMode}
      onAccessMode={mode.pick}
      onText={setText}
      onApplication={setApplicationId}
      onFile={(next) => {
        const problem = next && pdfProblem(next)
        if (problem) toast.show(problem, { tone: 'err' })
        else setFile(next)
      }}
      onStop={stop}
      onSubmit={submit}
    />
  )
  const dock =
    gate === 'credits' ? (
      <ChatLimitCard ultra={plan === 'ULTRA'} admin={admin} payable={payable} credits={creditState(billing)} refillsAt={billing?.creditsRefillAt} />
    ) : (
      composer
    )
  const loadingThread = id && !live && !messages.data
  const loadOlder = () => {
    if (messages.isFetchingNextPage || turns.isFetchingNextPage) return
    if (messages.hasNextPage) void messages.fetchNextPage()
    if (turns.hasNextPage) void turns.fetchNextPage()
  }
  const notes = (
    <>
      {id && file && items.length === 0 ? <ChatSay text={PDF_NOTE} soft /> : null}
      {gate === 'interview' ? <ChatLock plan={planName} /> : null}
      {gate === 'pdf' ? <p className="c1 t3">{PDF_LOCK}</p> : null}
      {gate === 'verify' ? (
        <Link className="text-link" to="/employer/verify">
          {VERIFY_LINK}
        </Link>
      ) : null}
      {peopleFailed ? (
        <p className="b2" role="alert">
          {CHAT_PEOPLE_FAILED}{' '}
          <button type="button" className="text-link" onClick={retryPeople}>
            {CHAT_PEOPLE_RETRY}
          </button>
        </p>
      ) : null}
      {session.answerFailure ? (
        <p className="b2" role="alert">
          {APPROVAL_FAILURE[session.answerFailure]}
        </p>
      ) : null}
      {session.alert && !(session.alert === CHAT_GONE && messages.isError) ? (
        <p className="b2" role="alert">
          {session.alert}
        </p>
      ) : null}
    </>
  )
  const start = !id && items.length === 0
  return (
    <ChatActionsContext.Provider value={actions}>
      <ChatApp
        screen={screen}
        activeId={id}
        title={id ? title : undefined}
        dock={dock}
        announce={session.announce || (session.sending ? CHAT_WRITING : '')}
      >
        {start ? (
          <div className="chat-col">
            {file ? (
              <ChatSay text={PDF_NOTE} soft />
            ) : (
              <ChatStarter
                applicant={(people.find((person) => person.applicationId === applicationId) ?? people[0])?.name}
                onPick={(card) => {
                  setIntent(card.intent)
                  setText(card.example)
                  actions.focus()
                }}
              />
            )}
            {notes}
          </div>
        ) : (
          <ChatThreadList
            items={items}
            before={trail.before}
            store={store}
            listKey={id}
            pin={session.sent}
            onStartReached={loadOlder}
            header={
              id && messages.isError ? (
                <p className="b1" role="alert">
                  {messages.error instanceof ApiError && messages.error.status === 404 ? CHAT_GONE : CHAT_FAILED}
                </p>
              ) : loadingThread ? (
                <p className="b2 t3">{CHAT_LOADING}</p>
              ) : null
            }
            footer={notes}
          />
        )}
      </ChatApp>
      <Toast message={toast.message} tone={toast.tone} />
    </ChatActionsContext.Provider>
  )
}

const ChatRoom = ({ id, screen }: { id?: string; screen: 'list' | 'new' | 'thread' }) => {
  const { consent, confirm } = useAiNotice()
  const allowed = aiTransferAllowed(consent.data)
  const agreed = useRef(false)
  useEffect(() => {
    if (allowed && agreed.current) document.getElementById('chat-input')?.focus()
  }, [allowed])
  if (allowed) return <ChatRoomBody id={id} screen={screen} />
  if (consent.data) {
    return (
      <ChatApp screen={screen}>
        <AiNotice pending={confirm.isPending} failed={confirm.isError} onConfirm={() => {
          agreed.current = true
          confirm.mutate()
        }} />
      </ChatApp>
    )
  }
  if (consent.isError) {
    return (
      <ChatApp screen={screen}>
        <LoadFail onRetry={() => void consent.refetch()} />
      </ChatApp>
    )
  }
  return (
    <ChatApp screen={screen}>
      <p className="b2 t3">{CHAT_LOADING}</p>
    </ChatApp>
  )
}

export default ChatRoom
