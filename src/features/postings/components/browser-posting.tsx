import { EMPLOYMENT_TYPES } from '../api'
import { brandColor, careerLabel } from '@push/shared'
import { brandGradient } from '../../../shared/utils/brand/brand'
import { Link } from 'react-router-dom'
import { assetUrl } from '../../../shared/api/client'
import { dDay } from '../../../shared/utils/format'
import type { PostingView } from '../../../shared/api/mock'
import Icon from '../../../shared/ui/icon'
import Toast from '../../../shared/ui/toast'
import type { ToastTone } from '../../../shared/ui/types'
import PostingActions from './posting-actions'
import PostingSections from './posting-sections'
import { NAV } from '../../../app/constants'

const BrowserPosting = ({ posting, message, tone, onToast }: { posting: PostingView; message: string | null; tone?: ToastTone; onToast: (text: string, options?: { tone: 'err' }) => void }) => {
  const dday = dDay(posting.deadline)
  const career = careerLabel(posting)
  const employment = EMPLOYMENT_TYPES.find((item) => item.key === posting.employmentType)?.label
  return (
    <main className="page browser-posting">
      <Link to="/jobs" className="back b2">
        <Icon name="back" size={18} width={2.2} />
        {NAV.jobs}
      </Link>
      <div className="job-detail">
        <div className="split-sections">
          <div className="cover" style={{ background: posting.imageUrl ? undefined : brandGradient(brandColor(posting.company)) }}>
            {posting.imageUrl ? <img src={assetUrl(posting.imageUrl)} alt="" /> : [...posting.company][0]}
          </div>
          <header className="head">
            <div className="cover-meta">
              <span className="av co-mark" style={{ background: brandColor(posting.company) }}>
                {[...posting.company][0]}
              </span>
              <span className="b1 w7">{posting.company}</span>
              {posting.industry ? <span className="badge grey">{posting.industry}</span> : null}
            </div>
            <h1 className="h1">{posting.title}</h1>
            <p className="b1 t2">
              {[posting.location, career === '신입' ? career : `경력 ${career}`, employment].filter(Boolean).join(' · ')}
              {dday ? (
                <>
                  {' · '}
                  <span className="red w7">{dday}</span>
                </>
              ) : null}
            </p>
          </header>
          <div className="hr" />
          <PostingSections posting={posting} />
        </div>
        <PostingActions posting={posting} onToast={onToast} />
      </div>
      <Toast message={message} tone={tone} />
    </main>
  )
}

export default BrowserPosting
