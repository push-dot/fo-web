import { describe, expect, it } from 'vitest'

import styles from '../../packages/ui/styles.css?raw'

describe('the header wordmark', () => {
  it('keeps Push and its dot on one line when a company menu fills the row', () => {
    expect(styles).toMatch(/\.browser \.wordmark\{[^}]*flex:none[^}]*white-space:nowrap/)
  })
})
