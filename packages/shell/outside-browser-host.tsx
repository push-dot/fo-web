import { OutsideDialog } from '@web/features/outside-browser'
import { closeOutsideNotice, useOutsideNotice } from '@web/core/utils/outside-store'

const OutsideBrowserHost = () => {
  const accountType = useOutsideNotice()
  if (!accountType) return null
  return <OutsideDialog accountType={accountType} onClose={closeOutsideNotice} />
}

export default OutsideBrowserHost
