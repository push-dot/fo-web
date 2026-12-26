import type { CreditState } from '@web/features/billing'
import type { SurfaceHost } from '@web/ui/a2ui'
import type { ChatIntent } from './utils/employer-chat'

export type ChatPerson = {
  applicationId: string
  name: string
  postingId: string
  postingTitle: string
}

export type ChatActions = {
  busy: boolean
  surfaces: SurfaceHost | null
  waiting: string | undefined
  people: ChatPerson[]
  posting?: { id: string; title: string }
  send: (text: string, intent?: ChatIntent) => void
  focus: () => void
  redraft: () => void
  copied: (done: boolean) => void
}

export type ComposerFile = { name: string; size: number }

export type ChatUsage = { plan: string; credits: CreditState; percent: number; full: boolean; topup: boolean }
