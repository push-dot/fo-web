import { describe, expect, it } from 'vitest'

import styles from '../../../../packages/ui/styles.css?raw'

describe('a skill chip in the posting editor', () => {
  it('wraps a long name instead of widening the page', () => {
    expect(styles).toMatch(/:is\(\.resume-skills,\.skill-chips\) \.chip\{[^}]*white-space:normal;overflow-wrap:anywhere/)
  })
})
