import type { AppApi } from '../lib/useApp'
import { ROLES, roleLine, roleName } from '../data/roles'
import { levelInfo, streakDays } from '../lib/progress'
import { CloseIcon, PersonIcon } from './Icons'
import type { StringKey } from '../i18n/strings'

interface ProfileDialogProps {
  app: AppApi
  onClose: () => void
  navigate: (hash: string) => void
  onOpenSettings: () => void
}

export function ProfileDialog({ app, onClose, navigate, onOpenSettings }: ProfileDialogProps) {
  const { t, lang, state, notify } = app
  const profile = state.profile
  if (!profile) return null
  const info = levelInfo(profile.xp)
  const streak = streakDays(profile.activityDates)

  return (
    <>
      <div className="dialog-head">
        <h2 id="profile-dialog-title">{t('profile.menuTitle')}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}>
          <CloseIcon />
        </button>
      </div>
      <div className="dialog-body dialog-scroll">
        <div className="profile-head">
          <div className="profile-avatar" aria-hidden="true">
            <PersonIcon size={20} />
          </div>
          <div>
            <p className="profile-name">
              {t('feed.anonymous')} {roleName(profile.role, lang)} #{profile.handleSeed}
            </p>
            <p className="profile-handle">
              {profile.nickname ? profile.nickname : t('feed.anonymous')}
              {profile.email ? ` (${profile.email})` : ''}
            </p>
            <div className="xp-track" aria-hidden="true">
              <div className="xp-fill" style={{ width: `${Math.round(info.progress * 100)}%` }} />
            </div>
            <p className="profile-handle" style={{ marginTop: 4 }}>
              {t('profile.level')} {info.level} {t(info.titleKey as StringKey)}
              {info.next != null ? `, ${t('profile.nextLevel')} ${info.next - profile.xp} XP` : ''}
            </p>
          </div>
        </div>

        <div className="profile-stats">
          <div className="profile-stat">
            <p className="stat-value">{info.level}</p>
            <p className="stat-label">{t('profile.level')}</p>
          </div>
          <div className="profile-stat">
            <p className="stat-value">{profile.xp}</p>
            <p className="stat-label">{t('profile.xp')}</p>
          </div>
          <div className="profile-stat">
            <p className="stat-value">{streak}</p>
            <p className="stat-label">{t('profile.streak')}</p>
          </div>
        </div>

        <p className="section-label">{t('common.role')}</p>
        <div className="role-list">
          {ROLES.map((role) => (
            <button
              type="button"
              key={role}
              className="role-option"
              aria-current={profile.role === role}
              onClick={() => {
                app.setRole(role)
                notify(t('profile.roleChanged'))
                onClose()
              }}
            >
              <span className={`role-square role-square-${role}`} aria-hidden="true" style={{ marginTop: 6 }} />
              <span>
                <span className="role-option-name">
                  {roleName(role, lang)}
                  <small>{role === profile.role ? t('profile.current') : roleLine(role, lang)}</small>
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="profile-menu">
          <button
            type="button"
            className="menu-line"
            onClick={() => {
              onClose()
              navigate('#/me')
            }}
          >
            {t('profile.title')}
          </button>
          <button
            type="button"
            className="menu-line"
            onClick={() => {
              onClose()
              navigate('#/diagnosis')
            }}
          >
            {t('profile.diagnosisCta')}
            <span className="menu-value">{t('diag.yourRole')}</span>
          </button>
          <button
            type="button"
            className="menu-line"
            onClick={() => {
              onClose()
              onOpenSettings()
            }}
          >
            {t('profile.settingsCta')}
          </button>
        </div>
      </div>
    </>
  )
}
