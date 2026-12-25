import { LEGAL_DOCUMENTS, LEGAL_DOCUMENTS_11, LEGAL_EFFECTIVE_DATE, LEGAL_VERSION, legalDocuments14, type LegalDocument, type LegalDocumentKey } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14 } from '../../shared/api/legal-versions'

export type LegalKind = 'terms' | 'privacy' | 'privacyConsent' | 'marketingConsent' | 'paidTerms'

export const LEGAL_PATH: Record<LegalKind, string> = {
  terms: '/terms',
  privacy: '/privacy',
  privacyConsent: '/privacy-consent',
  marketingConsent: '/marketing-consent',
  paidTerms: '/paid-terms',
}

export const LEGAL_TABS = [
  { kind: 'terms', to: '/terms', label: '이용약관' },
  { kind: 'privacy', to: '/privacy', label: '개인정보 처리방침' },
  { kind: 'paidTerms', to: '/paid-terms', label: '유료 서비스 이용약관' },
] as const

const byKind = (documents: Record<LegalDocumentKey, LegalDocument>) => ({
  terms: documents.termsOfService,
  privacy: documents.privacyPolicy,
  privacyConsent: documents.privacyConsent,
  marketingConsent: documents.marketingConsent,
  paidTerms: documents.paidTerms,
})

export const LEGAL_DOC = byKind(LEGAL_DOCUMENTS)

export const LEGAL_DOC_BY_VERSION: Record<string, (effectiveOn: string | null) => typeof LEGAL_DOC> = {
  [LEGAL_VERSION_11]: () => ({ ...LEGAL_DOC, terms: LEGAL_DOCUMENTS_11.termsOfService, privacy: LEGAL_DOCUMENTS_11.privacyPolicy }),
  [LEGAL_VERSION]: () => LEGAL_DOC,
  [LEGAL_VERSION_14]: (effectiveOn) => byKind(legalDocuments14(effectiveOn)),
}

const LONG_DATE = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' })

export const NOTICE_HOLD_DATE = '2027-12-28'

export const appliesFromNotice = (effectiveOn: string) =>
  `이 문서는 ${LONG_DATE.format(new Date(effectiveOn))}부터 적용돼요. 새로 가입했거나 이 버전에 동의했다면 그때부터 적용돼요.`

const DAY_MS = 86_400_000

export const EARLIEST_VERSION_NOTICE = LEGAL_EFFECTIVE_DATE
  ? `이 문서는 ${LONG_DATE.format(Date.parse(LEGAL_EFFECTIVE_DATE) - DAY_MS)}까지, 버전 ${LEGAL_VERSION}이나 ${LEGAL_VERSION_14}에 동의하지 않은 분에게 적용돼요.`
  : null

export const previousVersionLink = (version: string) => `버전 ${version} 보기`
