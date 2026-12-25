import type { MockPersona } from '../shared/api/mock'
import { loadMock } from '@web/core/api/mock-loader'
import { savePkceVerifier } from '@web/core/session/pkce'
import { mockBuild } from '@web/core/utils/bridge'
import type { createSessionStore } from '@web/core/session/session'

type SessionStore = ReturnType<typeof createSessionStore>

const PERSONAS: readonly MockPersona[] = ['personal', 'employer', 'employer-pro', 'employer-ultra', 'employer-new']

const personaFrom = (value: string | null): MockPersona | null => PERSONAS.find((item) => item === value) ?? null

export const applyMockSearch = async (search: string, store: SessionStore) => {
  const params = new URLSearchParams(search)
  if (!mockBuild || !params.has('mock')) return
  const [{ mockSession, mockSwitch, setMockPersona, setMockSwitches }, { registerMockBrandColors }] = await Promise.all([loadMock(), import('@push/shared/mock-brand')])
  registerMockBrandColors()
  setMockSwitches(params.get('ms'))
  if (mockSwitch('auth-exchange-wait')) savePkceVerifier('mock-verifier')
  const persona = personaFrom(params.get('as'))
  setMockPersona(persona)
  if (persona) store.save(mockSession(persona))
  else store.clear()
}
