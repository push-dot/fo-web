import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { OFFER_GONE_BACK, OFFER_GONE_TITLE, OFFERS_PATH, OfferInbox, isOfferGone, useOffer } from '@web/features/offers'
import Icon from '@web/ui/icon'
import KeptText from '@web/ui/kept-text'
import PageState from '@web/ui/page-state'

const OfferGone = ({ kept }: { kept: string }) => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: ['offers'] })
  }, [queryClient])
  return (
    <PageState
      top={
        <span className="state-tile big">
          <Icon name="warn" size={36} />
        </span>
      }
      title={OFFER_GONE_TITLE}
      extra={kept.trim() ? <KeptText text={kept} /> : null}
    >
      <button type="button" className="btn pri" onClick={() => navigate(OFFERS_PATH)}>
        {OFFER_GONE_BACK}
      </button>
    </PageState>
  )
}

const OffersPage = () => {
  const { id } = useParams()
  const { error } = useOffer(id)
  const [typed, setTyped] = useState({ id, text: '' })
  if (isOfferGone(error)) return <OfferGone kept={typed.id === id ? typed.text : ''} />
  return <OfferInbox selectedId={id} onType={(text) => setTyped({ id, text })} />
}

export default OffersPage
