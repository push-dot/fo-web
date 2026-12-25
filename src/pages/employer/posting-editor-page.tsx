import type { CreatePostingInput, EmploymentType, JobCategory, PostingDetail } from '@push/api-client'
import { EMPLOYMENT_TYPES, JOB_CATEGORIES, BulletField, CAREER_RANGES, POSTING_CLOSE, careerRangeOf, stripBullets, withBullets, bulletProblem, SkillEditor, afterPostingClose, afterPostingSave, editorFailure, mergeEdits, editorMergedBoth, EDITOR_MERGED, EDITOR_FAILED, postingsClose, postingsCreate, postingsUpdate, uploadsImage, conditionsFromText, draftFields, draftOverlay, useEmployerPosting, isPostingGone, PostingGone, STATUS_CLOSED } from '../../features/postings'
import { isDeadlinePassed } from '../../shared/utils/format'
import { brandColor } from '@push/shared'
import { IMAGE_MAX_BYTES, IMAGE_TOO_LARGE } from '../../shared/utils/image-limit'
import { ApiError } from '../../features/postings'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { assetUrl } from '../../shared/api/client'
import { useSession } from '../../shared/auth/use-session'
import Icon from '../../shared/ui/icon'
import UploadNote from '../../shared/ui/upload-note'
import ConfirmDialog from '../../shared/ui/confirm-dialog'
import ErrorState from '../../shared/ui/error-state'
import { CLOSE_POSTING, CLOSED_STATE, COMPANY_NAME_NOTE, DRAFT_CONFIRM_BODY, DRAFT_CONFIRM_TITLE, EDITOR_LOADING, EDITOR_TITLE, LABEL_CAREER, LABEL_COMPANY, LABEL_DEADLINE, DEADLINE_PAST, LABEL_DESCRIPTION, LABEL_EMPLOYMENT_TYPE, LABEL_IMAGE, LABEL_JOB_CATEGORY, LABEL_LOCATION, LABEL_PREFERRED, LABEL_REQUIREMENTS, LABEL_SKILLS, LABEL_TITLE, AI_DRAFT_NOTE, AI_POLISH, IMAGE_CHANGE, IMAGE_FAILED, NEW_POSTING, POSTING_CLOSE_BODY, POSTING_CLOSE_TITLE, POSTINGS_FAILED, PREVIEW_POSTING, SAVE_DRAFT, SAVE_POSTING, polishAsk, POSTING_CLOSE_FAILED } from './constants'
import { useMyCompany } from '../../features/company'
import { useSingleFlight } from '../../shared/utils/use-single-flight'
import { UNSAVED_RESTORED } from '../../shared/ui/constants'
import LeaveDialog from '../../shared/ui/leave-dialog'
import { LEAVE_STATE, useUnsavedGuard, useUnsavedStash } from '../../shared/utils/use-unsaved'

type EditorForm = {
  title: string
  description: string
  requirements: string
  preferred: string
  workConditions: string
  jobCategory: JobCategory
  careerMin: number
  careerMax: number | null
  location: string
  employmentType: EmploymentType
  deadline: string
  skills: string[]
  imageKey: string | null
  imageUrl: string | null
}

const emptyForm = (): EditorForm => ({
  title: '',
  description: '',
  requirements: '',
  preferred: '',
  workConditions: '',
  jobCategory: 'dev',
  careerMin: 0,
  careerMax: null,
  location: '',
  employmentType: 'full_time',
  deadline: '',
  skills: [],
  imageKey: null,
  imageUrl: null,
})

const seededForm = (fields: ReturnType<typeof draftFields>) => ({
  ...fields,
  description: withBullets(fields.description),
  requirements: withBullets(fields.requirements),
  preferred: withBullets(fields.preferred),
})

const formFromDetail = (posting: PostingDetail): EditorForm => ({
  ...emptyForm(),
  ...seededForm(
    draftFields({
      title: posting.title,
      description: posting.description,
      requirements: posting.requirements,
      preferred: posting.preferred,
    }),
  ),
  workConditions: '',
  jobCategory: posting.jobCategory,
  careerMin: posting.careerMin,
  careerMax: posting.careerMax,
  location: posting.location,
  employmentType: posting.employmentType,
  deadline: posting.deadline ?? '',
  skills: posting.skills,
  imageUrl: posting.imageUrl,
})

const toInput = (form: EditorForm, create: boolean): CreatePostingInput => ({
  title: form.title.trim(),
  description: stripBullets(form.description).join('\n'),
  requirements: stripBullets(form.requirements),
  preferred: stripBullets(form.preferred),
  ...(create && form.workConditions.trim() ? { workConditions: conditionsFromText(form.workConditions) } : {}),
  jobCategory: form.jobCategory,
  careerMin: form.careerMin,
  careerMax: form.careerMax,
  location: form.location.trim(),
  employmentType: form.employmentType,
  deadline: form.deadline || null,
  skills: form.skills,
  ...(form.imageKey ? { imageKey: form.imageKey } : {}),
})

const koreaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

const refusesDeadline = (error: unknown) => error instanceof ApiError && error.status === 422 && error.details?.field === 'deadline'

const PostingEditorPage = () => {
  const imageNoteId = useId()
  const errorRef = useRef<HTMLParagraphElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const barImageRef = useRef<HTMLInputElement>(null)
  const barNoteId = useId()
  const session = useSession()
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const seeded =
    !id && location.state && typeof location.state === 'object'
      ? seededForm(draftFields(location.state as Record<string, unknown>))
      : null
  const { key, kept } = useUnsavedStash<EditorForm & { base?: EditorForm }>(`posting:${id ?? 'new'}`)
  const [{ base: keptBase, ...keptForm }] = useState<Partial<EditorForm> & { base?: EditorForm }>(() => kept ?? {})
  const [baseline, setBaseline] = useState<EditorForm>(emptyForm)
  const [form, setForm] = useState<EditorForm>({ ...emptyForm(), ...(seeded ?? {}), ...(id ? {} : keptForm) })
  const [readyFor, setReadyFor] = useState<string | null>(id ? null : 'new')
  const [closedAt, setClosedAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deadlineRefused, setDeadlineRefused] = useState(false)
  const deadlineRef = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'draft' | 'close' | null>(null)
  const [drafted, setDrafted] = useState(false)
  const revisionRef = useRef(0)
  const formRef = useRef(form)
  useEffect(() => {
    formRef.current = form
  })
  const queryClient = useQueryClient()
  const company = useMyCompany({ enabled: Boolean(session?.user.companyId) })
  const detail = useEmployerPosting(id)
  useEffect(() => {
    if (!id || !detail.data || detail.data.id !== id || readyFor === id) return
    const overlay = draftOverlay(location.state)
    const saved = formFromDetail(detail.data)
    setBaseline(saved)
    const theirs = { ...saved, ...overlay }
    if (keptBase) {
      const { merged, both } = mergeEdits(keptBase, { ...keptBase, ...keptForm }, theirs)
      setForm(merged)
      if (both.length) setError(editorMergedBoth(both))
    } else setForm({ ...theirs, ...keptForm })
    revisionRef.current = detail.data.revision ?? 0
    setClosedAt(detail.data.closedAt ?? null)
    setReadyFor(id)
    if (Object.keys(overlay).length === 0) return
    setDrafted(true)
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [detail.data, id, keptBase, keptForm, location.pathname, location.search, location.state, navigate, readyFor])
  const takeColleagueChanges = async () => {
    const fresh = await detail.refetch()
    if (fresh.isError || !fresh.data) {
      setError(EDITOR_FAILED)
      return
    }
    const theirs = formFromDetail(fresh.data)
    const { merged, both } = mergeEdits(baseline, formRef.current, theirs)
    setBaseline(theirs)
    setForm(merged)
    revisionRef.current = fresh.data.revision ?? 0
    setClosedAt(fresh.data.closedAt ?? null)
    setError(both.length ? editorMergedBoth(both) : EDITOR_MERGED)
  }
  const failed = async (error: unknown, fallback?: string) => {
    if (refusesDeadline(error)) return setDeadlineRefused(true)
    if (id && error instanceof ApiError && error.code === 'REVISION_CONFLICT') return takeColleagueChanges()
    setError(editorFailure(error, fallback))
  }
  const save = useMutation({
    mutationFn: (status: 'OPEN' | 'DRAFT') => {
      const body = toInput(formRef.current, !id)
      const withStatus = closedAt ? body : { ...body, status }
      return id ? postingsUpdate(id, { ...withStatus, expectedRevision: revisionRef.current }) : postingsCreate(withStatus)
    },
    onSuccess: async () => {
      await afterPostingSave(queryClient, id)
      navigate('/employer/postings', { state: LEAVE_STATE })
    },
    onError: (error) => failed(error),
  })
  const close = useMutation({
    mutationFn: () => postingsClose(id ?? '', revisionRef.current),
    onSuccess: async (posting) => {
      revisionRef.current = posting.revision ?? revisionRef.current + 1
      setClosedAt(posting.closedAt ?? new Date().toISOString())
      setError(null)
      if (id) await afterPostingClose(queryClient, id, posting)
    },
    onError: (error) => failed(error, POSTING_CLOSE_FAILED),
    onSettled: () => setConfirm(null),
  })
  const closeOnce = useSingleFlight<void>(close.mutate)
  const saveOnce = useSingleFlight<'OPEN' | 'DRAFT'>(save.mutate)
  const upload = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return uploadsImage(body)
    },
    onSuccess: ({ key, url }) => setForm((current) => ({ ...current, imageKey: key, imageUrl: url })),
    onError: () => setError(IMAGE_FAILED),
  })
  const pickImage = (file: File) => {
    if (file.size > IMAGE_MAX_BYTES) return setError(IMAGE_TOO_LARGE)
    setError(null)
    upload.mutate(file)
  }
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center' })
  }, [error])
  const blocker = useUnsavedGuard(key, { ...form, base: baseline }, (!id || readyFor === id) && JSON.stringify(form) !== JSON.stringify(baseline))
  const submit = (status: 'OPEN' | 'DRAFT') => {
    if (formRef.current.title.trim().length === 0 || save.isPending || upload.isPending) return
    if (bulletProblem(formRef.current.requirements) || bulletProblem(formRef.current.preferred)) return document.querySelector<HTMLElement>('textarea[aria-invalid]')?.focus()
    setError(null)
    const { deadline } = formRef.current
    const publishesDraft = status === 'OPEN' && detail.data?.status === 'DRAFT'
    const past = deadline !== '' && deadline < koreaToday() && (!id || deadline !== baseline.deadline || publishesDraft)
    setDeadlineRefused(past)
    if (past) return
    saveOnce(status)
  }
  useEffect(() => {
    if (deadlineRefused) deadlineRef.current?.focus()
  }, [deadlineRefused])
  const patch = (next: Partial<EditorForm>) => setForm((current) => ({ ...current, ...next }))
  if (id && detail.isError) {
    return (
      <main className="page biz-page">
        <h1 className="h1">{EDITOR_TITLE}</h1>
        {isPostingGone(detail.error) ? <PostingGone /> : <ErrorState title={POSTINGS_FAILED} onRetry={() => void detail.refetch()} boxed />}
      </main>
    )
  }
  if (id && readyFor !== id) {
    return (
      <main className="page biz-page" aria-busy="true">
        <p className="b2 t3 stack">{EDITOR_LOADING}</p>
      </main>
    )
  }
  const companyName = company.data?.legalName ?? company.data?.name ?? ''
  const range = careerRangeOf(form.careerMin)
  const disabled = form.title.trim().length === 0 || save.isPending || upload.isPending
  const polish = id ? `/employer/chat/new?postingId=${id}` : null
  const bulleted = (label: string, key: 'description' | 'requirements' | 'preferred') => (
    <div className="editor-field">
      <span className="editor-label">
        {label}
        {polish ? (
          <Link className="c1 w7 ac editor-polish" to={polish} state={{ text: polishAsk(detail.data?.title ?? '', label) }}>
            <Icon name="spark" size={14} filled />
            {AI_POLISH}
          </Link>
        ) : null}
      </span>
      <BulletField label={label} value={form[key]} problem={key === 'description' ? null : bulletProblem(form[key])} onChange={(next) => patch({ [key]: next })} />
    </div>
  )
  const saveDraft = () => (detail.data?.status === 'OPEN' && !closedAt ? setConfirm('draft') : submit('DRAFT'))
  const actions = (
    <>
      <button type="submit" form="posting-form" className="btn pri lg" disabled={disabled}>
        {SAVE_POSTING}
      </button>
      <button type="button" className="btn sec" disabled={disabled || Boolean(closedAt)} onClick={saveDraft}>
        {SAVE_DRAFT}
      </button>
    </>
  )
  return (
    <main className="page biz-page">
      <header className="head biz-bar">
        <h1 className="h1">{id ? EDITOR_TITLE : NEW_POSTING}</h1>
        {detail.data && isDeadlinePassed(detail.data.deadline) ? <span className="badge grey">{STATUS_CLOSED}</span> : null}
        {id ? (
          <Link className="btn sec sm" to={`/postings/${id}`}>
            <Icon name="eye" size={16} width={2.2} />
            {PREVIEW_POSTING}
          </Link>
        ) : null}
      </header>
      <LeaveDialog blocker={blocker} />
      {kept ? (
        <p className="b1 stack" role="status">
          {UNSAVED_RESTORED}
        </p>
      ) : null}
      {closedAt ? <p className="b1 stack">{CLOSED_STATE}</p> : null}
      {drafted ? <p className="b1 stack">{AI_DRAFT_NOTE}</p> : null}
      <div className="editor">
        <form
          id="posting-form"
          className="editor-form"
          noValidate
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type !== 'file') event.preventDefault()
          }}
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            submit('OPEN')
          }}
        >
          <label className="field">
            <span>{LABEL_TITLE}</span>
            <input maxLength={300} value={form.title} onChange={(event) => patch({ title: event.target.value })} />
          </label>
          <div className="editor-row three">
            <label className="field editor-select">
              <span>{LABEL_JOB_CATEGORY}</span>
              <select value={form.jobCategory} onChange={(event) => patch({ jobCategory: event.target.value as JobCategory })}>
                {JOB_CATEGORIES.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
              <Icon name="down" size={20} width={2.2} />
            </label>
            <label className="field editor-select">
              <span>{LABEL_CAREER}</span>
              <select
                value={range.label}
                onChange={(event) => {
                  const next = CAREER_RANGES.find((item) => item.label === event.target.value) ?? CAREER_RANGES[0]
                  patch({ careerMin: next.min, careerMax: next.max })
                }}
              >
                {CAREER_RANGES.map((item) => (
                  <option key={item.label} value={item.label}>
                    {item.label}
                  </option>
                ))}
              </select>
              <Icon name="down" size={20} width={2.2} />
            </label>
            <label className="field editor-select">
              <span>{LABEL_EMPLOYMENT_TYPE}</span>
              <select value={form.employmentType} onChange={(event) => patch({ employmentType: event.target.value as EmploymentType })}>
                {EMPLOYMENT_TYPES.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
              <Icon name="down" size={20} width={2.2} />
            </label>
          </div>
          <div className="editor-row two">
            <label className="field">
              <span>{LABEL_LOCATION}</span>
              <input maxLength={80} value={form.location} onChange={(event) => patch({ location: event.target.value })} />
            </label>
            <label className={deadlineRefused ? 'field err' : 'field'}>
              <span>{LABEL_DEADLINE}</span>
              <input
                ref={deadlineRef}
                type="date"
                min={koreaToday()}
                value={form.deadline}
                aria-invalid={deadlineRefused ? true : undefined}
                onChange={(event) => {
                  setDeadlineRefused(false)
                  patch({ deadline: event.target.value })
                }}
              />
              {deadlineRefused ? (
                <span className="auth-error" role="alert">
                  {DEADLINE_PAST}
                </span>
              ) : null}
            </label>
          </div>
          {bulleted(LABEL_DESCRIPTION, 'description')}
          {bulleted(LABEL_REQUIREMENTS, 'requirements')}
          {bulleted(LABEL_PREFERRED, 'preferred')}
          <div className="editor-field">
            <span>{LABEL_SKILLS}</span>
            <SkillEditor skills={form.skills} onChange={(skills) => patch({ skills })} />
          </div>
          {error ? (
            <p ref={errorRef} className="auth-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
        <aside className="biz-aside editor-aside">
          <div className="box editor-card">
            <span className="b2 w7">{LABEL_IMAGE}</span>
            <div className="editor-tile" style={{ background: brandColor(company.data?.name ?? 'push') }}>
              {assetUrl(form.imageUrl) ? <img src={assetUrl(form.imageUrl)} alt="" /> : <b>{[...companyName][0] ?? ''}</b>}
            </div>
            <button type="button" className="btn sec sm editor-image" disabled={upload.isPending} aria-describedby={imageNoteId} onClick={() => imageRef.current?.click()}>
              <Icon name="image" size={16} />
              {IMAGE_CHANGE}
            </button>
            <input
              ref={imageRef}
              type="file"
              accept="image/*"
              hidden
              aria-describedby={imageNoteId}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) pickImage(file)
                event.target.value = ''
              }}
            />
            <UploadNote id={imageNoteId} className="c1 t3 editor-upload-note" />
            <div className="biz-hr" />
            <div className="editor-company c1 t3">
              <span>{LABEL_COMPANY}</span>
              <span className="w7">{companyName}</span>
            </div>
            <div className="editor-actions">{actions}</div>
          </div>
          <p className="c1 t3 editor-note">{COMPANY_NAME_NOTE}</p>
          {id ? (
            <button type="button" className="text-link danger editor-close" disabled={Boolean(closedAt) || close.isPending} onClick={() => setConfirm('close')}>
              {CLOSE_POSTING}
            </button>
          ) : null}
        </aside>
      </div>
      <div className="bottom-bar biz-sticky editor-bar">
        <UploadNote id={barNoteId} className="c1 t3 editor-bar-note" />
        <button type="button" className="btn sec lg msq editor-image" aria-label={IMAGE_CHANGE} disabled={upload.isPending} aria-describedby={barNoteId} onClick={() => barImageRef.current?.click()}>
          <Icon name="image" size={20} />
          <span className="msq-text">{IMAGE_CHANGE}</span>
        </button>
        <input
          ref={barImageRef}
          type="file"
          accept="image/*"
          hidden
          aria-describedby={barNoteId}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) pickImage(file)
            event.target.value = ''
          }}
        />
        <button type="button" className="btn sec lg" disabled={disabled || Boolean(closedAt)} onClick={saveDraft}>
          {SAVE_DRAFT}
        </button>
        <button type="submit" form="posting-form" className="btn pri lg" disabled={disabled}>
          {SAVE_POSTING}
        </button>
      </div>
      {confirm === 'draft' ? (
        <ConfirmDialog
          title={DRAFT_CONFIRM_TITLE}
          body={DRAFT_CONFIRM_BODY}
          confirmLabel={SAVE_DRAFT}
          busy={save.isPending}
          onConfirm={() => {
            setConfirm(null)
            submit('DRAFT')
          }}
          onClose={() => setConfirm(null)}
        />
      ) : null}
      {confirm === 'close' ? (
        <ConfirmDialog
          title={POSTING_CLOSE_TITLE}
          body={POSTING_CLOSE_BODY}
          confirmLabel={POSTING_CLOSE}
          danger
          busy={close.isPending}
          onConfirm={() => closeOnce()}
          onClose={() => setConfirm(null)}
        />
      ) : null}
    </main>
  )
}

export default PostingEditorPage
