import {
  AI_TRANSFER_LABEL,
  AI_TRANSFER_OFF_BODY_PERSONAL_APP,
  AI_TRANSFER_OFF_BODY_PERSONAL_BASE,
  botAiSwitchLive,
} from '../shared/config/ai-consent'
import Dialog from '../shared/ui/dialog'
import { closeAiNotice } from '../shared/utils/ai-notice-store'

const PersonalAiNotice = () => (
  <Dialog label={AI_TRANSFER_LABEL} onClose={closeAiNotice} className="ai-notice-dialog">
    <div className="confirm-copy">
      <h2 className="h3">{AI_TRANSFER_LABEL}</h2>
      <p className="b2 t3">
        {botAiSwitchLive() ? AI_TRANSFER_OFF_BODY_PERSONAL_APP : AI_TRANSFER_OFF_BODY_PERSONAL_BASE}
      </p>
    </div>
    <div className="sheet-actions">
      <button type="button" className="btn pri" onClick={closeAiNotice}>
        확인
      </button>
    </div>
  </Dialog>
)

export default PersonalAiNotice