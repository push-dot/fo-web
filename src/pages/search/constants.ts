export const SEARCH_TABS = [
  { type: 'postings', label: '공고' },
  { type: 'people', label: '사람' },
  { type: 'posts', label: '게시글' },
] as const

export const SEARCH_LOGIN_COPY = '로그인하면 사람과 글을 찾을 수 있어요'

export const searchEmptyTitle = (q: string) => `‘${q}’에 맞는 결과가 없어요.`

export const SEARCH_EMPTY_HINT = '다른 말로 찾아보세요.'

export const SEARCH_CLEAR = '검색어 지우기'

export const SEARCH_ERROR = '검색 결과를 불러오지 못했어요'

export const SEARCH_PEOPLE_TITLE = '사람'

export const SEARCH_PREVIEW_POSTINGS = 4

export const SEARCH_PREVIEW_PEOPLE = 2

export const searchAllPostings = (total: number) => `공고 ${total}개 모두 보기`

export type SearchType = (typeof SEARCH_TABS)[number]['type']

export const SEARCH_HEADING = '검색'

export const SEARCH_HOW_TO = '회사 이름이나 직무로 검색해 보세요.'
export const SEARCH_FORM_LABEL = '공고·사람·글 검색'
