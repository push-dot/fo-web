import type { Consent } from '@push/api-client'

export const aiTransferAllowed = (consent: Pick<Consent, 'aiTransfer'> | undefined) =>
  Boolean(consent?.aiTransfer?.at)
