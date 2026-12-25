import { ApiError } from '@push/api-client'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { sessionStore } from '@web/core/session/session'
import { useSession } from '@web/core/session/use-session'
import { companiesMe } from '../api/fetchers'

const refused = (error: unknown) => error instanceof ApiError && (error.status === 403 || error.status === 404)

export const useMembership = () => {
  const client = useQueryClient()
  const session = useSession()
  const { pathname } = useLocation()
  const [removedAt, setRemovedAt] = useState<string | null>(null)
  const member = session?.user.accountType === 'EMPLOYER' && Boolean(session.user.companyId)
  const path = useRef(pathname)
  path.current = pathname
  if (removedAt !== null && removedAt !== pathname) setRemovedAt(null)

  useEffect(() => {
    if (removedAt === null) return
    const current = sessionStore.load()
    if (current) sessionStore.save({ ...current, user: { ...current.user, companyId: null, companyRole: null } })
  }, [removedAt])

  useEffect(() => {
    if (!member) return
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
          setRemovedAt(path.current)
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
    return () => {
      stopQueries()
      stopMutations()
    }
  }, [client, member])

  return { removed: removedAt === pathname }
}
