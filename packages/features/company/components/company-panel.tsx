import { IMAGE_MAX_BYTES, IMAGE_TOO_LARGE } from '@web/core/utils/image-limit'
import { brandColor } from '@push/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useMyCompany } from '../api/hooks'
import { changeCompanyLogo } from '../api/fetchers'
import { assetUrl } from '@web/core/api/client'
import { useSession } from '@web/core/session/use-session'
import { formatBno } from '../utils/verify-input'
import BusySpin from '@web/ui/busy-spin'
import Icon from '@web/ui/icon'
import Toast, { useToast } from '@web/ui/toast'
import UploadNote from '@web/ui/upload-note'
import { COMPANY_INDUSTRY, COMPANY_INTRO, COMPANY_LOCKED, COMPANY_LOGO, COMPANY_LOGO_ADMIN_ONLY, companyLogoError, COMPANY_NO_HUB, COMPANY_REPRESENTATIVE, COMPANY_UNVERIFIED, COMPANY_VERIFIED, COMPANY_WEBSITE } from '../constants'
import { readFailed } from '@web/core/utils/server-reason'
import { PICTURE_UPLOADS_OFF_NOTICE } from '@web/core/config/masking'
import { usePicturesOff } from '@web/core/utils/pictures-off'

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
)

const CompanyPanel = () => {
  const session = useSession()
  const companyId = session?.user.companyId
  const query = useMyCompany({ enabled: Boolean(companyId) })
  const queryClient = useQueryClient()
  const toast = useToast()
  const noteId = useId()
  const picturesOff = usePicturesOff()
  const file = useRef<HTMLInputElement>(null)
  const logo = useMutation({
    mutationFn: changeCompanyLogo,
    onSuccess: (company) => queryClient.setQueryData(['company', 'me'], company),
    onError: (error) => {
      toast.show(companyLogoError(error), { tone: 'err' })
      void queryClient.invalidateQueries({ queryKey: ['company', 'me'] })
    },
  })
  if (!companyId) {
    return (
      <section className="stack">
        <p className="b1">{COMPANY_UNVERIFIED}</p>
        <Link to="/employer/verify" className="text-link">
          사업자 인증
        </Link>
      </section>
    )
  }
  if (readFailed(query)) return <p className="b2 t3">회사 정보를 불러오지 못했어요.</p>
  if (!query.data) return <p className="b2 t3" aria-busy="true">회사 정보를 불러오고 있어요.</p>
  const company = query.data
  const logoSrc = assetUrl(company.logoUrl)
  const sub = [company.industry, company.website].filter(Boolean).join(' · ')
  return (
    <section className="stack company-panel">
      <div className="box company-hero">
        {logoSrc ? (
          <img className="av" src={logoSrc} alt="" />
        ) : (
          <span className="av" style={{ background: brandColor(company.name) }}>
            {[...company.name][0]}
          </span>
        )}
        <span className="company-name">
          <span className="h2">{company.legalName ?? company.name}</span>
          {sub ? <span className="b2 t3">{sub}</span> : null}
        </span>
        {company.role === 'ADMIN' ? (
          <>
            <span className="company-logo-action">
              {picturesOff ? (
                <span className="c1 t3" role="status">{PICTURE_UPLOADS_OFF_NOTICE}</span>
              ) : (
                <>
                  <button type="button" className="btn sec sm" aria-busy={logo.isPending} disabled={logo.isPending} aria-describedby={noteId} onClick={() => file.current?.click()}>
                    {logo.isPending ? <BusySpin /> : <Icon name="image" size={16} />}
                    {COMPANY_LOGO}
                  </button>
                  <UploadNote id={noteId} className="c1 t3" />
                </>
              )}
            </span>
            <input
              ref={file}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              aria-describedby={noteId}
              onChange={(event) => {
                const picked = event.target.files?.[0]
                event.target.value = ''
                if (picked && picked.size > IMAGE_MAX_BYTES) toast.show(IMAGE_TOO_LARGE, { tone: 'err' })
                else if (picked) logo.mutate(picked)
              }}
            />
          </>
        ) : (
          <span className="c1 t3">{COMPANY_LOGO_ADMIN_ONLY}</span>
        )}
      </div>
      <dl className="box facts">
        <Fact label="사업자등록번호">
          <span className="num">{formatBno(company.bNo)}</span>
          {company.verifiedAt ? <span className="badge green">{COMPANY_VERIFIED}</span> : null}
        </Fact>
        {company.representativeName ? <Fact label={COMPANY_REPRESENTATIVE}>{company.representativeName}</Fact> : null}
        {company.industry ? (
          <Fact label={COMPANY_INDUSTRY}>
            <span className="chip">{company.industry}</span>
          </Fact>
        ) : null}
        {company.website ? <Fact label={COMPANY_WEBSITE}>{company.website}</Fact> : null}
        {company.intro ? (
          <Fact label={COMPANY_INTRO}>
            <span className="t2">{company.intro}</span>
          </Fact>
        ) : null}
      </dl>
      <p className="c1 t3">
        {COMPANY_LOCKED} {COMPANY_NO_HUB}
      </p>
      <Toast message={toast.message} tone={toast.tone} />
    </section>
  )
}

export default CompanyPanel
