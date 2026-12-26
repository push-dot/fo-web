import { ApiError, type LedgerEntry } from '@push/api-client'
import { LEGAL_OPERATOR } from '@push/shared'

export const MICRO_PER_CREDIT = 6000

export const PAYMENTS_CLOSED = '결제는 아직 준비 중이에요'

export const PLAN_USAGE_TITLE = '이번 달 사용량'

export const NO_CREDITS = '지금 쓸 수 있는 크레딧이 없어요'

export const PLAN_BUY_TITLE = '크레딧 구매'

export const PLAN_BUY_HINT = '이번 달 크레딧이 모자라면 더 살 수 있어요'

export const PLAN_BUY = '구매'

export const PLAN_BUY_PACKS = '구매할 팩 수'

export const REFUND_TERMS = [
  `결제한 날부터 7일 안에 ${LEGAL_OPERATOR.contactEmail}로 환불을 요청할 수 있어요. 받은 크레딧을 쓰지 않았다면 전액, 일부를 썼다면 쓰지 않은 만큼 돌려받아요. 이미 쓴 크레딧은 환불되지 않아요.`,
  '미성년자가 법정대리인의 동의 없이 결제하면 본인이나 법정대리인이 결제를 취소할 수 있어요.',
] as const

export const BUY_TERMS = ['크레딧은 한 번만 결제돼요. 자동으로 다시 결제되지 않아요.', ...REFUND_TERMS] as const

export const SUBSCRIBE_TITLE = '구독을 시작할까요?'

export const CHANGE_TITLE = '플랜을 바꿀까요?'

export const PAY_NOW_LABEL = '지금 결제할 금액'

export const CHANGE_DATE_LABEL = '플랜이 바뀌는 날'

export const START_DATE_LABEL = '플랜을 시작하는 날'

export const CARD_FIRST = '다음 화면에서 카드를 등록하면 바로 결제해요.'

export const CARD_AGAIN = '다음 화면에서 카드를 다시 등록하면 바로 결제해요.'

export const START_TERMS = ['결제한 날부터 매달 자동 결제돼요.'] as const

export const CHANGE_TERMS = [
  '새 플랜 요금을 전액 결제해요. 지금 플랜의 남은 기간만큼 빼 주지 않아요. 남은 크레딧은 그대로 쓸 수 있어요.',
  '결제일은 바꾼 날로 바뀌고, 그날부터 매달 자동 결제돼요.',
] as const

export const payAmount = (amount: string) => `${amount} 결제하기`

export const DOWNGRADE_SEATS = '담당자가 새 플랜의 한도보다 많으면 새로 초대할 수 없어요. 기존 담당자는 관리자가 직접 내보내야 해요.'

export const PLAN_HISTORY = '결제 내역'

export const PLAN_CLOSE = '닫기'

export const PLAN_CANCEL = '취소'

export const PLAN_CONFIRM_FAILED =
  '결제를 확인하지 못했어요. 결제 내역을 확인하고, 반영되지 않았다면 문의해 주세요.'

export const PLAN_UNSUBSCRIBE_TITLE = '구독을 해지할까요?'

export const planUnsubscribeBody = (date: string | null) =>
  date
    ? `${date}까지는 지금 플랜을 쓸 수 있어요. 그 뒤로는 요금이 나가지 않아요.`
    : '이미 결제한 기간이 끝날 때까지는 지금 플랜을 쓸 수 있어요. 그 뒤로는 요금이 나가지 않아요.'

export const PLAN_UNSUBSCRIBE_CONFIRM = '해지하기'

export const PLAN_UNSUBSCRIBE_KEEP = '계속 쓰기'

export const planConfirmError = (error: unknown) =>
  error instanceof ApiError && error.code === 'PAYMENTS_DISABLED'
    ? PAYMENTS_CLOSED
    : PLAN_CONFIRM_FAILED

export const TOPUP_DONE = '크레딧을 구매했어요'

export const LEDGER_LOADING = '결제 내역을 불러오고 있어요'

export const LEDGER_FAILED = '결제 내역을 불러오지 못했어요'

export const LEDGER_EMPTY = '아직 결제 내역이 없어요'

export const LEDGER_REFUND = '환불'

export const LEDGER_RECEIPT = '영수증'

export const LEDGER_MORE = '더 보기'

export const endsWithVowel = (name: string) => /[aeiouy]$/i.test(name)

export const planPaid = (name?: string) =>
  name
    ? `결제를 마쳤어요. 이제 ${name}${endsWithVowel(name) ? '를' : '을'} 써요`
    : '결제를 마쳤어요'

export const planUsed = (percent: number) => `이번 달 ${percent}% 썼어요`

export const ledgerSubtitle = (company: string, count: number) => `${company} · 최근 ${count}건`

export const ledgerDate = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  }).format(new Date(iso))

export const refillLine = (creditsRefillAt: string | undefined) => {
  const day = new Date(creditsRefillAt ?? '')
  if (Number.isNaN(day.getTime())) return null
  return `${new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(day)}에 사용량이 다시 채워져요.`
}

const usd = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)

export const ledgerPayments = (rows: readonly LedgerEntry[]) =>
  rows.flatMap(({ id, type, description, amountUsd, receiptUrl, createdAt }) =>
    amountUsd == null
      ? []
      : [
          {
            id,
            createdAt,
            amountUsd,
            receiptUrl,
            title: description ?? (type === 'REFUND' ? LEDGER_REFUND : PLAN_HISTORY),
          },
        ],
  )

export const ledgerNeedsAnotherPage = (paymentCount: number, hasNextPage: boolean) =>
  paymentCount === 0 && hasNextPage

export const ledgerView = ({
  isError,
  isPending,
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  paymentCount,
}: {
  isError: boolean
  isPending: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  hasNextPage: boolean
  paymentCount: number
}): 'error' | 'loading' | 'empty' | 'rows' => {
  if (isError || (paymentCount === 0 && isFetchNextPageError)) return 'error'
  if (
    isPending ||
    ledgerNeedsAnotherPage(paymentCount, hasNextPage) ||
    (paymentCount === 0 && isFetchingNextPage)
  )
    return 'loading'
  if (paymentCount === 0) return 'empty'
  return 'rows'
}

export const ledgerShowsMore = (paymentCount: number, hasNextPage: boolean) =>
  paymentCount > 0 && hasNextPage

export const ledgerUsd = (amountUsd: number) =>
  amountUsd < 0 ? `-${usd(-amountUsd)}` : usd(amountUsd)

export const PLAN_ACTION_FAILED = '플랜 변경을 시작하지 못했어요'

export const planActionError = (error: unknown) =>
  error instanceof ApiError && error.code === 'PAYMENTS_DISABLED'
    ? PAYMENTS_CLOSED
    : PLAN_ACTION_FAILED

export const SEAT_LIMIT_ULTRA = 5

export const SEAT_LIMIT_PRO = 2

export const SEAT_LIMIT_NONE = 0
