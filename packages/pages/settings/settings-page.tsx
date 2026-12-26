import { hostHref } from '@web/core/config/hosts'
import type { Consent, ConsentPatch, Settings } from '@push/api-client'
import { brandColor } from '@push/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { MySide, SAVE_UNCONFIRMED } from '@web/features/profile'
import { useSession } from '@web/core/session/use-session'
import { useAuthMe, useBlocks, useSettings, useSignOut } from '@web/auth'
import { initials } from '@web/core/utils/format'
import { THEME_CHOICES, setTheme, useTheme } from '@web/core/utils/theme'
import { meUpdateSettings, BLOCKED_COPY, blockedCount, settingsSections, ReferenceDialog, SettingsPick, SettingsRow, SettingsSwitch, WithdrawDialog } from '@web/features/settings'
import ConfirmDialog from '@web/ui/confirm-dialog'
import Icon from '@web/ui/icon'
import ErrorState from '@web/ui/error-state'
import Skeleton from '@web/ui/skeleton'
import Toast, { useToast } from '@web/ui/toast'
import { meConsents, mePatchConsents } from '@web/core/api/operations'
import { AI_NOTICE_VERSION, botAiSwitchLive } from '@web/core/config/ai-consent'
import { AI_TRANSFER_APP_ON_HINT, AI_TRANSFER_DESCRIPTION, AI_TRANSFER_DESCRIPTION_PERSONAL, AI_TRANSFER_FAILED, AI_TRANSFER_LABEL, AI_TRANSFER_OFF_BODY_EMPLOYER, AI_TRANSFER_OFF_BODY_PERSONAL_APP, AI_TRANSFER_OFF_BODY_PERSONAL_BASE, AI_TRANSFER_OFF_CONFIRM, AI_TRANSFER_OFF_PENDING, AI_TRANSFER_OFF_TITLE, AI_TRANSFER_OFF_WAITING, AI_TRANSFER_STATE_OFF, AI_TRANSFER_WAIT_NOTICE_MS, CAREER_VISIBILITY, CONSENT_COPY, CONTACT_VISIBILITY, HIDE_COMPANY_LABEL, LOCALES, LOCALE_NOTE, LOGIN_LABEL, LOGOUT_TITLE, REFERENCE_AGREE, REFERENCE_DECLINE, REFERENCE_FAILED, REFERENCE_OFF, REFERENCE_ON, REFERENCE_ROWS, REFERENCE_TITLE, REFERENCE_VERSION, SETTINGS_CHANNEL_NOTE, SETTINGS_GROUPS, SETTINGS_LABELS, SETTINGS_LOAD_ERROR, SETTINGS_SAVE_FAILED, SUPPORT_MAIL, THEME_LABEL } from './constants'
import { readFailed, serverReason, unanswered } from '@web/core/utils/server-reason'
import { useSingleFlight } from '@web/core/utils/use-single-flight'

const AiNoticeDialog = lazy(() =>
  import('@web/features/chat').then((module) => ({ default: module.AiNoticeDialog })),
)

const SettingsPage = () => {
  const session = useSession()
  const signOut = useSignOut()
  const queryClient = useQueryClient()
  const account = useAuthMe()
  const settingsQuery = useSettings()
  const theme = useTheme()
  const toast = useToast()
  const sections = settingsSections(session?.user.accountType)
  const blocks = useBlocks(true)
  const [dialog, setDialog] = useState<'logout' | 'withdraw' | null>(null)
  const [referenceOpen, setReferenceOpen] = useState(false)
  const [aiOffOpen, setAiOffOpen] = useState(false)
  const [aiWaitVisible, setAiWaitVisible] = useState(false)
  const aiOffSending = useRef(false)
  const saving = useRef(new Set<string>())
  const [aiNoticeOpen, setAiNoticeOpen] = useState(false)
  const unread = (key: string, error: unknown) => unanswered(error) && queryClient.getQueryState([key])?.status === 'error'
  const saveSettings = useMutation({
    mutationFn: (patch: Partial<Settings>) => meUpdateSettings(patch),
    onSuccess: (settings) => queryClient.setQueryData(['settings'], settings),
    onError: async (error, patch) => {
      await queryClient.invalidateQueries({ queryKey: ['settings'] })
      if (unread('settings', error)) return toast.show(SAVE_UNCONFIRMED, { tone: 'err' })
      const kept = queryClient.getQueryData<Settings>(['settings'])
      if (Object.entries(patch).every(([name, value]) => kept?.[name as keyof Settings] === value)) return
      toast.show(serverReason(error) ?? SETTINGS_SAVE_FAILED, { tone: 'err' })
    },
    onSettled: (_settings, _error, patch) => saving.current.delete(JSON.stringify(patch)),
  })
  const consents = useQuery({
    queryKey: ['consents'],
    queryFn: () => meConsents(),
    enabled: sections.aiTransfer || sections.agent,
  })
  const saveReference = useMutation({
    mutationFn: (patch: ConsentPatch) => mePatchConsents(patch),
    onSuccess: (next, patch) => {
      queryClient.setQueryData(['consents'], next)
      toast.show('referenceData' in patch && patch.referenceData ? REFERENCE_ON : REFERENCE_OFF)
    },
    onError: async (error, patch) => {
      await queryClient.invalidateQueries({ queryKey: ['consents'] })
      if (unread('consents', error)) return toast.show(SAVE_UNCONFIRMED, { tone: 'err' })
      if (queryClient.getQueryData<Consent>(['consents'])?.referenceData === ('referenceData' in patch && patch.referenceData)) return
      toast.show(REFERENCE_FAILED, { tone: 'err' })
    },
  })
  const saveReferenceOnce = useSingleFlight<ConsentPatch>(saveReference.mutate)
  const changeReference = (next: boolean) => {
    if (saveReference.isPending) return
    if (next) {
      setReferenceOpen(true)
      return
    }
    saveReferenceOnce({ referenceData: false })
  }
  const saveAiTransfer = useMutation({
    mutationFn: (patch: ConsentPatch) => mePatchConsents(patch),
    onSuccess: (next) => {
      queryClient.setQueryData(['consents'], next)
      setAiOffOpen(false)
    },
    onError: async (error) => {
      setAiOffOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['consents'] })
      if (unread('consents', error)) return toast.show(SAVE_UNCONFIRMED, { tone: 'err' })
      const kept = queryClient.getQueryData<Consent>(['consents'])
      if (kept && !kept.aiTransfer?.at) return
      toast.show(AI_TRANSFER_FAILED, { tone: 'err' })
    },
    onSettled: () => {
      aiOffSending.current = false
    },
  })
  useEffect(() => {
    if (!saveAiTransfer.isPending) {
      setAiWaitVisible(false)
      return
    }
    const timer = setTimeout(() => setAiWaitVisible(true), AI_TRANSFER_WAIT_NOTICE_MS)
    return () => clearTimeout(timer)
  }, [saveAiTransfer.isPending])
  const saveAiNotice = useMutation({
    mutationFn: () => mePatchConsents({ aiTransfer: true, aiTransferVersion: AI_NOTICE_VERSION }),
    onSuccess: (next) => {
      queryClient.setQueryData(['consents'], next)
      setAiNoticeOpen(false)
    },
  })
  const saveAiNoticeOnce = useSingleFlight<void>(saveAiNotice.mutate)
  const personal = session?.user.accountType !== 'EMPLOYER'
  const aiOn = Boolean(consents.data?.aiTransfer?.at)
  const changeAiTransfer = (next: boolean) => {
    if (aiOffSending.current || saveAiTransfer.isPending || saveAiNotice.isPending) return
    if (next) {
      if (personal) return
      setAiNoticeOpen(true)
      return
    }
    setAiOffOpen(true)
  }
  const confirmAiOff = () => {
    if (aiOffSending.current) return
    aiOffSending.current = true
    saveAiTransfer.mutate({ aiTransfer: false })
  }
  const showReference = Boolean(
    sections.agent &&
      consents.data &&
      (consents.data.referenceConsent?.available || consents.data.referenceData),
  )
  const showAiGroup = Boolean(
    sections.aiTransfer && (consents.isLoading || consents.isError || consents.data || showReference),
  )
  const aiOffBody = personal
    ? botAiSwitchLive()
      ? AI_TRANSFER_OFF_BODY_PERSONAL_APP
      : AI_TRANSFER_OFF_BODY_PERSONAL_BASE
    : AI_TRANSFER_OFF_BODY_EMPLOYER
  const settings = readFailed(settingsQuery) ? undefined : settingsQuery.data
  const consentData = readFailed(consents) ? undefined : consents.data
  const patch = (next: Partial<Settings>) => {
    const key = JSON.stringify(next)
    if (saving.current.has(key)) return
    saving.current.add(key)
    saveSettings.mutate(next)
  }
  const blockedRow = (
    <Link to="/settings/blocked" className="set-row">
      <span className="set-copy">
        <span className="b1">{BLOCKED_COPY.title}</span>
      </span>
      <span className="b2 t3">{blockedCount(blocks.data?.page.total ?? blocks.data?.data.length)}</span>
      <Icon name="next" size={18} className="t3" />
    </Link>
  )
  const name = session?.user.displayName ?? ''
  const login = LOGIN_LABEL[account.data?.provider ?? ''] ?? ''
  return (
    <main className="page settings my-layout">
      <MySide />
      <div className="my-main">
        <h1 className="h1">{SETTINGS_LABELS.title}</h1>
        {readFailed(settingsQuery) ? <ErrorState boxed title={SETTINGS_LOAD_ERROR} onRetry={() => void settingsQuery.refetch()} /> : null}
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
            {showAiGroup ? (
              <section className="set-group">
                <h2 className="b2 w7 t3">{SETTINGS_GROUPS.agent}</h2>
                <div className="box">
                  {consents.isLoading ? <Skeleton rows={1} /> : null}
                  {readFailed(consents) ? (
                    <ErrorState boxed title={SETTINGS_LOAD_ERROR} onRetry={() => void consents.refetch()} />
                  ) : null}
                  {consentData ? (
                    personal ? (
                      aiOn ? (
                        <SettingsSwitch
                          label={AI_TRANSFER_LABEL}
                          sub={AI_TRANSFER_DESCRIPTION_PERSONAL}
                          checked={aiOn}
                          onChange={changeAiTransfer}
                        />
                      ) : (
                        <SettingsRow
                          label={AI_TRANSFER_LABEL}
                          sub={
                            botAiSwitchLive()
                              ? `${AI_TRANSFER_DESCRIPTION_PERSONAL} ${AI_TRANSFER_APP_ON_HINT}`
                              : AI_TRANSFER_DESCRIPTION_PERSONAL
                          }
                        >
                          <span className="b2 t3">{AI_TRANSFER_STATE_OFF}</span>
                        </SettingsRow>
                      )
                    ) : (
                      <SettingsSwitch
                        label={AI_TRANSFER_LABEL}
                        sub={AI_TRANSFER_DESCRIPTION}
                        checked={aiOn}
                        onChange={changeAiTransfer}
                      />
                    )
                  ) : null}
                  {showReference ? (
                    <SettingsSwitch
                      label={SETTINGS_LABELS.reference}
                      sub={CONSENT_COPY}
                      checked={consents.data?.referenceData === true}
                      onChange={changeReference}
                    />
                  ) : null}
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
                  {blockedRow}
                </div>
              </section>
            ) : null}
            {sections.hub ? null : <section className="box">{blockedRow}</section>}
            <section className="box">
              <a href={SUPPORT_MAIL} className="set-row">
                <span className="set-copy b1">{SETTINGS_LABELS.support}</span>
                <Icon name="next" size={18} className="t3" />
              </a>
              <Link to={hostHref('/terms')} className="set-row">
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
      {aiOffOpen ? (
        <ConfirmDialog
          title={AI_TRANSFER_OFF_TITLE}
          body={aiOffBody}
          confirmLabel={AI_TRANSFER_OFF_CONFIRM}
          busy={saveAiTransfer.isPending}
          busyLabel={AI_TRANSFER_OFF_PENDING}
          busyStatus={aiWaitVisible ? AI_TRANSFER_OFF_WAITING : ''}
          lockWhileBusy
          onConfirm={confirmAiOff}
          onClose={() => setAiOffOpen(false)}
        />
      ) : null}
      {aiNoticeOpen ? (
        <Suspense fallback={null}>
          <AiNoticeDialog
            pending={saveAiNotice.isPending}
            failed={saveAiNotice.isError}
            onConfirm={() => saveAiNoticeOnce()}
            onClose={() => setAiNoticeOpen(false)}
          />
        </Suspense>
      ) : null}
      {referenceOpen ? (
        <ReferenceDialog
          title={REFERENCE_TITLE}
          rows={REFERENCE_ROWS}
          agreeLabel={REFERENCE_AGREE}
          declineLabel={REFERENCE_DECLINE}
          onAgree={() => {
            setReferenceOpen(false)
            saveReferenceOnce({ referenceData: true, referenceDataVersion: REFERENCE_VERSION })
          }}
          onClose={() => setReferenceOpen(false)}
        />
      ) : null}
      <Toast message={toast.message} tone={toast.tone} action={toast.action} />
    </main>
  )
}

export default SettingsPage
