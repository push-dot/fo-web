import { attachedNotice, uploadRefusal } from '@web/core/utils/masking'
import { refusesFile, UPLOAD_STOPPED_NOTICE } from '../constants'

type AttachStep = {
  upload: (form: FormData) => Promise<object>
  file: File
  text: string
  job: { stopped: boolean }
  composer: { setText: (text: string) => void; setFile: (file: File | null) => void }
  setAlert: (alert: string) => void
}

export const attachFile = async ({ upload, file, text, job, composer, setAlert }: AttachStep) => {
  const form = new FormData()
  form.append('file', file)
  const attached = await upload(form).catch((error: unknown) => {
    const refusal = uploadRefusal(error)
    if (!refusal || refusesFile(error)) throw error
    composer.setText(text)
    setAlert(refusal)
    return null
  })
  if (!attached) return false
  composer.setFile(null)
  const notice = job.stopped ? UPLOAD_STOPPED_NOTICE : attachedNotice(attached)
  if (notice) setAlert(notice)
  return true
}
