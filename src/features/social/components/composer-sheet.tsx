import type { PostCategory } from '@push/api-client'
import { POST_CATEGORIES } from '../api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'

import { COMPOSER_PROMPT, COMPOSER_ACTION, COMPOSE_CANCEL, COMPOSE_CATEGORY_HINT, COMPOSE_ERRORS, COMPOSE_SUBMIT, POST_BODY_MAX, POST_IMAGE_MAX, POST_TITLE_MAX, PICTURE_COPY, PICTURE_TYPES, DISCARD_COPY } from '../constants'
import { postsCreate, uploadsImage } from '../api/fetchers'
import { displayName, lengthCount } from '../../../shared/utils/format'
import ConfirmDialog from '../../../shared/ui/confirm-dialog'
import Dialog from '../../../shared/ui/dialog'
import Icon from '../../../shared/ui/icon'
import UploadNote from '../../../shared/ui/upload-note'
import { invalidFields, type ComposeField } from '../utils/compose-fields'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import { pictureProblem, postFailure } from '../utils/picture-problem'

const CATEGORY_OPTIONS = POST_CATEGORIES.filter((item) => item.key)

const ComposerSheet = ({ initialCategory, onClose }: { initialCategory: PostCategory | null; onClose: () => void }) => {
  const queryClient = useQueryClient()
  const noteId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<PostCategory | ''>(initialCategory ?? '')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [touched, setTouched] = useState({ category: false, title: false, body: false })
  const [error, setError] = useState<string | null>(null)
  const uploads = useRef(new Map<File, string>())
  const [leaving, setLeaving] = useState(false)
  const invalid = invalidFields({ category, title, body })
  const touch = (field: ComposeField) => setTouched((current) => ({ ...current, [field]: true }))
  const create = useMutation({
    mutationFn: async () => {
      if (category === '') throw new Error('category')
      const imageKeys: string[] = []
      for (const file of files.slice(0, POST_IMAGE_MAX)) {
        let key = uploads.current.get(file)
        if (!key) {
          const form = new FormData()
          form.set('file', file)
          key = (await uploadsImage(form)).key
          uploads.current.set(file, key)
        }
        imageKeys.push(key)
      }
      return postsCreate({ category, title: title.trim(), body: body.trim(), imageKeys })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['posts'] })
      onClose()
    },
    onError: (failure) => setError(postFailure(failure)),
  })
  const createOnce = useSingleFlight<void>(create.mutate)
  const submit = () => {
    setTouched({ category: true, title: true, body: true })
    if (invalid.category || invalid.title || invalid.body) return
    setError(null)
    createOnce()
  }
  const shown = (field: ComposeField) => touched[field] && invalid[field]
  const leave = () => (title.trim() || body.trim() || files.length > 0 ? setLeaving(true) : onClose())
  return (
    <Dialog label={COMPOSER_ACTION} onClose={leave} wide>
      <div className="cmp-head">
        <h2 className="h2">{COMPOSER_ACTION}</h2>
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
          onChange={(event) => setBody(event.target.value)}
          onBlur={() => touch('body')}
        />
        {shown('body') ? <span className="auth-error">{COMPOSE_ERRORS.body}</span> : null}
      </label>
      {files.length > 0 ? (
        <ul className="cmp-files">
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
      {error ? <p className="auth-error">{error}</p> : null}
      <UploadNote id={noteId} className="c1 t3" />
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
            setFiles(next.slice(0, POST_IMAGE_MAX))
            setError(refused ?? (next.length > POST_IMAGE_MAX ? `이미지는 ${POST_IMAGE_MAX}장까지 올릴 수 있어요.` : null))
          }}
        />
        <button type="button" className="hbtn cmp-image" aria-label="사진 추가" aria-describedby={noteId} onClick={() => fileInput.current?.click()}>
          <Icon name="image" size={20} />
        </button>
        <span className="c1 t3 num cmp-count">{lengthCount(body.length, POST_BODY_MAX)}</span>
        <button type="button" className="btn sec" onClick={leave}>
          {COMPOSE_CANCEL}
        </button>
        <button type="button" className="btn pri" disabled={create.isPending} onClick={submit}>
          {COMPOSE_SUBMIT}
        </button>
      </div>
      {leaving ? (
        <ConfirmDialog
          title={DISCARD_COPY.title}
          body={DISCARD_COPY.body}
          confirmLabel={DISCARD_COPY.confirm}
          cancelLabel={DISCARD_COPY.cancel}
          danger
          onConfirm={onClose}
          onClose={() => setLeaving(false)}
        />
      ) : null}
    </Dialog>
  )
}

export default ComposerSheet
