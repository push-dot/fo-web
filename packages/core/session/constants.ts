export const SESSION_STORAGE_KEY = 'push-web-session'
export const SESSION_EXPIRED_KEY = 'push-web-session-expired'
export const RECENT_SEARCH_KEY = 'push-recent-searches'
export const RECENT_SEARCH_OWNER_KEY = 'push-recent-searches-owner'
export const LEAVING_KEY = 'push-web-leaving-unsure'
export const UNSAVED_PREFIX = 'push-unsaved:'
export const RETURN_TO_KEY = 'push-return-to'
export const PKCE_VERIFIER_KEY = 'push-pkce-verifier'

export const AUTH_ENTRY_PATHS = ['/login', '/signup', '/auth/callback', '/auth/verify', '/auth/reset'] as const

export const DEFAULT_RETURN_TO = '/'

export const CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/
