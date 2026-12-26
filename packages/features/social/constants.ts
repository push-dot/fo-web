import type { PostsListParams } from '@push/api-client'

export const COMPOSER_PROMPT = '어떤 이야기를 나눌까요?'

export const POST_EMPTY = '아직 쓴 글이 없어요.'

export const POST_EMPTY_SUB = '소셜에 첫 글을 올려 보세요.'

export const POST_EMPTY_ACTION = '글쓰기'

export const COMMENTED_EMPTY = '아직 댓글 단 글이 없어요.'

export const POSTS_VIEWS = [
  { key: 'mine', label: '내가 쓴 글' },
  { key: 'commented', label: '댓글 단 글' },
] as const

export const POSTS_VIEW_LABEL = '보기'

const POPULAR_FETCH = 10

export const POPULAR_COUNT = 3

export const POST_TITLE_MAX = 100

export const POST_BODY_MAX = 5000

export const POST_IMAGE_MAX = 4

export const COMMENT_MAX = 1000

export const EMPLOYER_BADGE = '기업'

export const COMPOSER_ACTION = '글쓰기'

export const COMPOSE_CANCEL = '취소'

export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const PICTURE_COPY = {
  wrongType: 'JPG, PNG, WebP 사진만 올릴 수 있어요.',
  blank: '내용이 없는 파일이에요. 다른 사진을 골라 주세요.',
  unreachable: '인터넷 연결을 확인하고 다시 눌러 주세요.',
  failed: '글을 올리지 못했어요. 잠시 후 다시 시도해 주세요.',
  remove: (name: string) => `${name} 빼기`,
}

export const DISCARD_COPY = { title: '쓰던 글을 버릴까요?', body: '닫으면 쓴 내용이 사라져요.', confirm: '버리기', cancel: '계속 쓰기' }

export const COMPOSE_SUBMIT = '올리기'

export const COMPOSE_CATEGORY_HINT = '카테고리를 선택해 주세요'

export const COMPOSE_ERRORS = {
  category: '카테고리를 선택해 주세요.',
  title: '제목을 입력해 주세요.',
  body: '내용을 입력해 주세요.',
}

export const REPLY_PLACEHOLDER = '답글을 남겨 주세요'

export const POST_THUMBS = 2

export const POPULAR_PARAMS: PostsListParams = {
  limit: POPULAR_FETCH,
  sort: 'popular',
  period: 'week',
}

export const DELETE_ACTION = '삭제하기'

export const DELETE_UNKNOWN = '연결이 끊겨서 삭제됐는지 확인하지 못했어요. 다시 눌러 주세요.'

export const DELETE_COPY = {
  post: {
    menu: '글 메뉴',
    title: '글을 삭제할까요?',
    body: '댓글과 사진도 함께 삭제되고, 되돌릴 수 없어요.',
    forbidden: '글을 삭제하지 못했어요. 내가 쓴 글만 삭제할 수 있어요.',
    failed: '글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
  comment: {
    menu: '댓글 메뉴',
    title: '댓글을 삭제할까요?',
    body: '삭제하면 되돌릴 수 없어요.',
    forbidden: '댓글을 삭제하지 못했어요. 내가 쓴 댓글만 삭제할 수 있어요.',
    failed: '댓글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
}

export type DeleteKind = keyof typeof DELETE_COPY


export const EDIT_COPY = {
  action: '수정하기',
  title: '글 수정하기',
  save: '저장하기',
  cancel: '취소',
  field: '댓글 수정',
  edited: '수정됨',
  picture: (index: number) => `사진 ${index + 1}`,
  gone: { post: '이미 삭제된 글이에요.', comment: '이미 삭제된 댓글이에요.' },
  refused: { post: '이 글은 수정할 수 없어요.', comment: '이 댓글은 수정할 수 없어요.' },
  failed: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
}

export const EDITED_KEYS = [['post'], ['posts'], ['my-posts'], ['my-commented-posts'], ['search', 'posts']]

export const HIDDEN_COPY = { post: '가려진 글이에요. 나에게만 보여요.', comment: '가려진 댓글이에요. 나에게만 보여요.' }
