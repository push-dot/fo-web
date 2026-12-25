import type { Application, ApplicationStage } from '@push/api-client'

import { APPLICATION_FLOW, APPLICATION_FLOW_START, APPLICATION_STEPS } from '../constants'
import { appliedDay } from '../utils/apply-filter'

const UNFINISHED: ApplicationStage[] = ['WITHDRAWN', 'REJECTED']

const ApplicationStageCard = ({ application }: { application: Application }) => {
  const { step, headline } = APPLICATION_FLOW[application.stage] ?? APPLICATION_FLOW_START
  return (
    <section className="card application-stage">
      <div className="application-stage-head">
        <h2 className="h3">{headline}</h2>
        <span className="c1 t2">{appliedDay(application)}</span>
      </div>
      {UNFINISHED.includes(application.stage) ? null : (
        <ol className="application-steps c1">
          {APPLICATION_STEPS.map((label, index) => (
            <li key={label} className={index <= step ? 'on' : undefined} aria-current={index === step ? 'step' : undefined}>
              {label}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default ApplicationStageCard
