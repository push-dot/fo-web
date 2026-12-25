import { createMemoryRouter, matchRoutes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import PostingsRedirect from './postings-redirect'
import { appRoutes } from '../../src/app/router'

describe('the posting list address inside the app', () => {
  it.each(['/postings', '/postings/'])('is matched by the redirect for %s', (path) => {
    const matched = matchRoutes(createMemoryRouter(appRoutes(false)).routes, path)
    expect(matched?.at(-1)?.route.element).toMatchObject({ type: PostingsRedirect })
  })
})
