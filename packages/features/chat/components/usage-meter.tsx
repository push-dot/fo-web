import type { ChatUsage } from '../types'

const UsageMeter = ({ usage, className }: { usage: ChatUsage; className: string }) => usage.credits !== 'percent' ? null : (
  <span className={usage.full ? `${className} full` : className} aria-hidden="true">
    <i style={{ width: `${usage.percent}%` }} />
  </span>
)

export default UsageMeter
