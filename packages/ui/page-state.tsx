import type { ReactNode } from 'react'

export const LOAD_FAIL = {
  title: '페이지를 불러오지 못했어요',
  body: '잠시 후 다시 시도해 주세요. 계속 안 되면 인터넷 연결을 확인해 주세요.',
  home: '홈으로 가기',
  retry: '다시 시도',
} as const

type PageStateProps = { top: ReactNode; title: string; body?: string; extra?: ReactNode; children: ReactNode }

const PageState = ({ top, title, body, extra, children }: PageStateProps) => (
  <main className="page page-state">
    {top}
    <h1 className="h2">{title}</h1>
    {body ? <p className="b1 t3">{body}</p> : null}
    {extra}
    <div className="state-actions">{children}</div>
  </main>
)

export default PageState
