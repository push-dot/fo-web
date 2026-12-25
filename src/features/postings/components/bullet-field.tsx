import { useId, type KeyboardEvent } from 'react'

import { nextBullet, withBullets } from '../utils/editor-form'

const BulletField = ({ label, value, problem, onChange }: { label: string; value: string; problem?: string | null; onChange: (next: string) => void }) => {
  const problemId = useId()
  const enter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    const area = event.currentTarget
    const next = nextBullet(value, area.selectionStart)
    onChange(next.value)
    requestAnimationFrame(() => area.setSelectionRange(next.caret, next.caret))
  }
  return (
    <>
    <textarea
      aria-label={label}
      aria-invalid={problem ? true : undefined}
      aria-describedby={problem ? problemId : undefined}
      rows={Math.max(2, value.split('\n').length)}
      value={value}
      onFocus={() => value || onChange('· ')}
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => onChange(withBullets(value))}
      onKeyDown={enter}
    />
    {problem ? (
      <span id={problemId} className="auth-error" role="alert">
        {problem}
      </span>
    ) : null}
    </>
  )
}

export default BulletField
