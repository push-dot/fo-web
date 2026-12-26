import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  meOffers,
  meOffer,
  meOfferMessages,
  meAcceptOffer,
  meArchiveOffer,
  meBlockUser,
  meDeclineOffer,
  meReportOffer,
  meSendOfferMessage,
  meUnarchiveOffer,
} from './fetchers'
import type { Offer } from '@push/api-client'
import { OFFER_MENU_COPY, offerMenu, type OfferBox, type OfferMenuKey } from '@push/shared'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { useToast } from '@web/ui/toast'
import { OFFER_ACCEPTED, OFFER_ANSWER_UNKNOWN, OFFER_DECLINED, OFFER_GONE_TITLE, OFFER_MESSAGE_UNKNOWN } from '../constants'
import { isOfferGone } from '../utils/offer-gone'
import { unanswered } from '@web/core/utils/server-reason'
import { blockedSend, type ThreadEntry } from '../utils/thread-entries'
import { offerToast, type OfferToast } from '../utils/offer-toast'
import { everyPage } from '@web/core/utils/every-page'
import { useSingleFlight } from '@web/core/utils/use-single-flight'

export const useOffers = (box: 'received' | 'sent', enabled = true) =>
  useQuery({ queryKey: ['offers', box], queryFn: () => everyPage((page) => meOffers(box, page)), enabled })

export const useAcceptedOffer = (postingId: string, enabled: boolean) => {
  const received = useOffers('received', enabled)
  const archived = useArchivedOffers(enabled)
  const lists = [received, archived]
  const accepted = lists.some((list) => list.data?.data.some((offer) => offer.status === 'ACCEPTED' && offer.posting?.id === postingId))
  const failed = enabled && !accepted && lists.some((list) => list.isError && !list.data)
  return { accepted, failed, retry: () => lists.forEach((list) => void list.refetch()) }
}

export const useArchivedOffers = (enabled = true) =>
  useQuery({
    queryKey: ['offers', 'archived'],
    queryFn: () => everyPage((page) => meOffers('received', { ...page, archived: 1 })),
    enabled,
  })

export const useOffer = (id: string | undefined) =>
  useQuery({ queryKey: ['offer', id], queryFn: () => meOffer(id ?? ''), enabled: Boolean(id) })

export const useOfferMessages = (id: string | undefined) =>
  useQuery({
    queryKey: ['offer-messages', id],
    queryFn: () => meOfferMessages(id ?? ''),
    enabled: Boolean(id),
  })

type Show = ReturnType<typeof useToast>['show']

export const useOfferActions = (offer: Offer, box: OfferBox, listPath: string, show: Show) => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [blocked, setBlocked] = useState<ThreadEntry[]>([])
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['offers'] }),
      queryClient.invalidateQueries({ queryKey: ['offer', offer.id] }),
      queryClient.invalidateQueries({ queryKey: ['offer-messages', offer.id] }),
    ])
  const toast = ({ message, tone, action }: OfferToast) =>
    show(message, {
      tone: tone ?? 'ok',
      action: action && {
        label: action.label,
        onClick: () => {
          show(null)
          action.onClick()
        },
      },
    })
  const failed = () => {
    toast({ message: OFFER_MENU_COPY.failed, tone: 'err' })
    void refresh()
  }
  const responded = (message: string) => async () => {
    toast({ message })
    await refresh()
  }
  const gone = async () => {
    toast({ message: OFFER_GONE_TITLE, tone: 'err' })
    await refresh()
  }
  const unsure = (status: Offer['status'], message: string) => async (error: unknown) => {
    if (isOfferGone(error)) return gone()
    const latest = await meOffer(offer.id).catch(() => null)
    await refresh()
    if (latest?.status === status) toast({ message })
    else toast({ message: latest ? OFFER_MENU_COPY.failed : OFFER_ANSWER_UNKNOWN, tone: 'err' })
  }
  const accept = useMutation({
    mutationFn: () => meAcceptOffer(offer.id),
    onSuccess: responded(OFFER_ACCEPTED),
    onError: unsure('ACCEPTED', OFFER_ACCEPTED),
  })
  const decline = useMutation({
    mutationFn: () => meDeclineOffer(offer.id),
    onSuccess: responded(OFFER_DECLINED),
    onError: unsure('DECLINED', OFFER_DECLINED),
  })
  const send = useMutation({
    mutationFn: (body: string) => meSendOfferMessage(offer.id, body),
    onSuccess: refresh,
    onError: (error, body) => {
      if (isOfferGone(error)) return void gone()
      const entry = blockedSend(error, body)
      if (!entry && unanswered(error)) {
        toast({ message: OFFER_MESSAGE_UNKNOWN, tone: 'err' })
        return void refresh()
      }
      if (!entry) return failed()
      setBlocked((list) => [...list, entry])
      void refresh()
    },
  })
  const menu = useMutation({
    mutationFn: (key: Exclude<OfferMenuKey, 'profile'>) =>
      offerMenu(offer, box, {
        archive: meArchiveOffer,
        unarchive: meUnarchiveOffer,
        report: meReportOffer,
        block: meBlockUser,
        refresh,
        back: () => navigate(listPath),
        toast: (t) => toast(offerToast(t)),
      })[key](),
  })
  const respond = useSingleFlight<'accept' | 'decline'>((answer, options) => (answer === 'accept' ? accept : decline).mutate(undefined, options))
  return { accept, decline, respond, send, menu, blocked }
}
