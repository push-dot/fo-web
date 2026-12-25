import { Route } from 'react-router-dom'
import { APPLICATION_PAGE_OFFERED } from '@web/core/config/application-page'
import { ROUTE_HANDLE } from '@web/core/routes/constants'
import { page } from '@web/core/routes/page'
import { jobs } from '@web/pages/routes'

export const personalStart = { handle: { meta: { ...ROUTE_HANDLE.jobs.meta, path: '/jobs' } }, lazy: jobs }

export const personalSignedInRoutes = APPLICATION_PAGE_OFFERED ? <Route path="/applications/:id" handle={ROUTE_HANDLE.application} lazy={page(() => import('../../src/pages/applications/application-page'))} /> : null
