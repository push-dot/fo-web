import { ApiError } from '@push/api-client'
import type { QueryClient } from '@tanstack/react-query'

import { sessionStore } from '@web/core/session/session'
import { companiesMe } from '../api/fetchers'

const refused = (error: unknown) => error instanceof ApiError && (error.status === 403 || error.status === 404)

export const watchMembership = (client: QueryClient, onRemoved: () => void) => {
  let checking = false
  const keepRole = (companyRole: 'ADMIN' | 'MEMBER') => {
    const current = sessionStore.load()
    if (!current || current.user.companyRole === companyRole) return
    sessionStore.save({ ...current, user: { ...current.user, companyRole } })
  }
  const check = async (error: unknown) => {
    if (checking || !refused(error)) return
    checking = true
    try {
      const company = await companiesMe()
      client.setQueryData(['company', 'me'], company)
      keepRole(company.role)
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404 && failure.code === 'NOT_FOUND') {
        onRemoved()
        client.getMutationCache().clear()
        client.removeQueries()
      }
    } finally {
      checking = false
    }
  }
  const stopQueries = client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') void check(event.action.error)
  })
  const stopMutations = client.getMutationCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') void check(event.action.error)
  })
  void check(client.getQueryCache().findAll().find((query) => refused(query.state.error))?.state.error)
  return () => {
    stopQueries()
    stopMutations()
  }
}
