// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest'

import { mount, unmount } from '../../../../src/shared/test/screen'
import VerifyPage from './verify-page'

afterEach(unmount)

it('puts the cursor in the first business field', async () => {
  await mount(<VerifyPage />)
  expect(document.activeElement).toBe(document.querySelector('input'))
})
