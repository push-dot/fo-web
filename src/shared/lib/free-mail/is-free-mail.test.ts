import { describe, expect, it } from 'vitest'

import { isFreeMail } from './is-free-mail'

describe('isFreeMail', () => {
  it('matches free-mail domains in any case', () => {
    expect(isFreeMail('ada@gmail.com')).toBe(true)
    expect(isFreeMail('Ada@Naver.COM ')).toBe(true)
    expect(isFreeMail('ada@hanmail.net')).toBe(true)
  })

  it('lets company domains and partial input through', () => {
    expect(isFreeMail('ada@push.app')).toBe(false)
    expect(isFreeMail('ada@mail.gmail.com.example')).toBe(false)
    expect(isFreeMail('ada')).toBe(false)
  })
})
