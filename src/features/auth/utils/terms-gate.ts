import { needsTerms, type Session } from '@push/api-client'

import { meConsents } from '../api/fetchers'

export const termsPending = async (session: Session, read: typeof meConsents = meConsents) => {
  const consent = await read(session.accessToken)
  const valid = consent.terms?.termsValid
  return typeof valid === 'boolean' ? !valid : needsTerms(consent)
}

export type TermsOutcome = 'ready' | 'pending' | 'blocked'

export const termsOutcome = async (
  session: Session,
  read: typeof meConsents = meConsents,
): Promise<TermsOutcome> => {
  try {
    return (await termsPending(session, read)) ? 'pending' : 'ready'
  } catch {
    return 'blocked'
  }
}
