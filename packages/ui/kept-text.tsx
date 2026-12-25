import { useState } from 'react'

import { copyText } from '@web/core/utils/copy-text'
import { KEPT_COPY } from './constants'

const KeptText = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false)
  return (
    <div className="kept-text">
      <label className="field">
        {KEPT_COPY.label}
        <textarea readOnly rows={4} value={text} />
      </label>
      <button type="button" className="btn sec sm" onClick={() => void copyText(text).then(setCopied)}>
        {copied ? KEPT_COPY.copied : KEPT_COPY.copy}
      </button>
    </div>
  )
}

export default KeptText
