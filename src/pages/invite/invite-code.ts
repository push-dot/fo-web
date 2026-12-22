import { INVITE_CODE_MAX, INVITE_CODE_PATTERN } from './constants'

const encode = (value: string) => {
  try {
    return encodeURIComponent(value)
  } catch {
    return ''
  }
}

export const inviteLinkCode = (raw: string) =>
  INVITE_CODE_PATTERN.test(raw) ? raw.toUpperCase() : encode(raw.slice(0, INVITE_CODE_MAX))

export const invitePath = (raw: string) => `/invite/${inviteLinkCode(raw)}`

export const inviteUrl = (origin: string, raw: string) => `${origin}${invitePath(raw)}`

export const appInviteUrl = (raw: string) => `pushbot://invite/${inviteLinkCode(raw)}`
