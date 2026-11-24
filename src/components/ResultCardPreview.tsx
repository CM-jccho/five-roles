import type { Lang, Role } from '../data/types'
import { ROLES, roleName } from '../data/roles'
import { resultCopy, toPercentages } from '../data/diagnosis'

interface ResultCardProps {
  role: Role
  scores: Record<Role, number>
  lang: Lang
  handleSeed: number
  label: string
}

export function ResultCard({ role, scores, lang, handleSeed, label }: ResultCardProps) {
  const pct = toPercentages(scores)
  const copy = resultCopy(role, lang)
  const order = [...ROLES].sort((a, b) => pct[b] - pct[a] || (a === role ? -1 : b === role ? 1 : 0))
  return (
    <figure
      className={`result-card role-${role}`}
      role="img"
      aria-label={`${label}: ${roleName(role, lang)} ${pct[role]}%`}
    >
      <div className="card-top">
        <span className="card-mark">FIVE</span>
        <span>{lang === 'ko' ? '역할 진단' : 'Role check'}</span>
      </div>
      <p className="card-kicker">{lang === 'ko' ? '대표 역할' : 'Main role'}</p>
      <p className="card-role">{roleName(role, lang)}</p>
      {lang === 'ko' ? <p className="card-role-en">{roleName(role, 'en')}</p> : null}
      <p className="card-headline">{copy.headline}</p>
      <div className="card-bars">
        {order.map((item) => (
          <div className="card-bar-row" key={item}>
            <span>{roleName(item, lang)}</span>
            <span className="card-bar-track">
              <span
                className={item === role ? 'card-bar-fill card-bar-fill-top' : 'card-bar-fill'}
                style={{ width: `${pct[item]}%`, display: 'block' }}
              />
            </span>
            <span className="card-bar-pct">{pct[item]}%</span>
          </div>
        ))}
      </div>
      <p className="card-mission">
        <span>{lang === 'ko' ? '첫 미션' : 'First mission'}</span>
        {copy.mission}
      </p>
      <div className="card-tags">
        {copy.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <div className="card-foot">
        <span>
          {lang === 'ko' ? '익명의' : 'Anonymous'} {roleName(role, lang)} #{handleSeed}
        </span>
        <span>{lang === 'ko' ? '다섯 역할, 익명 노하우' : 'Five roles'}</span>
      </div>
    </figure>
  )
}
