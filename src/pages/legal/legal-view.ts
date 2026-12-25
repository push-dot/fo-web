import type { LegalStatus } from '@push/api-client'
import { LEGAL_VERSION } from '@push/shared'
import { LEGAL_VERSION_11, LEGAL_VERSION_14, shownVersion } from '../../shared/api/legal-versions'
import { EARLIEST_VERSION_NOTICE, LEGAL_DOC, LEGAL_DOC_BY_VERSION, LEGAL_PATH, appliesFromNotice, previousVersionLink, type LegalKind } from './constants'

export type ReleaseStatus = Pick<LegalStatus, 'version' | 'effectiveOn'> & { previous: { version: string } | null }

export type LegalSegment = { text: string; to?: string }

export const asksLegalStatus = (kind: LegalKind, version: string | undefined) =>
  kind !== 'paidTerms' && (version === undefined || version === LEGAL_VERSION_14)

export const hasEarliestVersion = (kind: LegalKind) => kind === 'terms' || kind === 'privacy'

export const legalView = (kind: LegalKind, version: string | undefined, status: ReleaseStatus | undefined, pending = false) => {
  const shown = version ?? shownVersion(status)
  const doc = LEGAL_DOC_BY_VERSION[shown]?.(status?.effectiveOn ?? null)[kind] ?? LEGAL_DOC[kind]
  const release = shown === LEGAL_VERSION_14 && kind !== 'paidTerms' ? status : undefined
  const link = (to: string): LegalSegment => ({ text: previousVersionLink(to), to: `${LEGAL_PATH[kind]}/${to}` })
  const earliest = link(LEGAL_VERSION_11)
  const notes: LegalSegment[][] = []
  if (release?.previous) {
    notes.push([
      { text: `${appliesFromNotice(release.effectiveOn)} ` },
      link(release.previous.version),
      ...(hasEarliestVersion(kind) ? [{ text: ' · ' }, earliest] : []),
    ])
  }
  if (!pending && hasEarliestVersion(kind) && shown === LEGAL_VERSION) notes.push([earliest])
  if (shown === LEGAL_VERSION_11 && EARLIEST_VERSION_NOTICE) notes.push([{ text: EARLIEST_VERSION_NOTICE }])
  return { doc, notes }
}
