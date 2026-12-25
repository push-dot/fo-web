import { useState } from 'react'
import { createPortal } from 'react-dom'

import Dialog from '../../../shared/ui/dialog'
import { useSendReport } from '../api/hooks'
import { REPORT_COPY, REPORT_KEPT, REPORT_NOTE_MAX, REPORT_REASONS } from '../constants'
import type { ReportBody, ReportTarget } from '../types'

type Props = ReportTarget & { onClose: () => void; block?: { label: string; onSelect: () => void } }

const ReportDialog = ({ targetType, targetId, onClose, block }: Props) => {
  const [reason, setReason] = useState<ReportBody['reason'] | null>(null)
  const [note, setNote] = useState('')
  const report = useSendReport(targetType)
  const close = () => {
    report.refresh()
    onClose()
  }
  const submit = () => {
    if (reason) report.send({ targetType, targetId, reason, ...(note.trim() ? { note: note.trim() } : {}) })
  }
  return createPortal(
    <Dialog label={REPORT_COPY.title[targetType]} onClose={close} className="report">
      {report.sent ? (
        <>
          <p className="b1" role="status">
            {REPORT_COPY.done}
          </p>
          <div className="sheet-actions">
            <button type="button" className="btn sec" onClick={close}>
              {REPORT_COPY.close}
            </button>
            {block ? (
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  close()
                  block.onSelect()
                }}
              >
                {block.label}
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <h2 className="h3">{REPORT_COPY.title[targetType]}</h2>
          <fieldset className="report-reasons">
            <legend className="c1 t3">{REPORT_COPY.reason}</legend>
            {REPORT_REASONS.map((item) => (
              <label key={item.key} className="b2">
                <input type="radio" name="report-reason" checked={reason === item.key} onChange={() => setReason(item.key)} />
                {item.label}
              </label>
            ))}
          </fieldset>
          <label className="field">
            {REPORT_COPY.note}
            <textarea rows={3} value={note} maxLength={REPORT_NOTE_MAX} onChange={(event) => setNote(event.target.value)} />
          </label>
          <p className="c1 t3">{`${REPORT_COPY.untold} ${REPORT_KEPT[targetType]}`}</p>
          {report.failure ? (
            <p className="auth-error" role="alert">
              {report.failure}
            </p>
          ) : null}
          <div className="sheet-actions">
            <button type="button" className="btn sec" onClick={close}>
              {REPORT_COPY.cancel}
            </button>
            <button type="button" className="btn pri" disabled={!reason || report.pending} onClick={submit}>
              {REPORT_COPY.send}
            </button>
          </div>
        </>
      )}
    </Dialog>,
    document.querySelector('.browser') ?? document.body,
  )
}

export default ReportDialog
