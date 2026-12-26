import { useEffect, useState } from 'react'
import { isWebView } from '@web/core/utils/bridge'
import Icon from './icon'
import type { ToastTone, ToastAction } from './types'

const TOAST_MS = 2800

type ToastState = { message: string; tone: ToastTone; action?: ToastAction }

export const useToast = () => {
  const [state, setState] = useState<ToastState | null>(null)
  useEffect(() => {
    if (!state) return
    const timer = window.setTimeout(() => setState(null), state.action ? TOAST_MS * 2 : TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [state])
  const show = (message: string | null, options?: { tone?: ToastTone; action?: ToastAction }) => {
    setState(message ? { message, tone: options?.tone ?? 'ok', action: options?.action } : null)
  }
  return { message: state?.message ?? null, tone: state?.tone, action: state?.action, show }
}

const useSaid = (message: string | null, tone: ToastTone) => {
  useEffect(() => {
    const region = document.getElementById(tone === 'err' ? 'notice-alert' : 'notice-status')
    if (!message || !region) return
    const line = region.appendChild(document.createElement('p'))
    line.textContent = message
    return () => line.remove()
  }, [message, tone])
}

const Toast = ({ message, tone = 'ok', action }: { message: string | null; tone?: ToastTone; action?: ToastAction }) => {
  useSaid(message, tone)
  if (!message) return null
  return (
    <div className={tone === 'err' ? 'toast err' : 'toast'}>
      {isWebView() ? null : tone === 'err' ? <Icon name="info" size={20} width={2.2} className="toast-ic" /> : <Icon name="check" size={18} width={2.6} className="toast-ic" />}
      <span className="toast-text" aria-hidden="true">
        {message}
      </span>
      {action ? (
        <button type="button" className="ta" onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </div>
  )
}

export default Toast
