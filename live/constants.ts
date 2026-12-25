const MAIN_HOSTS = 'push.devcyjoon.tech'
const SPLIT_HOSTS = 'personal,company'
const hosts = process.env.LIVE_HOSTS?.trim() || MAIN_HOSTS
if (hosts !== MAIN_HOSTS && hosts !== SPLIT_HOSTS) throw new Error(`LIVE_HOSTS must be empty, ${MAIN_HOSTS} or ${SPLIT_HOSTS}, not ${hosts}`)

export const SPLIT = hosts === SPLIT_HOSTS

export const MAIN_URL = (process.env.LIVE_URL || `https://${MAIN_HOSTS}`).replace(/\/+$/, '')

export const sideUrl = (side: 'personal' | 'company') => MAIN_URL.replace('//', `//${side}.`)

export const BASE_URL = SPLIT ? sideUrl('personal') : MAIN_URL

export const RELEASE_URLS = SPLIT ? [sideUrl('personal'), sideUrl('company')] : [MAIN_URL]

export const EXPECTED_ENTRY = process.env.LIVE_ENTRY || undefined

// The apps this run released, and the commit their release.json must name. The other app keeps its older one.
export const RELEASED = JSON.parse(process.env.LIVE_RELEASED || '[]') as ('personal' | 'company')[]

export const EXPECTED_VERSION = process.env.LIVE_VERSION || undefined

export const RELEASE_WAIT_MS = 90_000

export const RELEASE_PAUSE_MS = 2_000

export const RELEASE_ANSWERS_IN_A_ROW = 5

export const BROWSER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'

export const CRAWLER_AGENT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

export const SAMPLE_PREFIX = '/postings/22222222-2222-4222-8222-'

export const SAMPLE_PATH = `${SAMPLE_PREFIX}222222222212`

export const PUBLIC_PATHS = [
  '/',
  '/jobs',
  '/search',
  '/login',
  '/signup',
  '/support',
  '/terms',
  '/terms/1.1',
  '/privacy/1.1',
  '/terms/1.3',
  '/privacy',
  '/privacy-consent',
  '/marketing-consent',
  '/paid-terms',
  '/invite',
  SAMPLE_PATH,
] as const

export const LEGAL_PATHS = [
  '/terms',
  '/privacy',
  '/paid-terms',
  '/privacy-consent',
  '/marketing-consent',
  '/terms/1.1',
  '/privacy/1.1',
  '/terms/1.3',
  '/privacy/1.3',
  '/paid-terms/1.3',
  '/privacy-consent/1.3',
  '/marketing-consent/1.3',
  '/terms/1.4',
  '/privacy/1.4',
  '/privacy-consent/1.4',
  '/marketing-consent/1.4',
] as const

export const LEGAL_TEXT_MIN = 300

export const WIDTHS = [390, 1280] as const

export const HOME_NAMES = ['Push', 'Push Bot'] as const

export const SECURITY_HEADERS = {
  'content-security-policy': /default-src 'self'.*frame-ancestors 'none'/,
  'strict-transport-security': /max-age=\d{7,}/,
  'x-frame-options': /^DENY$/,
  'x-content-type-options': /^nosniff$/,
  'referrer-policy': /^(strict-origin-when-cross-origin|no-referrer)$/,
  'permissions-policy': /microphone=\(\)/,
} as const

export const WALK_PATHS = ['/', '/login', '/signup', '/jobs', '/search', '/hub', '/social', SAMPLE_PATH, '/me', '/settings', '/offers', '/notifications'] as const

export const OWN_WALK_PATHS = {
  personal: ['/applications/x', '/me?tab=documents'],
  company: ['/employer/postings', '/employer/postings/new', '/employer/agents', '/employer/members', '/employer/plans', '/employer/company', '/auth/reset?token=x', '/invites/x'],
} as const
