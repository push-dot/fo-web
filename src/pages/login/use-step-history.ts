import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'

export const useStepHistory = <Step extends string>(first: Step, allowed: (step: Step) => Step, start: Step) => {
  const navigate = useNavigate()
  const location = useLocation()
  const type = useNavigationType()
  const [step, setStep] = useState<Step>(first)
  const seen = useRef(location.key)

  useEffect(() => {
    if (seen.current === location.key) return
    seen.current = location.key
    if (type !== 'POP') return
    const kept = (location.state as { signupStep?: Step } | null)?.signupStep
    setStep(allowed(kept ?? start))
  }, [location.key])

  const go = (next: Step, replace = false) => {
    setStep(next)
    navigate(`${location.pathname}${location.search}`, { replace, state: { signupStep: next } })
  }

  return [step, go] as const
}
