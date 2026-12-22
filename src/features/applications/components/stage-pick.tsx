import type { EmployerStage } from '@push/api-client'
import { useState } from 'react'

import { employerStageLabel, applicationStageTone as stageTone } from '../utils/stage-label'
import { stageChangeBlocked, type ApplicationStage } from '../utils/applicant-stage'
import Icon from '../../../shared/ui/icon'
import { stagePickLabel } from '../constants'
import StageMenu from './stage-menu'

const StagePick = ({ name, stage, busy, onPick }: { name: string; stage: ApplicationStage; busy: boolean; onPick: (next: EmployerStage) => void }) => {
  const [open, setOpen] = useState(false)
  const label = employerStageLabel(stage)
  if (stage === 'WITHDRAWN') {
    return (
      <span className="stage-pick">
        <span className="b2 w7">{label}</span>
      </span>
    )
  }
  return (
    <span className="stage-pick">
      <button
        type="button"
        className="chip"
        aria-label={stagePickLabel(name, label)}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy || stageChangeBlocked(stage)}
        onClick={() => setOpen((value) => !value)}
      >
        <i className={`stage-dot ${stageTone(stage)}`} />
        {label}
        <Icon name="down" size={16} width={2.2} />
      </button>
      {open ? <StageMenu stage={stage} onPick={onPick} onClose={() => setOpen(false)} /> : null}
    </span>
  )
}

export default StagePick
