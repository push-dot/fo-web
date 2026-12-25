import type { PostingView } from '../../../shared/api/mock'
import { workConditionLines } from '../api'
import { koreaDay } from '../../../shared/utils/format'

const longDate = (iso: string | null) => {
  if (!iso) return null
  const [year, month, day] = koreaDay(iso).split('-').map(Number)
  if (!year || !month || !day) return null
  return `${year}년 ${month}월 ${day}일`
}

const PostingSections = ({ posting }: { posting: PostingView }) => {
  const duties = posting.description.split('\n').map((line) => line.trim()).filter(Boolean)
  const conditions = workConditionLines(posting.workConditions)
  const deadline = longDate(posting.deadline)
  return (
    <>
      {duties.length ? (
        <section className="section">
          <h2 className="sect">하는 일</h2>
          <ul className="b1 t2">
            {duties.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {posting.requirements.length ? (
        <section className="section">
          <h2 className="sect">자격 요건</h2>
          <ul className="b1 t2">
            {posting.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {posting.preferred?.length ? (
        <section className="section">
          <h2 className="sect">우대 사항</h2>
          <ul className="b1 t2">
            {posting.preferred.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {conditions.length || deadline ? (
        <section className="section">
          <h2 className="sect">근무 조건</h2>
          <div className="card cond b1">
            {conditions.map((line, index) => {
              const split = line.indexOf(' · ')
              const label = split >= 0 ? line.slice(0, split) : ''
              const value = split >= 0 ? line.slice(split + 3) : line
              return (
                <span key={`${line}-${index}`} className="cond-row">
                  <span className="t3">{label}</span>
                  <span>{value}</span>
                </span>
              )
            })}
            {deadline ? (
              <span className="cond-row">
                <span className="t3">마감</span>
                <span>{deadline}</span>
              </span>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  )
}

export default PostingSections
