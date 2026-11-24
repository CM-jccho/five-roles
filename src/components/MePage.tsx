import type { AppApi } from '../lib/useApp'
import { ROLES, roleName } from '../data/roles'
import { badgesFor, levelInfo, roleCredits, streakDays, weeklyCredits } from '../lib/progress'
import { shortDate } from '../lib/time'
import { toPercentages } from '../data/diagnosis'
import type { StringKey } from '../i18n/strings'

interface MePageProps {
  app: AppApi
  navigate: (hash: string) => void
  onOpenSettings: () => void
}

export function MePage({ app, navigate, onOpenSettings }: MePageProps) {
  const { t, lang, state } = app
  const profile = state.profile
  if (!profile) return null
  const info = levelInfo(profile.xp)
  const streak = streakDays(profile.activityDates)
  const badges = badgesFor(state.posts, state.comments)
  const weekly = weeklyCredits(state.posts, state.comments, Date.now(), true)
  const credits = roleCredits(state.posts, state.comments)
  const myPosts = state.posts.filter((post) => post.mine)
  const savedPosts = state.posts.filter((post) => post.bookmarked)
  const diagnosisPct = profile.diagnosis ? toPercentages(profile.diagnosis.scores) : null
  const board = [...app.seedBoard]
    .map((row) => ({ ...row, count: row.count + weekly[row.role] }))
    .sort((a, b) => b.count - a.count)

  return (
    <main className="shell">
      <div className="me me-shell">
        <header className="me-head">
          <div className="me-identity">
            <h1>{t('profile.title')}</h1>
            <p>
              {t('feed.anonymous')} {roleName(profile.role, lang)} #{profile.handleSeed}
              {profile.nickname ? ` (${profile.nickname})` : ''}
            </p>
          </div>
          <div>
            <span className={`me-role role-${profile.role}`}>
              <span className={`role-square role-square-${profile.role}`} aria-hidden="true" />
              {roleName(profile.role, lang)}
            </span>
            <p className="profile-handle">
              {t('profile.since')} {shortDate(profile.joinedAt, lang)}
            </p>
          </div>
        </header>

        <div className="me-stats">
          <div className="me-stat">
            <p className="stat-value">
              {info.level} <span className="stat-label">{t(info.titleKey as StringKey)}</span>
            </p>
            <p className="stat-label">{t('profile.level')}</p>
          </div>
          <div className="me-stat">
            <p className="stat-value">{profile.xp}</p>
            <p className="stat-label">
              {t('profile.xp')}
              {info.next != null ? `, ${t('profile.nextLevel')} ${info.next - profile.xp}` : ''}
            </p>
          </div>
          <div className="me-stat">
            <p className="stat-value">
              {streak}{' '}
              <span className="stat-label">
                {lang === 'ko' ? t('profile.streakDays') : streak === 1 ? 'day' : 'days'}
              </span>
            </p>
            <p className="stat-label">{t('profile.streak')}</p>
          </div>
          <div className="me-stat">
            <p className="stat-value">{profile.diagnosis && diagnosisPct ? `${diagnosisPct[profile.diagnosis.top]}%` : t('profile.noDiagnosis')}</p>
            <p className="stat-label">{t('diag.yourRole')}</p>
          </div>
        </div>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.roleXp')}</h2>
            <span className="me-section-note">{t('profile.roleXpNote')}</span>
          </div>
          <div className="role-xp-list">
            {ROLES.map((role) => {
              const roleInfo = levelInfo(profile.xpByRole[role])
              return (
                <div className="role-xp-row" key={role}>
                  <span className="role-xp-name">
                    <span className={`role-square role-square-${role}`} aria-hidden="true" />
                    {roleName(role, lang)}
                  </span>
                  <span className="role-xp-meta">
                    {t('profile.level')} {roleInfo.level} {t(roleInfo.titleKey as StringKey)}
                  </span>
                  <span className="role-xp-value">{profile.xpByRole[role]} XP</span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.badges')}</h2>
            <span className="me-section-note">{t('profile.badgeLocked')}</span>
          </div>
          <div className="badge-grid">
            {badges.map((badge) => (
              <div className={badge.earned ? 'badge badge-earned' : 'badge'} key={badge.id}>
                <div className="badge-head">
                  <span className="badge-name">{t(badge.nameKey as StringKey)}</span>
                  <span className="badge-state">
                    {badge.earned
                      ? t('profile.badgeEarned')
                      : `${t('badge.progress')} ${
                          badge.id === 'all'
                            ? `${Math.round(badge.progress * 5)}/5`
                            : badge.id === 'cross'
                              ? `${Math.round(badge.progress)}/1`
                              : `${Math.round(badge.progress * 2)}/2`
                        }`}
                  </span>
                </div>
                <p className="badge-desc">{t(badge.descKey as StringKey)}</p>
                <div className="badge-progress" aria-hidden="true">
                  <div className="badge-progress-fill" style={{ width: `${Math.round(badge.progress * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.weeklyBoard')}</h2>
            <span className="me-section-note">{t('feed.weeklyNote')}</span>
          </div>
          <table className="board">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{t('profile.boardRole')}</th>
                <th scope="col">{t('profile.boardCount')}</th>
                <th scope="col">{t('profile.boardTop')}</th>
              </tr>
            </thead>
            <tbody>
              {board.map((row, index) => (
                <tr key={row.role}>
                  <td className="num">{index + 1}</td>
                  <td>
                    <span className={`post-role post-role-${row.role}`}>{roleName(row.role, lang)}</span>
                  </td>
                  <td className="num">
                    {row.count}
                    {weekly[row.role] > 0 ? ` (+${weekly[row.role]})` : ''}
                  </td>
                  <td>
                    {t('feed.anonymous')} {roleName(row.role, lang)} #{row.topSeed}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.roleHistory')}</h2>
            <span className="me-section-note">
              {t('profile.current')}: {roleName(profile.role, lang)}
            </span>
          </div>
          <div className="history">
            {[...profile.roleHistory].reverse().map((entry, index) => (
              <div className="history-row" key={`${entry.at}-${index}`}>
                <span className="history-role">
                  <span className={`role-square role-square-${entry.role}`} aria-hidden="true" />
                  {roleName(entry.role, lang)}
                  {index === 0 ? <span className="mine-mark">{t('profile.current')}</span> : null}
                </span>
                <span className="history-date">{shortDate(entry.at, lang)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.bookmarks')}</h2>
            <span className="me-section-note">{savedPosts.length}</span>
          </div>
          {savedPosts.length === 0 ? (
            <p className="empty">{t('profile.noBookmarks')}</p>
          ) : (
            savedPosts.map((post) => (
              <button type="button" className="my-post" key={post.id} onClick={() => navigate('#/')}>
                <span className="my-post-title">{lang === 'en' && post.titleEn ? post.titleEn : post.title}</span>
                <span className="my-post-meta">
                  {roleName(post.role, lang)} {post.upvotes} {t('feed.upvote')}
                </span>
              </button>
            ))
          )}
        </section>

        <section className="me-section">
          <div className="me-section-head">
            <h2>{t('profile.myPosts')}</h2>
            <span className="me-section-note">
              {ROLES.map((role) => (credits[role] > 0 ? `${roleName(role, lang)} ${credits[role]}` : null))
                .filter(Boolean)
                .join('  ')}
            </span>
          </div>
          {myPosts.length === 0 ? (
            <p className="empty">{t('profile.noPosts')}</p>
          ) : (
            myPosts.map((post) => (
              <button type="button" className="my-post" key={post.id} onClick={() => navigate('#/')}>
                <span className="my-post-title">{lang === 'en' && post.titleEn ? post.titleEn : post.title}</span>
                <span className="my-post-meta">
                  {roleName(post.role, lang)} {post.upvotes} {t('feed.upvote')}
                </span>
              </button>
            ))
          )}
        </section>

        <div className="me-actions">
          <button type="button" className="button button-accent" onClick={() => navigate('#/diagnosis')}>
            {t('profile.diagnosisCta')}
          </button>
          {profile.diagnosis ? (
            <button type="button" className="button button-quiet" onClick={() => navigate('#/diagnosis?card')}>
              {t('profile.diagnosisCard')}
            </button>
          ) : null}
          <button type="button" className="button button-quiet" onClick={onOpenSettings}>
            {t('profile.settingsCta')}
          </button>
          <button type="button" className="button-link" onClick={() => navigate('#/')}>
            {t('nav.feed')}
          </button>
        </div>
      </div>
    </main>
  )
}
