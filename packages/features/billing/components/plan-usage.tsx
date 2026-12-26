import { PLAN_BUY, PLAN_BUY_HINT, PLAN_BUY_TITLE, PLAN_HISTORY, PLAN_USAGE_TITLE, planUsed, NO_CREDITS, refillLine } from '../constants'
import type { CreditState } from '../utils/credit-state'

const PlanUsage = ({ credits, refillsAt, percent, buy, onHistory, onBuy }: { credits: CreditState; refillsAt: string | undefined; percent: number; buy: 'on' | 'off' | 'hidden'; onHistory: () => void; onBuy: () => void }) => {
  const refill = credits === 'percent' ? refillLine(refillsAt) : null
  return (
    <section className="box plan-usage">
      <div className="plan-usage-head">
        <h2 className="b1 w7">{PLAN_USAGE_TITLE}</h2>
        {credits === 'hidden' ? null : <span className="b2 t3">{credits === 'empty' ? NO_CREDITS : planUsed(percent)}</span>}
      </div>
      {credits === 'percent' ? (
        <span className="plan-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={PLAN_USAGE_TITLE}>
          <i style={{ width: `${percent}%` }} />
        </span>
      ) : null}
      {refill ? <p className="c1 t3">{refill}</p> : null}
      <div className="plan-hr" />
      <div className="plan-buy">
        <div className="plan-buy-copy">
          <h2 className="b1 w7">{PLAN_BUY_TITLE}</h2>
          <p className="c1 t3">{PLAN_BUY_HINT}</p>
        </div>
        <div className="plan-buy-actions">
          <button type="button" className="btn sec sm" onClick={onHistory}>
            {PLAN_HISTORY}
          </button>
          {buy === 'hidden' ? null : (
            <button type="button" className="btn pri sm" disabled={buy === 'off'} onClick={onBuy}>
              {PLAN_BUY}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export default PlanUsage
