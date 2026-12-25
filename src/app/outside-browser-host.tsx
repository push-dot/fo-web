import { lazy, Suspense } from 'react'
import { closeOutsideNotice, useOutsideNotice } from '../shared/utils/outside-store'

const OutsideDialog = lazy(() =>
  import('../features/outside-browser').then((module) => ({ default: module.OutsideDialog })),
)

const OutsideBrowserHost = () => {
  const accountType = useOutsideNotice()
  if (!accountType) return null
  return (
    <Suspense fallback={null}>
      <OutsideDialog accountType={accountType} onClose={closeOutsideNotice} />
    </Suspense>
  )
}

export default OutsideBrowserHost
