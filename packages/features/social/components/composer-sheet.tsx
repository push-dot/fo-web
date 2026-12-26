import type { Post, PostCategory } from '@push/api-client'
import { POST_CATEGORIES } from '../api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'

import { COMPOSER_PROMPT, COMPOSER_ACTION, COMPOSE_CANCEL, COMPOSE_CATEGORY_HINT, COMPOSE_ERRORS, COMPOSE_SUBMIT, POST_BODY_MAX, POST_IMAGE_MAX, POST_TITLE_MAX, PICTURE_COPY, PICTURE_TYPES, DISCARD_COPY, EDIT_COPY, EDITED_KEYS } from '../constants'
import { postsCreate, postsEdit, uploadsImage } from '../api/fetchers'
import { displayName, lengthCount } from '@web/core/utils/format'
import BusySpin from '@web/ui/busy-spin'
import ConfirmDialog from '@web/ui/confirm-dialog'
import Dialog from '@web/ui/dialog'
import Icon from '@web/ui/icon'
import UploadNote from '@web/ui/upload-note'
import LeaveDialog from '@web/ui/leave-dialog'
import { useUnsavedGuard, useUnsavedStash } from '@web/core/utils/use-unsaved'
import { invalidFields, type ComposeField } from '../utils/compose-fields'
import { useSingleFlight } from '@web/core/utils/use-single-flight'
import { pictureProblem, postFailure } from '../utils/picture-problem'
import { editFailure, imageKeyOfUrl, type PostChanges } from '../utils/edit'
import { PICTURE_UPLOADS_OFF_NOTICE } from '@web/core/config/masking'
import { usePicturesOff } from '@web/core/utils/pictures-off'
import { uploadRefusal } from '@web/core/utils/masking'

const CATEGORY_OPTIONS = POST_CATEGORIES.filter((item) => item.key)

type Props = { initialCategory: PostCategory | null; post?: Post; onClose: () => void; onType?: (text: string) => void; alsoDirty?: boolean }

const ComposerSheet = ({ initialCategory, post, onClose, onType, alsoDirty = false }: Props) => {
  const queryClient = useQueryClient()
  const noteId = useId()
  const picturesOff = usePicturesOff()
  const fileInput = useRef<HTMLInputElement>(null)
  const { key, kept: typedBefore } = useUnsavedStash<{ category: PostCategory | ''; title: string; body: string }>(`post:${post?.id ?? 'new'}`)
  const [category, setCategory] = useState<PostCategory | ''>(typedBefore?.category ?? post?.category ?? initialCategory ?? '')
  const [title, setTitle] = useState(typedBefore?.title ?? post?.title ?? '')
  const [body, setBody] = useState(typedBefore?.body ?? post?.body ?? '')
  const [kept, setKept] = useState(() => (post?.imageUrls ?? []).map((url) => imageKeyOfUrl(url)))
  const [files, setFiles] = useState<File[]>([])
  const [touched, setTouched] = useState({ category: false, title: false, body: false })
  const [error, setError] = useState<string | null>(null)
  const uploads = useRef(new Map<File, string>())
  const [leaving, setLeaving] = useState(false)
  const invalid = invalidFields({ category, title, body })
  const touch = (field: ComposeField) => setTouched((current) => ({ ...current, [field]: true }))
  const picturesChanged = files.length > 0 || kept.length !== (post?.imageUrls.length ?? 0)
  const changes = (): PostChanges => ({
    ...(title.trim() !== post?.title ? { title: title.trim() } : {}),
    ...(body.trim() !== post?.body ? { body: body.trim() } : {}),
    ...(category !== '' && category !== post?.category ? { category } : {}),
  })
  const dirty = post ? picturesChanged || Object.keys(changes()).length > 0 : Boolean(title.trim() || body.trim() || files.length > 0)
  const blocker = useUnsavedGuard(key, { category, title, body }, dirty || alsoDirty)
  const close = () => {
    onType?.('')
    onClose()
  }
  const create = useMutation({
    mutationFn: async () => {
      if (category === '') throw new Error('category')
      const imageKeys: string[] = []
      for (const file of files.slice(0, POST_IMAGE_MAX - kept.length)) {
        let key = uploads.current.get(file)
        if (!key) {
          const form = new FormData()
          form.set('file', file)
          key = (await uploadsImage(form)).key
          uploads.current.set(file, key)
        }
        imageKeys.push(key)
      }
      if (!post) return postsCreate({ category, title: title.trim(), body: body.trim(), imageKeys })
      return postsEdit(post.id, { ...changes(), ...(picturesChanged ? { imageKeys: [...kept, ...imageKeys] } : {}) })
    },
    onSuccess: async () => {
      for (const queryKey of post ? EDITED_KEYS : [['posts']]) await queryClient.invalidateQueries({ queryKey })
      close()
    },
    onError: (failure) => {
      const refusal = files.some((file) => !uploads.current.has(file)) ? uploadRefusal(failure) : null
      setError(refusal ?? (post ? editFailure(failure, 'post') : postFailure(failure)))
    },
  })
  const createOnce = useSingleFlight<void>(create.mutate)
  const submit = (form: Element | null) => {
    setTouched({ category: true, title: true, body: true })
    const wrong = invalid.category ? 'select' : invalid.title ? 'input' : invalid.body ? 'textarea' : null
    if (wrong) {
      form?.querySelector<HTMLElement>(wrong)?.focus()
      return
    }
    if (post && !dirty) {
      close()
      return
    }
    setError(null)
    createOnce()
  }
  const shown = (field: ComposeField) => touched[field] && invalid[field]
  const leave = () => (dirty ? setLeaving(true) : close())
  return (
    <Dialog label={post ? EDIT_COPY.title : COMPOSER_ACTION} onClose={leave} wide>
      <div className="cmp-head">
        <h2 className="h2">{post ? EDIT_COPY.title : COMPOSER_ACTION}</h2>
        <button type="button" className="hbtn cmp-close" aria-label="닫기" onClick={leave}>
          <Icon name="close" size={18} width={2.4} />
        </button>
      </div>
      <label className={shown('category') ? 'field err' : 'field'}>
        카테고리
        <span className="cmp-select">
          <select value={category} aria-invalid={shown('category')} onChange={(event) => setCategory(event.target.value as PostCategory | '')} onBlur={() => touch('category')}>
            <option value="" disabled>
              {COMPOSE_CATEGORY_HINT}
            </option>
            {CATEGORY_OPTIONS.map((item) => (
              <option key={item.key} value={item.key ?? ''}>
                {item.label}
              </option>
            ))}
          </select>
          <Icon name="down" size={20} className="t3" />
        </span>
        {shown('category') ? <span className="auth-error">{COMPOSE_ERRORS.category}</span> : null}
      </label>
      <label className={shown('title') ? 'field err' : 'field'}>
        제목
        <input value={title} maxLength={POST_TITLE_MAX} aria-invalid={shown('title')} onChange={(event) => setTitle(event.target.value)} onBlur={() => touch('title')} />
        {shown('title') ? <span className="auth-error">{COMPOSE_ERRORS.title}</span> : null}
      </label>
      <label className={shown('body') ? 'field err cmp-body' : 'field cmp-body'}>
        내용
        <textarea
          value={body}
          maxLength={POST_BODY_MAX}
          placeholder={COMPOSER_PROMPT}
          aria-invalid={shown('body')}
          onChange={(event) => {
            setBody(event.target.value)
            onType?.(event.target.value)
          }}
          onBlur={() => touch('body')}
        />
        {shown('body') ? <span className="auth-error">{COMPOSE_ERRORS.body}</span> : null}
      </label>
      {files.length > 0 || kept.length > 0 ? (
        <ul className="cmp-files">
          {kept.map((key, index) => (
            <li key={key} className="c1 t3">
              <span>{EDIT_COPY.picture(index)}</span>
              <button type="button" className="hbtn" aria-label={PICTURE_COPY.remove(EDIT_COPY.picture(index))} disabled={create.isPending} onClick={() => setKept((current) => current.filter((item) => item !== key))}>
                <Icon name="close" size={14} width={2.4} />
              </button>
            </li>
          ))}
          {files.map((file, index) => (
            <li key={`${index}-${file.name}`} className="c1 t3">
              <span>{displayName(file.name)}</span>
              <button type="button" className="hbtn" aria-label={PICTURE_COPY.remove(displayName(file.name))} disabled={create.isPending} onClick={() => setFiles((current) => current.filter((item) => item !== file))}>
                <Icon name="close" size={14} width={2.4} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {picturesOff ? (
        <p className="c1 t3" role="status">{PICTURE_UPLOADS_OFF_NOTICE}</p>
      ) : (
        <UploadNote id={noteId} className="c1 t3" />
      )}
      <div className="cmp-foot">
        <input
          ref={fileInput}
          type="file"
          hidden
          accept={PICTURE_TYPES.join(',')}
          multiple
          aria-describedby={noteId}
          onChange={(event) => {
            const picked = [...(event.target.files ?? [])]
            event.target.value = ''
            const fit = picked.filter((file) => !pictureProblem(file))
            const refused = picked.map(pictureProblem).find(Boolean)
            const next = [...files, ...fit]
            setFiles(next.slice(0, POST_IMAGE_MAX - kept.length))
            setError(refused ?? (next.length + kept.length > POST_IMAGE_MAX ? `이미지는 ${POST_IMAGE_MAX}장까지 올릴 수 있어요.` : null))
          }}
        />
        {picturesOff ? null : (
          <button type="button" className="hbtn cmp-image" aria-label="사진 추가" aria-describedby={noteId} disabled={create.isPending} onClick={() => fileInput.current?.click()}>
            <Icon name="image" size={20} />
          </button>
        )}
        <span className="c1 t3 num cmp-count">{lengthCount(body.length, POST_BODY_MAX)}</span>
        <button type="button" className="btn sec" onClick={leave}>
          {COMPOSE_CANCEL}
        </button>
        <button type="button" className="btn pri" aria-busy={create.isPending} disabled={create.isPending} onClick={(event) => submit(event.currentTarget.closest('[role=dialog]'))}>
          {create.isPending ? <BusySpin /> : null}
          {post ? EDIT_COPY.save : COMPOSE_SUBMIT}
        </button>
      </div>
      <LeaveDialog blocker={blocker} />
      {leaving ? (
        <ConfirmDialog
          title={DISCARD_COPY.title}
          body={DISCARD_COPY.body}
          confirmLabel={DISCARD_COPY.confirm}
          cancelLabel={DISCARD_COPY.cancel}
          danger
          onConfirm={close}
          onClose={() => setLeaving(false)}
        />
      ) : null}
    </Dialog>
  )
}

export default ComposerSheet
