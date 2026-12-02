import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { usePaymentsOpen } from '../../billing'
import { api } from '../../../shared/api/client'
import { loadMock } from '../../../shared/api/mock-loader'
import { isMock, isWebView, pushEnv, send, webViewFrom } from '../../../shared/utils/bridge'
import { MOCK_FIT_DELAY_MS } from '../constants'
import {
  FIT_COMPARING,
  FIT_TITLE,
  fitDetail,
  FIT_PART_LABELS,
  bookmarkFitParts,
  WAITING_FIT_PARTS,
  FIT_LOCK_EXAMPLE,
  FIT_SOON,
  firstDocument,
  fitLockText,
  fitMoreText,
  fitStatus,
  isLowFit,
  mockFitModel,
  runPostingFit,
  type FitCardModel,
  type FitDocument,
  type FitPayload,
} from '../utils/fit-view'

const C = 2 * Math.PI * 27

type Status = ReturnType<typeof fitStatus>

const fitCardSubtitle = (status: Status): string | null => {
  if (status === 'comparing') return FIT_COMPARING
  if (status === 'soon') return FIT_SOON
  return null
}

const loadMockFit = async (): Promise<FitCardModel> => {
  const [{ mockFit }] = await Promise.all([
    loadMock(),
    new Promise((resolve) => setTimeout(resolve, isWebView() ? 0 : MOCK_FIT_DELAY_MS)),
  ])
  const model = mockFitModel(mockFit, pushEnv().plan)
  return pushEnv().fitParts === 3 ? { ...model, parts: bookmarkFitParts(model.parts) } : model
}

const loadDocument = () =>
  isMock()
    ? loadMock().then(({ mockFit }) => ({ id: mockFit.document, title: mockFit.document }))
    : firstDocument({ listDocuments: () => api.documents.list({ kind: 'HUB_PROFILE', limit: 1 }) })

const loadFit = (postingId: string, doc: FitDocument) =>
  isMock()
    ? loadMockFit()
    : runPostingFit(postingId, doc, {
        startFit: (id, documentId) => api.postings.fit(id, documentId),
        readJob: (id) => api.jobs.get<FitPayload>(id),
      })

const FitRow = ({
  label,
  value,
  index,
  example,
}: {
  label: string
  value: number | null
  index: number
  example?: boolean
}) => (
  <div className="frow">
    <span>{label}</span>
    <span className="bar">
      {value !== null ? (
        <i
          className={example ? 'ex' : isLowFit(value) ? 'lo' : undefined}
          style={{ width: `${value * 10}%`, animationDelay: `${0.15 + index * 0.08}s` }}
        />
      ) : null}
    </span>
    <b className={value !== null && !example ? 'num' : 'num t4'}>
      {value !== null && !example ? value.toFixed(1) : '–'}
    </b>
  </div>
)

const Ring = ({ score }: { score: number }) => (
  <div className="ring">
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="27" className="track" />
      <circle
        cx="32"
        cy="32"
        r="27"
        className="value"
        strokeDasharray={`${(score / 10) * C} ${C}`}
      />
    </svg>
    <span className="num">{score.toFixed(1)}</span>
  </div>
)

const Chevron = ({ open }: { open: boolean }) => (
  <svg className="ic fit-chev" viewBox="0 0 24 24" aria-hidden="true">
    <path d={open ? 'm6 14.5 6-6 6 6' : 'm6 9.5 6 6 6-6'} />
  </svg>
)

const FitTotal = ({ score }: { score: number }) => (
  <span className="num fit-total">{score.toFixed(1)}</span>
)

const ThinFit = ({ status, fit }: { status: Status; fit: FitCardModel | null | undefined }) => {
  const paymentsOpen = usePaymentsOpen()
  return (
    <div className="fit-thin" aria-busy={status === 'comparing'}>
      <span className="fit-title">
        <span className="b2 w6">{FIT_TITLE}</span>
        <span className={status === 'comparing' ? 'c1 t3 shim shim-ac' : 'c1 t3'}>
          {fitCardSubtitle(status) ?? fitMoreText(paymentsOpen)}
        </span>
      </span>
      {status === 'comparing' ? (
        <span className="glyph" />
      ) : fit ? (
        <FitTotal score={fit.score} />
      ) : (
        <span className="num fit-total t4">–</span>
      )}
    </div>
  )
}

const MorePill = ({ text }: { text: string }) => (
  <span className="fit-lock-pill">
    <span className="c1 w7">
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 10.5V8a5 5 0 0 1 10 0v2.5M5.5 10.5h13v10h-13Z" />
      </svg>
      {text}
    </span>
  </span>
)

const OpenFit = ({ fit }: { fit: FitCardModel }) => {
  const [open, setOpen] = useState(true)
  const paymentsOpen = usePaymentsOpen()
  const score = fit.score.toFixed(1)
  if (!open)
    return (
      <button
        type="button"
        className="fit-thin fit-closed"
        aria-expanded={false}
        aria-label={`${FIT_TITLE} ${score} · 펼치기`}
        onClick={() => setOpen(true)}
      >
        <span className="b2 w6 fit-title">{FIT_TITLE}</span>
        <FitTotal score={fit.score} />
        <Chevron open={false} />
      </button>
    )
  const detail = fitDetail(fit)
  return (
    <div className="fit">
      <button
        type="button"
        className="fit-head"
        aria-expanded
        aria-label={`${FIT_TITLE} ${score} · 접기`}
        onClick={() => setOpen(false)}
      >
        <Ring score={fit.score} />
        <span className="fit-title">
          <span className="c1 t3 w7">{FIT_TITLE}</span>
        </span>
        <Chevron open />
      </button>
      {detail.parts.map(({ label, value }, i) => (
        <FitRow key={label} label={label} value={value} index={i} />
      ))}
      {detail.more ? <MorePill text={fitMoreText(paymentsOpen)} /> : null}
      {detail.weakness ? (
        <span className="c1 t2 weak">
          <span className="bang">!</span>
          {detail.weakness}
        </span>
      ) : null}
    </div>
  )
}

const BookmarkFit = ({
  postingId,
  status,
  fit,
}: {
  postingId: string
  status: Status
  fit: FitCardModel | null | undefined
}) => {
  const paymentsOpen = usePaymentsOpen()
  const subtitle = fitCardSubtitle(status)
  const tappable = status === 'ready' || status === 'locked'
  const Root = tappable ? 'button' : 'div'
  return (
    <Root
      {...(tappable
        ? {
            type: 'button' as const,
            onClick: () =>
              send({ type: 'open', path: `/chat?postingId=${encodeURIComponent(postingId)}` }),
          }
        : {})}
      className="fit"
      aria-busy={status === 'comparing'}
    >
      <div className="fit-head">
        {fit ? (
          <Ring score={fit.score} />
        ) : (
          <span className="ring ring-empty">
            {status === 'comparing' ? (
              <span className="glyph" />
            ) : (
              <span className="num t4">–</span>
            )}
          </span>
        )}
        <span className="fit-title">
          <span className="c1 t3 w7">{FIT_TITLE}</span>
          {subtitle ? (
            <span className={status === 'comparing' ? 'h3 shim shim-ac' : 'h3'}>{subtitle}</span>
          ) : null}
        </span>
        {tappable ? (
          <svg className="ic fit-chev" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
          </svg>
        ) : null}
      </div>
      {status === 'locked' ? (
        <div className="fit-lock">
          <div className="fit-lock-rows" aria-hidden="true">
            {FIT_PART_LABELS.map((label, i) => (
              <FitRow
                key={label}
                label={label}
                value={FIT_LOCK_EXAMPLE[i] ?? null}
                index={i}
                example
              />
            ))}
          </div>
          <MorePill text={fitLockText(paymentsOpen)} />
        </div>
      ) : (
        <>
          {(fit ? bookmarkFitParts(fit.parts) : WAITING_FIT_PARTS).map(({ label, value }, i) => (
            <FitRow key={label} label={label} value={value} index={i} />
          ))}
          {fit?.weakness ? (
            <span className="c1 t2 weak">
              <span className="bang">!</span>
              {fit.weakness}
            </span>
          ) : null}
        </>
      )}
    </Root>
  )
}

const FitCard = ({ postingId }: { postingId: string }) => {
  const mock = isMock()
  const documentQuery = useQuery({
    queryKey: ['fit-document', mock],
    queryFn: loadDocument,
    staleTime: Infinity,
  })
  const doc = documentQuery.data
  const fitQuery = useQuery({
    queryKey: ['fit', postingId, doc?.id, mock],
    queryFn: () => loadFit(postingId, doc!),
    enabled: !!doc,
    staleTime: Infinity,
  })
  const fit = fitQuery.data
  const status = fitStatus({
    documentPending: documentQuery.isPending,
    document: doc,
    fitPending: fitQuery.isPending,
    fit,
  })
  if (webViewFrom() === 'bookmark')
    return <BookmarkFit postingId={postingId} status={status} fit={fit} />
  return status === 'ready' && fit ? <OpenFit fit={fit} /> : <ThinFit status={status} fit={fit} />
}

export default FitCard
