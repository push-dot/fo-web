import { useEffect, useState, type ComponentType } from 'react'

type QrProps = { value: string; label: string }

type QrPanelProps = QrProps & { line: string; linkText: string }

const QrPanel = ({ value, label, line, linkText }: QrPanelProps) => {
  const [Qr, setQr] = useState<ComponentType<QrProps> | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    import('./qr-code')
      .then((module) => {
        if (live) setQr(() => module.default)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [])

  if (failed) return <p className="invite-line invite-link-text">{linkText}</p>
  return (
    <>
      {Qr ? <Qr value={value} label={label} /> : <span className="invite-qr" aria-hidden="true" />}
      <p className="invite-line">{line}</p>
    </>
  )
}

export default QrPanel
