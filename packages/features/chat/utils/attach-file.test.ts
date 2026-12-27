import { ApiError } from '@push/api-client'
import { describe, expect, it, vi } from 'vitest'

import { MASKED_NOTICE } from '@web/core/config/masking'
import { streamErrorText } from '../constants'
import { attachFile } from './attach-file'

const run = async (upload: () => Promise<object>) => {
  const composer = { setText: vi.fn(), setFile: vi.fn() }
  const setAlert = vi.fn()
  const sent = await attachFile({ upload, file: new File(['x'], 'a.pdf'), text: '질문', job: { stopped: false }, composer, setAlert })
  return { sent, composer, setAlert }
}

describe('attachFile', () => {
  it('gives the text back and keeps the file chosen on a refusal', async () => {
    const { sent, composer, setAlert } = await run(() => Promise.reject(new ApiError('down', 'TEMPORARILY_UNAVAILABLE', 503)))

    expect(sent).toBe(false)
    expect(composer.setText).toHaveBeenCalledWith('질문')
    expect(composer.setFile).not.toHaveBeenCalled()
    expect(setAlert).toHaveBeenCalledWith('지금은 파일을 확인할 수 없어서 저장하지 않았어요. 잠시 뒤에 다시 올려 주세요.')
  })

  it('leaves an unreadable file to the send failure, which drops it', async () => {
    const refusal = new ApiError('unreadable', 'UNREADABLE_SOURCE', 422, { field: 'file', reason: 'TOO_LONG' })

    await expect(run(() => Promise.reject(refusal))).rejects.toBe(refusal)
    expect(streamErrorText(refusal)).toBe('파일이 너무 길어서 올리지 않았어요. 나눠서 올려 주세요.')
  })

  it('names the file of a masked answer', async () => {
    const { sent, composer, setAlert } = await run(async () => ({ id: 'f1', fileName: 'a.pdf', originalRemovedReason: 'SENSITIVE_NUMBER' }))

    expect(sent).toBe(true)
    expect(composer.setFile).toHaveBeenCalledWith(null)
    expect(setAlert).toHaveBeenCalledWith(`a · ${MASKED_NOTICE}`)
  })
})
