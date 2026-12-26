export type CreditState = 'percent' | 'empty' | 'hidden'

export const creditState = (billing: { monthlyMicroCredits: number; balanceMicroCredits: number } | undefined): CreditState => {
  if (!billing) return 'hidden'
  if (billing.monthlyMicroCredits > 0) return 'percent'
  return billing.balanceMicroCredits > 0 ? 'hidden' : 'empty'
}
