import { APP_STORE_LABEL, APP_STORE_PENDING } from '../../shared/config/app-store'

export const INVITE_CODE_LENGTH = 8

export const INVITE_CODE_MAX = 64

export const INVITE_CODE_PATTERN = /^[A-Za-z0-9]{8}$/

export const STORE_JUMP_KEY = 'push:invite:store-jump:'

export type InviteLocale = 'ko' | 'en'

export type InviteCopy = {
  title: string
  lead: string
  storeButton: string
  openApp: string
  installLine: string
  pendingLine: string
  copied: string
  qrLine: string
  qrAlt: string
  android: string
}

export const INVITE_COPY: Record<InviteLocale, InviteCopy> = {
  ko: {
    title: '초대받았어요',
    lead: 'Push Bot은 취업 준비를 맡기는 AI 비서예요.',
    storeButton: APP_STORE_LABEL,
    openApp: '앱에서 열기',
    installLine: '설치한 뒤 이 링크를 다시 누르면 입장할 수 있어요.',
    pendingLine: APP_STORE_PENDING,
    copied: '초대 링크를 복사했어요.',
    qrLine: 'iPhone 카메라로 QR 코드를 찍어 주세요.',
    qrAlt: '초대 링크 QR 코드',
    android: 'Push Bot은 지금 iPhone에서만 쓸 수 있어요. iPhone에서 이 링크를 열어 주세요.',
  },
  en: {
    title: "You're invited",
    lead: 'Push Bot is an AI assistant that helps you get ready for a job.',
    storeButton: 'Get it on the App Store',
    openApp: 'Open in the app',
    installLine: 'After you install the app, tap this link again to get in.',
    pendingLine: "You can install it once it's out on the App Store.",
    copied: 'Invite link copied.',
    qrLine: 'Scan the QR code with your iPhone camera.',
    qrAlt: 'QR code for the invite link',
    android: 'Push Bot is only on iPhone for now. Open this link on an iPhone.',
  },
}
