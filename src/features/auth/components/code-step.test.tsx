import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MAIL_CODE_CHANGE, MAIL_CODE_EXPIRED, MAIL_CODE_LEAD_TAIL, MAIL_CODE_LIMIT_DETAIL, MAIL_CODE_PLACEHOLDER, MAIL_CODE_RESEND, MAIL_CODE_TITLE, MAIL_CODE_WRONG, mailCodeLimitTitle } from '../constants'
import CodeStep from './code-step'

const copy = {
  title: MAIL_CODE_TITLE,
  leadTail: MAIL_CODE_LEAD_TAIL,
  placeholder: MAIL_CODE_PLACEHOLDER,
  resend: MAIL_CODE_RESEND,
  change: MAIL_CODE_CHANGE,
  wrong: MAIL_CODE_WRONG,
  expired: MAIL_CODE_EXPIRED,
  limitTitle: mailCodeLimitTitle,
  limitDetail: MAIL_CODE_LIMIT_DETAIL,
}

const render = (cooldownSeconds: number) =>
  renderToStaticMarkup(
    <CodeStep target="a@push.app" copy={copy} cooldownSeconds={cooldownSeconds} onVerify={async () => {}} onResend={async () => 60} onChange={() => {}} />,
  )

describe('code step', () => {
  it('names where the code went and waits out the resend cooldown', () => {
    const html = render(60)
    expect(html).toContain('메일로 받은 인증 코드를 입력해 주세요')
    expect(html).toContain('<b>a@push.app</b>로 6자리 코드를 보냈어요. 10분 안에 입력해 주세요.')
    expect(html).toContain('autoComplete="one-time-code"')
    expect(html).toContain('1:00 후에 다시 받을 수 있어요')
    expect(html).not.toContain('인증 코드 다시 받기</button>')
    expect(html).toContain('이메일 바꾸기')
  })

  it('offers the resend once the cooldown is over', () => {
    expect(render(0)).toContain('인증 코드 다시 받기</button>')
  })
})
