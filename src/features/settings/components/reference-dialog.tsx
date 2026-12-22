import ConfirmDialog from '../../../shared/ui/confirm-dialog'

type ReferenceRow = { label: string; text: string }

const ReferenceDialog = ({
  title,
  rows,
  agreeLabel,
  declineLabel,
  onAgree,
  onClose,
}: {
  title: string
  rows: readonly ReferenceRow[]
  agreeLabel: string
  declineLabel: string
  onAgree: () => void
  onClose: () => void
}) => (
  <ConfirmDialog
    title={title}
    body={
      <dl className="notice-rows">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.text}</dd>
          </div>
        ))}
      </dl>
    }
    confirmLabel={agreeLabel}
    cancelLabel={declineLabel}
    even
    onConfirm={onAgree}
    onClose={onClose}
  />
)

export default ReferenceDialog