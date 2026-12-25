import { ApiError } from '@push/api-client'

export const isOfferGone = (error: unknown) => error instanceof ApiError && error.status === 404
