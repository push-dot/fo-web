import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMyProfile } from '../api/hooks'
import { meProfile, meUpdateProfile } from '../api/fetchers'
import { changedElsewhere } from '../utils/list-conflict'
import { useSingleFlight } from '../../../shared/utils/use-single-flight'
import Skeleton from '../../../shared/ui/skeleton'
import ErrorState from '../../../shared/ui/error-state'
import Toast, { useToast } from '../../../shared/ui/toast'
import { EDIT_PARAM, PROFILE_CHANGED_ELSEWHERE, PROFILE_LOAD_FAILED, PROFILE_SAVE_FAILED, PROFILE_SAVED, RETRY_LABEL, SAVE_UNCONFIRMED } from '../constants'
import ProfileEditForm from './profile-edit-form'
import type { ProfileDraft } from '../types'
import ProfileView from './profile-view'
import { serverReason, unanswered } from '../../../shared/utils/server-reason'
import { LEAVE_STATE } from '../../../shared/utils/use-unsaved'

const editButtons = () => [...document.querySelectorAll<HTMLElement>('.mp button')]

type Edit = { changes: Partial<ProfileDraft>; opened: ProfileDraft }

const ProfileForm = () => {
  const queryClient = useQueryClient()
  const toast = useToast()
  const query = useMyProfile()
  const [params, setParams] = useSearchParams()
  const editing = params.get(EDIT_PARAM) === '1'
  const setEditing = (on: boolean) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (on) next.set(EDIT_PARAM, '1')
        else next.delete(EDIT_PARAM)
        return next
      },
      on ? undefined : { state: LEAVE_STATE },
    )
  const opener = useRef(0)
  const wasEditing = useRef(editing)
  useEffect(() => {
    if (wasEditing.current === editing) return
    wasEditing.current = editing
    if (!editing) return editButtons()[opener.current]?.focus()
    const heading = document.querySelector<HTMLElement>('h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus()
  }, [editing])
  const edit = () => {
    opener.current = Math.max(0, editButtons().indexOf(document.activeElement as HTMLElement))
    setEditing(true)
  }
  const told = useRef<Partial<ProfileDraft>>({})
  useEffect(() => {
    if (!editing) told.current = {}
  }, [editing])
  const save = useMutation({
    mutationFn: async ({ changes, opened }: Edit) => {
      if (!Object.keys(changes).length) return query.data!
      if (changes.careers || changes.skills) {
        const now = await meProfile()
        const clashes = changedElsewhere(changes, { ...opened, ...told.current }, now)
        if (clashes.length) {
          told.current = { ...told.current, ...Object.fromEntries(clashes.map((name) => [name, now[name]])) }
          throw new Error(PROFILE_CHANGED_ELSEWHERE)
        }
      }
      const { displayName, headline, intro } = changes
      return meUpdateProfile({
        ...changes,
        ...(displayName === undefined ? {} : { displayName: displayName.trim() }),
        ...(headline === undefined ? {} : { headline: headline.trim() }),
        ...(intro === undefined ? {} : { intro: intro.trim() }),
      })
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(['me', 'profile'], profile)
      setEditing(false)
      toast.show(PROFILE_SAVED)
    },
    onError: (error, edit) =>
      error.message === PROFILE_CHANGED_ELSEWHERE
        ? toast.show(PROFILE_CHANGED_ELSEWHERE, { tone: 'err' })
        : toast.show(unanswered(error) ? SAVE_UNCONFIRMED : (serverReason(error) ?? PROFILE_SAVE_FAILED), {
            tone: 'err',
            action: { label: RETRY_LABEL, onClick: () => saveOnce(edit) },
          }),
  })
  const saveOnce = useSingleFlight<Edit>(save.mutate)
  if (query.isError)
    return <ErrorState boxed title={PROFILE_LOAD_FAILED} onRetry={() => void query.refetch()} />
  if (!query.data) return <Skeleton rows={4} />
  return (
    <>
      {editing ? (
        <ProfileEditForm
          profile={query.data}
          busy={save.isPending}
          onSave={(changes, opened) => saveOnce({ changes, opened })}
          onCancel={() => setEditing(false)}
          onPhotoFail={(reason) => toast.show(reason, { tone: 'err' })}
        />
      ) : (
        <ProfileView profile={query.data} onEdit={edit} />
      )}
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </>
  )
}

export default ProfileForm
