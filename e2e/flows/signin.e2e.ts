import type { Api } from '@web/testing/e2e/api'
import { expect, test } from '@web/testing/e2e/fake'
import { failsOnceThenSends, NARROW, WIDE } from './steps'

const CODE_FAILED = '로그인에 실패했어요'

test.describe('phone sign-in', () => {
  test.use(NARROW)
  test('comes back to the page the person wanted', async ({ page, fake }) => {
    await page.goto('/settings')
    await page.getByRole('button', { name: '휴대폰 번호로 시작하기' }).click()
    await page.getByRole('textbox', { name: '휴대폰 번호' }).fill('01012345678')
    await page.getByRole('button', { name: '인증번호 받기' }).click()
    await page.getByRole('textbox', { name: '인증번호 6자리' }).fill('123456')
    const code = page.getByRole('textbox', { name: '인증번호 6자리' })
    await failsOnceThenSends(page, fake, {
      key: 'POST /auth/phone/verify',
      button: page.getByRole('button', { name: '확인', exact: true }),
      fault: 500,
      says: CODE_FAILED,
      kept: [[code, '123456']],
    })
    await expect(page.getByRole('heading', { level: 1, name: '설정' })).toBeVisible()
    expect(fake.of('POST /auth/phone/send').map((item) => item.body)).toEqual([{ phone: '+821012345678' }])
    expect(fake.of('POST /auth/phone/verify')[0]!.body).toEqual(
      { phone: '+821012345678', code: '123456' } satisfies Parameters<Api['auth']['phoneVerify']>[0],
    )
  })
})

test.describe('company mail sign-in', () => {
  test.use(WIDE)
  test('keeps what was typed through a failure and lands on the company page', async ({ page, fake }) => {
    await page.goto('/employer/members')
    await page.getByRole('button', { name: '기업', exact: true }).click()
    const email = page.getByRole('textbox', { name: '회사 이메일' })
    const password = page.getByRole('textbox', { name: '비밀번호' })
    await email.fill('employer@push.app')
    await password.fill('password-123')
    await failsOnceThenSends(page, fake, {
      key: 'POST /auth/email/login',
      button: page.getByRole('button', { name: '로그인', exact: true }),
      fault: 500,
      says: '로그인에 실패했어요',
      kept: [[email, 'employer@push.app'], [password, 'password-123']],
    })
    expect(fake.of('POST /auth/email/login')[0]!.body).toEqual({ email: 'employer@push.app', password: 'password-123' })
    await expect(page.getByRole('heading', { level: 1, name: '담당자 관리' })).toBeVisible()
  })
})

test.describe('sign-out', () => {
  test.use(NARROW)
  test('tells the server once and forgets the session', async ({ page, fake }) => {
    await fake.signIn('personal')
    await page.goto('/settings')
    await page.getByRole('button', { name: '로그아웃' }).click()
    await page.getByRole('dialog').getByRole('button', { name: '로그아웃' }).dblclick()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('push-web-session'))).toBeNull()
    await expect(page).not.toHaveURL(/settings/)
    expect(fake.of('POST /auth/logout')).toHaveLength(1)
  })
})
