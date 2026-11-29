export type CodeFailure =
  | { kind: 'wrong' }
  | { kind: 'expired' }
  | { kind: 'limit'; maxAttempts: number }
  | { kind: 'failed' }

type ErrorLike = { code?: string; details?: Record<string, unknown> | null }

export const codeFailure = (caught: unknown): CodeFailure => {
  const { code, details } = (caught ?? {}) as ErrorLike
  if (code === 'EMAIL_CODE_INVALID' || code === 'PHONE_CODE_INVALID') return { kind: 'wrong' }
  if (code === 'EMAIL_CODE_EXPIRED' || code === 'PHONE_CODE_EXPIRED') return { kind: 'expired' }
  if (code === 'RATE_LIMITED' && details?.reason === 'TOO_MANY_ATTEMPTS') {
    return { kind: 'limit', maxAttempts: typeof details.maxAttempts === 'number' ? details.maxAttempts : 5 }
  }
  return { kind: 'failed' }
}

export const signupRestart = (caught: unknown) => {
  const { code } = (caught ?? {}) as ErrorLike
  return code === 'TOKEN_EXPIRED' || code === 'UNAUTHENTICATED'
}
