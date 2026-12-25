import { useSearchParams } from 'react-router-dom'

import { useArchivedOffers, useOffer, useOfferMessages, useOffers } from '../api/hooks'
import { useSession } from '../../../shared/auth/use-session'
import ErrorState from '../../../shared/ui/error-state'
import Toast, { useToast } from '../../../shared/ui/toast'
import { OFFER_LOAD_ERROR, OFFERS_PATH } from '../constants'
import { viewerBox } from '@push/shared'
import OfferList from './offer-list'
import type { OfferView } from '../types'
import OfferPick from './offer-pick'
import OfferThread from './offer-thread'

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
  const count = (key: OfferView) => lists[key].data && (lists[key].data.page.total ?? lists[key].data.data.length)
  const current = lists[view]
  const items = current.data?.data ?? []
  const single = !selectedId && (current.isError || (Boolean(current.data) && items.length === 0))
  const listPath = view === 'received' && !company ? OFFERS_PATH : `${OFFERS_PATH}?box=${view}`
  const offer = offerQuery.data
  const viewerId = session?.user.id
  const pane = () => {
    if (!selectedId) return <OfferPick />
    if (offerQuery.isError) {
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
        <OfferList view={view} items={items} ready={Boolean(current.data)} failed={current.isError} onRetry={() => void current.refetch()} selectedId={selectedId} counts={{ received: count('received'), sent: count('sent'), archived: count('archived') }} />
        {single ? null : pane()}
      </div>
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </main>
  )
}

export default OfferInbox
