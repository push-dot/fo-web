import type { ConsentPatch, Settings } from '@push/api-client'
import { brandColor } from '@push/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { MySide } from '../../features/profile'
import { useSession } from '../../shared/auth/use-session'
import { useAuthMe, useBlocks, useSettings, useSignOut } from '../../features/auth'
import { initials } from '../../shared/utils/format'
import { THEME_CHOICES, setTheme, useTheme } from '../../shared/utils/theme'
import { meUpdateSettings, BLOCKED_COPY, blockedCount, settingsSections, ReferenceDialog, SettingsPick, SettingsRow, SettingsSwitch, WithdrawDialog } from '../../features/settings'
import ConfirmDialog from '../../shared/ui/confirm-dialog'
import Icon from '../../shared/ui/icon'
import ErrorState from '../../shared/ui/error-state'
import Skeleton from '../../shared/ui/skeleton'
import Toast, { useToast } from '../../shared/ui/toast'
import { meConsents, mePatchConsents } from '../../shared/api/operations'
import { CAREER_VISIBILITY, CONSENT_COPY, CONTACT_VISIBILITY, HIDE_COMPANY_LABEL, LOCALES, LOCALE_NOTE, LOGIN_LABEL, LOGOUT_TITLE, REFERENCE_AGREE, REFERENCE_DECLINE, REFERENCE_FAILED, REFERENCE_OFF, REFERENCE_ON, REFERENCE_ROWS, REFERENCE_TITLE, REFERENCE_VERSION, SETTINGS_CHANNEL_NOTE, SETTINGS_GROUPS, SETTINGS_LABELS, SETTINGS_LOAD_ERROR, SUPPORT_MAIL, THEME_LABEL } from './constants'

const SettingsPage = () => {
  const session = useSession()
  const signOut = useSignOut()
  const queryClient = useQueryClient()
  const account = useAuthMe()
  const settingsQuery = useSettings()
  const theme = useTheme()
  const toast = useToast()
  const sections = settingsSections(session?.user.accountType)
  const blocks = useBlocks(sections.hub)
  const [dialog, setDialog] = useState<'logout' | 'withdraw' | null>(null)
  const [referenceOpen, setReferenceOpen] = useState(false)
  const saveSettings = useMutation({
    mutationFn: (patch: Partial<Settings>) => meUpdateSettings(patch),
    onSuccess: (settings) => queryClient.setQueryData(['settings'], settings),
  })
  const consents = useQuery({
    queryKey: ['consents'],
    queryFn: () => meConsents(),
    enabled: sections.agent,
  })
  const saveReference = useMutation({
    mutationFn: (patch: ConsentPatch) => mePatchConsents(patch),
    onSuccess: (next, patch) => {
      queryClient.setQueryData(['consents'], next)
      toast.show('referenceData' in patch && patch.referenceData ? REFERENCE_ON : REFERENCE_OFF)
    },
    onError: () => toast.show(REFERENCE_FAILED, { tone: 'err' }),
  })
  const changeReference = (next: boolean) => {
    if (saveReference.isPending) return
    if (next) {
      setReferenceOpen(true)
      return
    }
    saveReference.mutate({ referenceData: false })
  }
  const settings = settingsQuery.data
  const patch = (next: Partial<Settings>) => saveSettings.mutate(next)
  const name = session?.user.displayName ?? ''
  const login = LOGIN_LABEL[account.data?.provider ?? ''] ?? ''
  return (
    <main className="page settings my-layout">
      <MySide />
      <div className="my-main">
        <h1 className="h1">{SETTINGS_LABELS.title}</h1>
        {settingsQuery.isError ? <ErrorState boxed title={SETTINGS_LOAD_ERROR} onRetry={() => void settingsQuery.refetch()} /> : null}
        {settingsQuery.isLoading ? <Skeleton rows={4} /> : null}
        {settings ? (
          <>
            <section className="box set-account">
              <span className="av" style={{ background: brandColor(name || 'Push') }} aria-hidden="true">
                {initials(name)}
              </span>
              <span className="set-copy">
                <span className="b1 w7">{name}</span>
                {login ? <span className="c1 t3">{login}</span> : null}
              </span>
            </section>
            <section className="set-group">
              <h2 className="b2 w7 t3">{SETTINGS_GROUPS.notify}</h2>
              <div className="box">
                {sections.notify.map((row) => (
                  <SettingsSwitch key={row.key} label={row.label} sub={row.sub} checked={Boolean(settings[row.key])} onChange={(next) => patch({ [row.key]: next })} />
                ))}
              </div>
              <p className="c1 t3 set-note">{SETTINGS_CHANNEL_NOTE}</p>
            </section>
            <section className="set-group">
              <h2 className="b2 w7 t3">{SETTINGS_GROUPS.general}</h2>
              <div className="box">
                <SettingsRow label={SETTINGS_LABELS.locale} sub={LOCALE_NOTE}>
                  <SettingsPick label={SETTINGS_LABELS.locale} value={settings.locale} options={LOCALES} onChange={(locale) => patch({ locale })} />
                </SettingsRow>
                <SettingsRow label={SETTINGS_LABELS.theme}>
                  <div className="seg" role="group" aria-label={SETTINGS_LABELS.theme}>
                    {THEME_CHOICES.map((choice) => (
                      <button key={choice} type="button" aria-pressed={theme === choice} onClick={() => setTheme(choice)}>
                        {THEME_LABEL[choice]}
                      </button>
                    ))}
                  </div>
                </SettingsRow>
              </div>
            </section>
            {sections.agent && consents.data && (consents.data.referenceConsent?.available || consents.data.referenceData) ? (
              <section className="set-group">
                <h2 className="b2 w7 t3">{SETTINGS_GROUPS.agent}</h2>
                <div className="box">
                  <SettingsSwitch
                    label={SETTINGS_LABELS.reference}
                    sub={CONSENT_COPY}
                    checked={consents.data.referenceData}
                    onChange={changeReference}
                  />
                </div>
              </section>
            ) : null}
            {sections.hub ? (
              <section className="set-group">
                <h2 className="b2 w7 t3">{SETTINGS_GROUPS.hub}</h2>
                <div className="box">
                  <SettingsSwitch label={SETTINGS_LABELS.profilePublic} checked={settings.profilePublic} onChange={(profilePublic) => patch({ profilePublic })} />
                  <SettingsRow label={SETTINGS_LABELS.career}>
                    <SettingsPick
                      label={SETTINGS_LABELS.career}
                      value={settings.careerStatusVisibility}
                      options={CAREER_VISIBILITY}
                      onChange={(careerStatusVisibility) => patch({ careerStatusVisibility })}
                    />
                  </SettingsRow>
                  <SettingsSwitch
                    label={HIDE_COMPANY_LABEL}
                    checked={settings.hideFromCurrentCompany}
                    onChange={(hideFromCurrentCompany) => patch({ hideFromCurrentCompany })}
                  />
                  <SettingsRow label={SETTINGS_LABELS.contact}>
                    <SettingsPick
                      label={SETTINGS_LABELS.contact}
                      value={settings.contactVisibility}
                      options={CONTACT_VISIBILITY}
                      onChange={(contactVisibility) => patch({ contactVisibility })}
                    />
                  </SettingsRow>
                  <Link to="/settings/blocked" className="set-row">
                    <span className="set-copy">
                      <span className="b1">{BLOCKED_COPY.title}</span>
                    </span>
                    <span className="b2 t3">{blockedCount(blocks.data?.page.total ?? blocks.data?.data.length)}</span>
                    <Icon name="next" size={18} className="t3" />
                  </Link>
                </div>
              </section>
            ) : null}
            <section className="box">
              <a href={SUPPORT_MAIL} className="set-row">
                <span className="set-copy b1">{SETTINGS_LABELS.support}</span>
                <Icon name="next" size={18} className="t3" />
              </a>
              <Link to="/terms" className="set-row">
                <span className="set-copy b1">{SETTINGS_LABELS.terms}</span>
                <Icon name="next" size={18} className="t3" />
              </Link>
              <button type="button" className="set-row settings-row danger" onClick={() => setDialog('logout')}>
                <span className="set-copy b1">{SETTINGS_LABELS.logout}</span>
              </button>
              <button type="button" className="set-row settings-row danger" onClick={() => setDialog('withdraw')}>
                <span className="set-copy b1">{SETTINGS_LABELS.withdraw}</span>
              </button>
            </section>
          </>
        ) : null}
      </div>
      {dialog === 'logout' ? (
        <ConfirmDialog
          title={LOGOUT_TITLE}
          confirmLabel={SETTINGS_LABELS.logout}
          onConfirm={() => void signOut()}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === 'withdraw' ? <WithdrawDialog subscriptionNote={sections.subscriptionNote} onClose={() => setDialog(null)} /> : null}
      {referenceOpen ? (
        <ReferenceDialog
          title={REFERENCE_TITLE}
          rows={REFERENCE_ROWS}
          agreeLabel={REFERENCE_AGREE}
          declineLabel={REFERENCE_DECLINE}
          onAgree={() => {
            setReferenceOpen(false)
            saveReference.mutate({ referenceData: true, referenceDataVersion: REFERENCE_VERSION })
          }}
          onClose={() => setReferenceOpen(false)}
        />
      ) : null}
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </main>
  )
}

export default SettingsPage
