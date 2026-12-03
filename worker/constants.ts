export const API_BASE_URL = 'https://push-be.youngjoon568.workers.dev/api/v1'

export const API_TIMEOUT_MS = 1500

export const SITE_ORIGIN = 'https://push-fo-web.youngjoon568.workers.dev'

export const SITE_NAME = 'Push'

export const DESCRIPTION_LENGTH = 150

export const JOBS_LIMIT = 30

export const JOBS_META = {
  title: '채용 공고 · Push',
  description: '개발자·디자이너·기획자 채용 공고를 직무, 경력, 지역별로 모아 봐요.',
  path: '/jobs',
} as const

export const POSTING_PATH = /^\/postings\/([A-Za-z0-9_-]+)\/?$/

export const JOBS_PATH = /^\/jobs\/?$/

export const CRAWLER_AGENT =
  /bot|crawl|spider|slurp|facebookexternalhit|kakaotalk-scrap|yeti|daum|whatsapp|embedly|vkshare|pinterest|skypeuripreview|bitlybot|nuzzel|quora link preview|redditbot|outbrain|flipboard|tumblr|w3c_validator|google-inspectiontool|lighthouse/i

export const SHELL_PATH = '/'

export const ALL_PAGES = '/*'

export const HTML_TYPE = 'text/html; charset=utf-8'

export const NOT_FOUND = 404

export const JOBS_HEADING = '채용 공고'
