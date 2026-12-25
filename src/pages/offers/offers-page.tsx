import { useState } from 'react'
import { useParams } from 'react-router-dom'

import { OfferInbox, isOfferGone, useOffer } from '../../features/offers'
import NotFoundPage from '../not-found/not-found-page'

const OffersPage = () => {
  const { id } = useParams()
  const { error } = useOffer(id)
  const [typed, setTyped] = useState({ id, text: '' })
  if (isOfferGone(error)) return <NotFoundPage kept={typed.id === id ? typed.text : ''} />
  return <OfferInbox selectedId={id} onType={(text) => setTyped({ id, text })} />
}

export default OffersPage
