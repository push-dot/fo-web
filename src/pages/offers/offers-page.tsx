import { useParams } from 'react-router-dom'

import { OfferInbox, isOfferGone, useOffer } from '../../features/offers'
import NotFoundPage from '../not-found/not-found-page'

const OffersPage = () => {
  const { id } = useParams()
  const { data, error } = useOffer(id)
  if (!data && isOfferGone(error)) return <NotFoundPage />
  return <OfferInbox selectedId={id} />
}

export default OffersPage
