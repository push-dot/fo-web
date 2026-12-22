import { LEGAL_DOCUMENTS, LEGAL_VERSION } from '@push/shared'

export type LegalKind = 'terms' | 'privacy' | 'privacyConsent' | 'marketingConsent' | 'paidTerms'

export const LEGAL_TABS = [
  { kind: 'terms', to: '/terms', label: '이용약관' },
  { kind: 'privacy', to: '/privacy', label: '개인정보 처리방침' },
  { kind: 'paidTerms', to: '/paid-terms', label: '유료 서비스 이용약관' },
] as const

export const LEGAL_DOC = {
  terms: LEGAL_DOCUMENTS.termsOfService,
  privacy: LEGAL_DOCUMENTS.privacyPolicy,
  privacyConsent: LEGAL_DOCUMENTS.privacyConsent,
  marketingConsent: LEGAL_DOCUMENTS.marketingConsent,
  paidTerms: LEGAL_DOCUMENTS.paidTerms,
} as const

export const LEGAL_DOC_BY_VERSION: Record<string, typeof LEGAL_DOC> = { [LEGAL_VERSION]: LEGAL_DOC }
