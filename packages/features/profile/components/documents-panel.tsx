import type { SourceItem } from '@push/api-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useSources } from '../api/hooks'
import { documentPostingId, openDocument, removeDocument, renameDocument, uploadResume } from '../api/fetchers'
import { SOURCE_POLL_INTERVAL_MS, SOURCE_POLL_LIMIT_MS } from '@web/core/config/documents'
import { displayName, extensionOf } from '@web/core/utils/format'
import ConfirmDialog from '@web/ui/confirm-dialog'
import Icon from '@web/ui/icon'
import type { MenuItem } from '@web/ui/types'
import Skeleton from '@web/ui/skeleton'
import StateBlock from '@web/ui/state-block'
import ErrorState from '@web/ui/error-state'
import Toast, { useToast } from '@web/ui/toast'
import UploadNote from '@web/ui/upload-note'
import { DELETE_LABEL, DOCUMENT_AI_LABEL, DOCUMENT_COUNT, DOCUMENT_DELETE, DOCUMENT_EMPTY, DOCUMENT_LOAD_FAILED, DOCUMENT_OPEN_FAILED, DOCUMENT_REGISTER, DOCUMENT_RENAME, DOCUMENT_UPLOAD, DOCUMENT_UPLOAD_FAILED, DOCUMENT_UPLOAD_UNKNOWN, DOCUMENT_UPLOADED, DROP_HINT, DROP_TITLE, FILE_MENU, FRESH_MS, POSTING_NOT_FOUND, PUSH_DOC_MENU, PUSH_DOCS_TITLE, RETRY_LABEL, SAVE_UNCONFIRMED, UNDO_LABEL, UPLOADS_GROUP } from '../constants'
import DocumentErrorRow from './document-error-row'
import DocumentFileRow from './document-file-row'
import DocumentGroup from './document-group'
import DocumentPushRow from './document-push-row'
import DocumentRenameDialog from './document-rename-dialog'
import DocumentUploadingRow from './document-uploading-row'
import { documentDeleteNotice, pushDocGroups, referencedByEvidence, splitDocuments, uploadErrorProblem, uploadProblem, type PushDocAction } from '../utils/my-rules'
import { isRepeatRemoved, rememberRemovedOriginals } from '../utils/removed-original'
import { sourcePollActive } from '../utils/source-polling'
import { useUndoDelete } from '../hooks'
import { serverReason, unanswered, readFailed } from '@web/core/utils/server-reason'
import { isMasked, maskedKindsOf, maskedNotice } from '@web/core/utils/masking'
import { useSingleFlight } from '@web/core/utils/use-single-flight'

const ACCEPT =
  '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const SOURCES_KEY = ['sources']

const DocumentsPanel = () => {
  const inputId = useId()
  const noteId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const cancelledRef = useRef(new Set<File>())
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const query = useSources()
  const sources = query.data ?? []
  const [problem, setProblem] = useState<{ name: string; text: string } | null>(null)
  const [cancelled, setCancelled] = useState<File | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<SourceItem | null>(null)
  const [deleting, setDeleting] = useState<SourceItem | null>(null)
  const [pollStartedAt, setPollStartedAt] = useState<number | null>(null)
  const removedMemory = useRef(new Map<string, string>())
  const hasUnknown = sources.some((item) => item.origin !== 'AI' && item.textQuality === 'UNKNOWN')
  const refetch = query.refetch
  const refresh = () => queryClient.invalidateQueries({ queryKey: SOURCES_KEY })
  const removeSurely = (item: Pick<SourceItem, 'id' | 'origin'>) =>
    removeDocument(item).catch(async (error: unknown) => {
      await refresh()
      if (queryClient.getQueryData<SourceItem[]>(SOURCES_KEY)?.some((source) => source.id === item.id) === false) return
      throw error
    })
  const { hidden, start, undo } = useUndoDelete<SourceItem>({
    remove: removeSurely,
    onDone: refresh,
    onFail: (retry, error) =>
      toast.show(documentDeleteNotice(error), {
        tone: 'err',
        ...(referencedByEvidence(error) ? {} : { action: { label: RETRY_LABEL, onClick: retry } }),
      }),
  })
  const removeCancelled = (id: string): Promise<unknown> =>
    removeSurely({ id, origin: 'UPLOAD' }).then(refresh, (error: unknown) =>
      toast.show(documentDeleteNotice(error), { tone: 'err', action: { label: RETRY_LABEL, onClick: () => void removeCancelled(id) } }),
    )
  const upload = useMutation({ mutationFn: (file: File) => uploadResume(file) })
  const uploadOnce = useSingleFlight<File, Parameters<typeof upload.mutate>[1] & object>(upload.mutate)
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameDocument(id, name),
    onSuccess: async () => {
      setRenaming(null)
      toast.show(DOCUMENT_RENAME.done)
      await refresh()
    },
    onError: (error) => {
      toast.show(unanswered(error) ? SAVE_UNCONFIRMED : DOCUMENT_RENAME.failed, { tone: 'err' })
      void refresh()
    },
  })
  const renameOnce = useSingleFlight<{ id: string; name: string }>(rename.mutate)

  useEffect(() => {
    if (!fresh) return
    const timer = window.setTimeout(() => setFresh(null), FRESH_MS)
    return () => window.clearTimeout(timer)
  }, [fresh])

  useEffect(() => {
    rememberRemovedOriginals(removedMemory.current, sources)
  }, [sources])

  useEffect(() => {
    if (pollStartedAt === null || !hasUnknown) return
    let timer: number | undefined
    const stop = () => {
      if (timer === undefined) return
      window.clearInterval(timer)
      timer = undefined
    }
    const start = () => {
      if (timer !== undefined) return
      if (!sourcePollActive(pollStartedAt, hasUnknown, document.visibilityState === 'hidden')) {
        if (Date.now() - pollStartedAt >= SOURCE_POLL_LIMIT_MS) setPollStartedAt(null)
        return
      }
      timer = window.setInterval(() => {
        if (!sourcePollActive(pollStartedAt, hasUnknown, false)) {
          stop()
          if (Date.now() - pollStartedAt >= SOURCE_POLL_LIMIT_MS) setPollStartedAt(null)
          return
        }
        void refetch()
      }, SOURCE_POLL_INTERVAL_MS)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop()
      else start()
    }
    start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [pollStartedAt, hasUnknown, refetch])

  useEffect(() => {
    if (pollStartedAt !== null && !hasUnknown) setPollStartedAt(null)
  }, [pollStartedAt, hasUnknown])

  const take = (file: File | undefined) => {
    if (!file || upload.isPending) return
    const text = uploadProblem(file)
    setProblem(text ? { name: file.name, text } : null)
    if (text) return
    setCancelled(null)
    uploadOnce(file, {
      onSuccess: async (source) => {
        if (cancelledRef.current.delete(file)) {
          await removeCancelled(source.id)
          return
        }
        setFresh(source.id)
        if ((source.textQuality ?? 'UNKNOWN') === 'UNKNOWN') setPollStartedAt(Date.now())
        toast.show(isMasked(source) ? maskedNotice(maskedKindsOf(source)) : DOCUMENT_UPLOADED)
        await refresh()
      },
      onError: (error) => {
        if (cancelledRef.current.delete(file)) return
        void refresh()
        const unreadable = uploadErrorProblem(error)
        if (unreadable) setProblem({ name: file.name, text: unreadable })
        else toast.show(unanswered(error) ? DOCUMENT_UPLOAD_UNKNOWN : (serverReason(error) ?? DOCUMENT_UPLOAD_FAILED), { tone: 'err' })
      },
    })
  }

  const pick = () => inputRef.current?.click()

  const cancel = (file: File) => {
    cancelledRef.current.add(file)
    setCancelled(file)
  }

  const view = (item: SourceItem, download = false) =>
    openDocument(item, download).catch(() => toast.show(DOCUMENT_OPEN_FAILED, { tone: 'err' }))

  const remove = (item: SourceItem) => {
    setDeleting(null)
    start(item)
    toast.show(DOCUMENT_DELETE.done, {
      action: {
        label: UNDO_LABEL,
        onClick: () => {
          undo(item.id)
          toast.show(null)
        },
      },
    })
  }

  const openPosting = async (item: SourceItem) => {
    const postingId = await documentPostingId(item).catch(() => null)
    if (postingId) navigate(`/postings/${postingId}`)
    else toast.show(POSTING_NOT_FOUND, { tone: 'err' })
  }

  const pushMenu = (item: SourceItem): MenuItem[] => {
    const actions: Record<PushDocAction, MenuItem> = {
      posting: {
        label: PUSH_DOC_MENU.posting,
        icon: 'ext',
        onSelect: () => void openPosting(item),
      },
      export: {
        label: PUSH_DOC_MENU.export,
        icon: 'download',
        onSelect: () => void view(item, true),
      },
      rename: { label: PUSH_DOC_MENU.rename, icon: 'pencil', onSelect: () => setRenaming(item) },
      remove: {
        label: PUSH_DOC_MENU.remove,
        icon: 'trash',
        danger: true,
        onSelect: () => setDeleting(item),
      },
    }
    return pushDocGroups(item).flatMap((group, index) => [
      ...(index ? [{ divider: true as const }] : []),
      ...group.map((action) => actions[action]),
    ])
  }

  const fileMenu = (item: SourceItem): MenuItem[] => [
    { label: FILE_MENU.view, icon: 'eye', onSelect: () => void view(item) },
    { label: FILE_MENU.remove, icon: 'trash', danger: true, onSelect: () => setDeleting(item) },
  ]

  const lost = readFailed(query)
  const listed = lost ? undefined : query.data
  const items = (listed ?? []).filter((item) => !hidden.includes(item.id))
  const { push, uploads } = splitDocuments(items)
  const uploading = upload.isPending && upload.variables !== cancelled ? upload.variables : null
  const empty = listed !== undefined && items.length === 0 && !uploading && !problem

  return (
    <section className="doc-panel">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        hidden
        accept={ACCEPT}
        aria-describedby={noteId}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          take(file)
        }}
      />
      <UploadNote id={noteId} className="c1 t3" />
      {query.isLoading ? <Skeleton rows={4} /> : null}
      {lost ? (
        <ErrorState boxed title={DOCUMENT_LOAD_FAILED} onRetry={() => void query.refetch()} />
      ) : null}
      {empty ? (
        <StateBlock
          boxed
          icon="doc"
          title={DOCUMENT_EMPTY}
          description={DROP_HINT}
          action={
            <button type="button" className="btn pri sm" aria-describedby={noteId} onClick={pick}>
              <Icon name="upload" size={16} width={2.2} />
              {DOCUMENT_REGISTER}
            </button>
          }
        />
      ) : null}
      {listed && !empty ? (
        <>
          <div className="doc-head">
            <span className="b2 t3">{DOCUMENT_COUNT(items.length)}</span>
            <button type="button" className="btn pri sm" disabled={upload.isPending} aria-describedby={noteId} onClick={pick}>
              <Icon name="upload" size={16} width={2.2} />
              {DOCUMENT_UPLOAD}
            </button>
          </div>
          {push.length ? (
            <DocumentGroup title={PUSH_DOCS_TITLE} note={DOCUMENT_AI_LABEL}>
              {push.map((item) => (
                <DocumentPushRow
                  key={item.id}
                  item={item}
                  menu={pushMenu(item)}
                  onView={() => void view(item)}
                />
              ))}
            </DocumentGroup>
          ) : null}
          {uploads.length || uploading || problem ? (
            <DocumentGroup title={UPLOADS_GROUP(uploads.length)}>
              {problem ? (
                <DocumentErrorRow
                  name={problem.name}
                  text={problem.text}
                  onClose={() => setProblem(null)}
                />
              ) : null}
              {uploading ? (
                <DocumentUploadingRow file={uploading} onCancel={() => cancel(uploading)} />
              ) : null}
              {uploads.map((item) => (
                <DocumentFileRow
                  key={item.id}
                  file={item}
                  fresh={item.id === fresh}
                  removedAgain={isRepeatRemoved(item, sources, removedMemory.current)}
                  menu={fileMenu(item)}
                  onView={() => void view(item)}
                />
              ))}
            </DocumentGroup>
          ) : null}
          <label
            htmlFor={inputId}
            className="drop"
            aria-describedby={noteId}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              take(event.dataTransfer.files[0])
            }}
          >
            <Icon name="upload" size={26} width={2.2} className="t3" />
            <span className="b1 w7">{DROP_TITLE}</span>
            <span className="c1 t3">{DROP_HINT}</span>
          </label>
        </>
      ) : null}
      {renaming ? (
        <DocumentRenameDialog
          name={displayName(renaming.fileName)}
          busy={rename.isPending}
          onSave={(name) => renameOnce({ id: renaming.id, name: `${displayName(name)}${extensionOf(renaming.fileName)}` })}
          onClose={() => setRenaming(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title={DOCUMENT_DELETE.title}
          body={displayName(deleting.fileName)}
          confirmLabel={DELETE_LABEL}
          danger
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </section>
  )
}

export default DocumentsPanel
