import { useSearchParams } from 'react-router-dom'

import { useArchivedOffers, useOffer, useOfferMessages, useOffers } from '../api/hooks'
import { useSession } from '@web/core/session/use-session'
import ErrorState from '@web/ui/error-state'
import Toast, { useToast } from '@web/ui/toast'
import { OFFER_LOAD_ERROR, OFFERS_PATH } from '../constants'
import { viewerBox } from '@push/shared'
import OfferList from './offer-list'
import type { OfferView } from '../types'
import OfferPick from './offer-pick'
import OfferThread from './offer-thread'
import { readFailed } from '@web/core/utils/server-reason'

const viewOf = (box: string | null, company: boolean): OfferView => {
  if (box === 'sent' || box === 'archived' || box === 'received') return box
  return company ? 'sent' : 'received'
}

const OfferInbox = ({ selectedId, onType = () => undefined }: { selectedId?: string; onType?: (text: string) => void }) => {
  const session = useSession()
  const [params] = useSearchParams()
  const company = session?.user.accountType === 'EMPLOYER'
  const view = viewOf(params.get('box'), company)
  const toast = useToast()
  const received = useOffers('received')
  const sent = useOffers('sent')
  const archived = useArchivedOffers()
  const offerQuery = useOffer(selectedId)
  const messagesQuery = useOfferMessages(selectedId)
  const lists = { received, sent, archived }
  const count = (key: OfferView) => {
    const data = readFailed(lists[key]) ? undefined : lists[key].data
    return data && (data.page.total ?? data.data.length)
  }
  const current = lists[view]
  const listed = readFailed(current) ? undefined : current.data
  const items = listed?.data ?? []
  const single = !selectedId && (listed ? items.length === 0 : current.isError)
  const listPath = view === 'received' && !company ? OFFERS_PATH : `${OFFERS_PATH}?box=${view}`
  const offer = offerQuery.data
  const viewerId = session?.user.id
  const pane = () => {
    if (!selectedId) return <OfferPick />
    if (readFailed(offerQuery)) {
      return (
        <section className="inbox-pick">
          <ErrorState title={OFFER_LOAD_ERROR} onRetry={() => void offerQuery.refetch()} />
        </section>
      )
    }
    if (!offer) return <section className="inbox-thread" aria-busy="true" />
    return (
      <OfferThread
        key={offer.id}
        offer={offer}
        messages={messagesQuery.data?.data ?? []}
        viewerId={viewerId}
        box={viewerBox(offer, viewerId, view === 'sent' ? 'sent' : 'received')}
        listPath={listPath}
        show={toast.show}
        onType={onType}
      />
    )
  }
  return (
    <main className="page inbox-page">
      <div className={['inbox', selectedId ? 'is-thread' : 'is-list', single ? 'single' : ''].filter(Boolean).join(' ')}>
        <OfferList view={view} items={items} ready={Boolean(listed)} failed={current.isError} onRetry={() => void current.refetch()} selectedId={selectedId} counts={{ received: count('received'), sent: count('sent'), archived: count('archived') }} />
        {single ? null : pane()}
      </div>
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </main>
  )
}

export default OfferInbox
