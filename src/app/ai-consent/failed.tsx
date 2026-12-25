import { closeAiNotice } from '../../shared/utils/ai-notice-store'
import { AI_NOTICE_CLOSE, AI_NOTICE_LOAD_FAIL, AI_NOTICE_RELOAD, AI_NOTICE_RETRY } from './constants'

const AiConsentFailed = ({ again, onRetry }: { again: boolean; onRetry: () => void }) => {
  const close = () => {
    onRetry()
    closeAiNotice()
  }
  return (
    <dialog
      className="sheet"
      style={{ border: 0, color: 'var(--t1)' }}
      aria-label={AI_NOTICE_LOAD_FAIL}
      ref={(node) => {
        if (node && !node.open) node.showModal()
      }}
      onCancel={close}
    >
      <p role="alert">{AI_NOTICE_LOAD_FAIL}</p>
      <div className="sheet-actions">
        <button type="button" className="btn sec" onClick={close}>
          {AI_NOTICE_CLOSE}
        </button>
        <button type="button" className="btn pri" onClick={again ? () => window.location.reload() : onRetry}>
          {again ? AI_NOTICE_RELOAD : AI_NOTICE_RETRY}
        </button>
      </div>
    </dialog>
  )
}

export default AiConsentFailed
