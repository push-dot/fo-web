// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest'

import { mount, unmount } from '../../../shared/test/screen'
import RepresentativePhone from './representative-phone'

afterEach(unmount)

it('puts the cursor in the number field', async () => {
  await mount(<RepresentativePhone onSend={async () => undefined} />)
  expect(document.activeElement).toBe(document.querySelector('input'))
})
