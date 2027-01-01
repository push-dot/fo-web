export const API_BASE_URL = 'https://push-be.youngjoon568.workers.dev/api/v1'

export const FIRST_VIEW_ON = true

export const API_ROUTE = '/api/'

export const API_PREFIX = '/api/v1/'

export const API_SESSION_COOKIE = 'push_rt'

export const API_PATHS: readonly string[] = [
  'ai', 'applications', 'auth', 'billing', 'calendar', 'companies', 'conversations', 'documents', 'integrations',
  'legal', 'me', 'postings', 'posts', 'profiles', 'search', 'sources', 'uploads', 'users',
]

export const API_ANSWER_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; sandbox",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
}

export const API_TIMEOUT_MS = 1500

export const JOBS_LIMIT = 30

export const UNSHOWABLE_PICTURE = /\.heic$/i

export const SITEMAP_LIMIT = 100

export const REPORT_PATH = '/_report'

export const REPORT_BODY_MAX = 4000

export const REPORT_FIELD_MAX = 1500

export const REPORT_RATE_LIMIT = 20

export const REPORT_RATE_WINDOW_MS = 60_000

export const REPORT_RATE_KEYS_MAX = 1000

export const POSTINGS_MAX = 100

export const POSTINGS_CACHE_SECONDS = 30

export const SHOWN_LIST_KEPT_SECONDS = 600

export const REQUIREMENTS_MAX = 50

export const SITEMAP_PATH = '/sitemap.xml'

export const CRAWLER_AGENT =
  /bot|crawl|spider|slurp|facebookexternalhit|kakaotalk-scrap|yeti|daum|whatsapp|embedly|vkshare|pinterest|skypeuripreview|bitlybot|nuzzel|quora link preview|redditbot|outbrain|flipboard|tumblr|w3c_validator|google-inspectiontool|lighthouse/i

export const SHELL_PATH = '/'

export const ALL_PAGES = '/*'

export const HTML_TYPE = 'text/html; charset=utf-8'

export const HTML_CACHE_CONTROL = 'public, max-age=0, must-revalidate, no-transform'

export const XML_TYPE = 'application/xml; charset=utf-8'

export const NOT_FOUND = 404

export const UNAVAILABLE = 503

export const RETRY_AFTER_SECONDS = 60

export const ASSETS_PREFIX = '/assets/'

export const INVITE_PREFIX = '/invite'

export const ASSOCIATION_PATH = '/.well-known/apple-app-site-association'

export const ASSOCIATION_BODY =
  '{"applinks":{"details":[{"appIDs":["ZM52Z63VNJ.app.push.bot"],"components":[{"\/":"/invite/*"}]}]}}'

export const JSON_TYPE = 'application/json'

export const HOME_INTRO = 'Push는 채용 공고와 이력서를 한곳에서 보는 서비스예요. Push Bot은 Push의 iPhone 앱이고, 취업 준비를 맡기는 AI 비서예요.'

export const HOME_LINKS = [
  { to: '/privacy', label: '개인정보 처리방침' },
  { to: '/terms', label: '이용약관' },
  { to: '/support', label: '고객 지원' },
] as const

export const LEGAL_STATUS_TIMEOUT_MS = 1000

export const LEGAL_STATUS_CACHE_SECONDS = 300

export const LEGAL_STATUS_CACHE_KEY = 'https://push.devcyjoon.tech/__legal-status'
