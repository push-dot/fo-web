import type { Career, CareerStatus, JobCategory, Profile } from '@push/api-client'
import { CAREER_STATUSES, JOB_CATEGORIES } from '../api'
import { useId, useRef, useState } from 'react'
import { uploadAvatar } from '../api/fetchers'
import { assetUrl } from '@web/core/api/client'
import BusySpin from '@web/ui/busy-spin'
import Icon from '@web/ui/icon'
import UploadNote from '@web/ui/upload-note'
import { CANCEL_LABEL, CAREER_ADD, CAREER_LIMITS, PHOTO_TYPES, PROFILE_EDIT, PROFILE_EDIT_SUB, PROFILE_FIELDS, PROFILE_LIMITS, PROFILE_NAME_MISSING, PROFILE_PHOTO, SAVE_LABEL, TENURE_LABEL, TENURE_MAX } from '../constants'
import CareerDialog from './career-dialog'
import { careerSpan, countLabel } from '../utils/my-rules'
import { careerStatusTone as statusTone } from '../utils/career-status'
import ProfileAvatar from './profile-avatar'
import ProfileSelect from './profile-select'
import SkillEditor from './skill-editor'
import type { KeptProfile, OpenedProfile, ProfileDraft } from '../types'
import { UNSAVED_RESTORED } from '@web/ui/constants'
import { photoFailure, photoProblem } from '../utils/photo-problem'
import LeaveDialog from '@web/ui/leave-dialog'
import { useUnsavedGuard, useUnsavedStash } from '@web/core/utils/use-unsaved'
import { PICTURE_UPLOADS_OFF_NOTICE } from '@web/core/config/masking'
import { usePicturesOff } from '@web/core/utils/pictures-off'

type ProfileEditFormProps = {
  profile: Profile
  busy: boolean
  onSave: (changes: Partial<ProfileDraft>, opened: OpenedProfile) => void
  onCancel: () => void
  onPhotoFail: (reason: string) => void
}

const TENURES = Array.from({ length: TENURE_MAX + 1 }, (_, years) => ({
  value: String(years),
  label: TENURE_LABEL(years),
}))

const ProfileEditForm = ({
  profile,
  busy,
  onSave,
  onCancel,
  onPhotoFail,
}: ProfileEditFormProps) => {
  const photoNoteId = useId()
  const picturesOff = usePicturesOff()
  const photoRef = useRef<HTMLInputElement>(null)
  const [initial] = useState<ProfileDraft>(() => ({
    displayName: profile.displayName,
    headline: profile.headline,
    careerStatus: profile.careerStatus,
    jobCategory: profile.jobCategory,
    tenureYears: profile.tenureYears,
    intro: profile.intro,
    careers: profile.careers,
    skills: profile.skills,
  }))
  const { key, kept } = useUnsavedStash<KeptProfile | ProfileDraft>('profile')
  const [restored] = useState(() => (!kept ? undefined : 'changes' in kept ? kept : { changes: kept, based: {} }))
  const [draft, setDraft] = useState<ProfileDraft>(() => ({ ...initial, ...restored?.changes, avatarKey: undefined }))
  const [opened] = useState<OpenedProfile>(() => ({ ...initial, avatarUrl: profile.avatarUrl, ...restored?.based }))
  const changes = () =>
    Object.fromEntries(
      Object.entries(draft).filter(([name, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(initial[name as keyof ProfileDraft])),
    ) as Partial<ProfileDraft>
  const toKeep = (): KeptProfile => {
    const changed = changes()
    const based = Object.fromEntries(Object.keys(changed).filter((name) => name !== 'avatarKey').map((name) => [name, opened[name as keyof ProfileDraft]]))
    return { changes: changed, based }
  }
  const blocker = useUnsavedGuard(key, toKeep(), JSON.stringify(draft) !== JSON.stringify(initial))
  const [photo, setPhoto] = useState(assetUrl(profile.avatarUrl))
  const [career, setCareer] = useState<{ index: number | null } | null>(null)
  const [uploading, setUploading] = useState(false)
  const patch = (next: Partial<ProfileDraft>) => setDraft((current) => ({ ...current, ...next }))
  const status = CAREER_STATUSES.find((item) => item.key === draft.careerStatus)
  const editing = career?.index == null ? null : (draft.careers[career.index] ?? null)
  const saveCareer = (next: Career) => {
    const index = career?.index
    patch({
      careers:
        index == null
          ? [...draft.careers, next]
          : draft.careers.map((item, at) => (at === index ? next : item)),
    })
    setCareer(null)
  }
  return (
    <div className="mp">
      <p className="c1 t3 mp-sub">{PROFILE_EDIT_SUB}</p>
      {kept ? (
        <p className="b2 t2" role="status">
          {UNSAVED_RESTORED}
        </p>
      ) : null}
      <LeaveDialog blocker={blocker} />
      <form
        className="mp-edit"
        onSubmit={(event) => {
          event.preventDefault()
          if (!uploading) onSave(changes(), opened)
        }}
      >
        <div className="mp-photo">
          <ProfileAvatar name={draft.displayName || profile.displayName} src={photo} />
          <span className="mp-photo-copy">
            {picturesOff ? (
              <span className="c1 t3" role="status">{PICTURE_UPLOADS_OFF_NOTICE}</span>
            ) : (
              <>
                <button type="button" className="btn sec sm" aria-describedby={photoNoteId} aria-busy={uploading} disabled={uploading} onClick={() => photoRef.current?.click()}>
                  {uploading ? <BusySpin /> : null}
                  {PROFILE_PHOTO.change}
                </button>
                <span className="c1 t3">{PROFILE_PHOTO.hint}</span>
                <UploadNote id={photoNoteId} className="c1 t3" />
              </>
            )}
          </span>
          <input
            ref={photoRef}
            type="file"
            hidden
            accept={PHOTO_TYPES.join(',')}
            aria-describedby={photoNoteId}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              const problem = photoProblem(file)
              if (problem) return onPhotoFail(problem)
              setUploading(true)
              uploadAvatar(file)
                .then((image) => {
                  patch({ avatarKey: image.key })
                  setPhoto(assetUrl(image.url))
                })
                .catch((error: unknown) => onPhotoFail(photoFailure(error)))
                .finally(() => setUploading(false))
            }}
          />
        </div>
        <div className="mp-grid">
          <label className={draft.displayName.trim() ? 'field' : 'field err'}>
            {PROFILE_FIELDS.name}
            <input
              value={draft.displayName}
              maxLength={PROFILE_LIMITS.name}
              aria-invalid={draft.displayName.trim() ? undefined : true}
              onChange={(event) => patch({ displayName: event.target.value })}
            />
            {draft.displayName.trim() ? null : (
              <span className="auth-error" role="alert">
                {PROFILE_NAME_MISSING}
              </span>
            )}
          </label>
          <ProfileSelect
            label={PROFILE_FIELDS.status}
            value={draft.careerStatus ?? ''}
            options={CAREER_STATUSES.map((item) => ({ value: item.key, label: item.label }))}
            display={
              status ? (
                <span className={`badge ${statusTone(status.key)}`}>{status.label}</span>
              ) : null
            }
            onChange={(value) => patch({ careerStatus: (value || null) as CareerStatus | null })}
          />
        </div>
        <div>
          <label className="field">
            {PROFILE_FIELDS.headline}
            <input
              value={draft.headline}
              maxLength={PROFILE_LIMITS.headline}
              onChange={(event) => patch({ headline: event.target.value })}
            />
          </label>
          <span className="c1 t4 num mp-count">
            {countLabel(draft.headline, PROFILE_LIMITS.headline)}
          </span>
        </div>
        <div className="mp-grid">
          <ProfileSelect
            label={PROFILE_FIELDS.job}
            value={draft.jobCategory ?? ''}
            options={JOB_CATEGORIES.map((item) => ({ value: item.key, label: item.label }))}
            onChange={(value) => patch({ jobCategory: (value || null) as JobCategory | null })}
          />
          <ProfileSelect
            label={PROFILE_FIELDS.tenure}
            value={draft.tenureYears == null ? '' : String(Math.min(draft.tenureYears, TENURE_MAX))}
            options={TENURES}
            onChange={(value) => patch({ tenureYears: value === '' ? null : Number(value) })}
          />
        </div>
        <div>
          <label className="field">
            {PROFILE_FIELDS.intro}
            <textarea
              value={draft.intro}
              maxLength={PROFILE_LIMITS.intro}
              onChange={(event) => patch({ intro: event.target.value })}
            />
          </label>
          <span className="c1 t4 num mp-count">
            {countLabel(draft.intro, PROFILE_LIMITS.intro)}
          </span>
        </div>
        <div>
          <span className="mp-lbl">{PROFILE_FIELDS.careers}</span>
          <div className="mp-careers">
            {draft.careers.map((item, index) => (
              <div className="mp-career" key={`${item.company}-${item.startedOn}-${index}`}>
                <span className="mp-career-copy">
                  <span className="b1 w7 cap">{`${item.company} · ${item.role}`}</span>
                  <span className="c1 t3">{careerSpan(item)}</span>
                  {item.description ? <span className="b2 t2">{item.description}</span> : null}
                </span>
                <button type="button" className="btn sec sm" onClick={() => setCareer({ index })}>
                  <Icon name="pencil" size={15} />
                  {PROFILE_EDIT}
                </button>
              </div>
            ))}
            {draft.careers.length >= CAREER_LIMITS.count ? null : (
              <button
                type="button"
                className="btn line sm mp-career-add"
                onClick={() => setCareer({ index: null })}
              >
                <Icon name="plus" size={16} />
                {CAREER_ADD}
              </button>
            )}
          </div>
        </div>
        <div>
          <span className="mp-lbl">{PROFILE_FIELDS.skills}</span>
          <SkillEditor skills={draft.skills} onChange={(skills) => patch({ skills })} />
        </div>
        <div className="mp-actions">
          <button type="button" className="btn sec" onClick={onCancel}>
            {CANCEL_LABEL}
          </button>
          <button type="submit" className="btn pri" disabled={busy || uploading || !draft.displayName.trim()}>
            {SAVE_LABEL}
          </button>
        </div>
      </form>
      {career ? (
        <CareerDialog
          career={editing}
          onSave={saveCareer}
          onRemove={
            career.index == null
              ? undefined
              : () => {
                  patch({ careers: draft.careers.filter((_, at) => at !== career.index) })
                  setCareer(null)
                }
          }
          onClose={() => setCareer(null)}
        />
      ) : null}
    </div>
  )
}

export default ProfileEditForm
