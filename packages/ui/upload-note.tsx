import { UPLOAD_PRIVACY_NOTE } from '@web/core/config/upload'

const UploadNote = ({ id, className }: { id: string; className?: string }) => (
  <span id={id} className={className ? `upload-note ${className}` : 'upload-note'}>
    {UPLOAD_PRIVACY_NOTE}
  </span>
)

export default UploadNote
