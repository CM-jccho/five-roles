import type { AppApi } from '../lib/useApp'
import { MAX_SLOTS } from '../lib/slots'
import { clockCountdown } from '../lib/time'
import { roleName } from '../data/roles'
import { ChevronDownIcon, PersonIcon } from './Icons'

interface TopBarProps {
  app: AppApi
  onOpenProfile: () => void
  onOpenSettings: () => void
  navigate: (hash: string) => void
  showAccount: boolean
}

export function TopBar({ app, onOpenProfile, onOpenSettings, navigate, showAccount }: TopBarProps) {
  const { state, t, lang, now } = app
  const profile = state.profile
  const slots = state.slots
  const countdown = slots.nextRefillAt == null ? null : clockCountdown(slots.nextRefillAt - now)
  const slotLabel = t('feed.slotsLeft') + ' ' + slots.count + t('common.of') + MAX_SLOTS + (countdown ? ', ' + t('feed.nextRefill') + ' ' + countdown : '')

  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <a className="brand" href="#/" onClick={(event) => { event.preventDefault(); navigate('#/') }}>
          <span className="brand-word">FIVE</span>
          <span className="brand-line">{t('brand.line')}</span>
        </a>
        <div className="topbar-right">
          {showAccount && profile ? (
            <>
              <button
                type="button"
                className="slot-meter"
                onClick={onOpenProfile}
                aria-label={slotLabel}
                title={slotLabel}
              >
                <span className="slot-dots" aria-hidden="true">
                  {Array.from({ length: MAX_SLOTS }, (_, index) => (
                    <span key={index} className={index < slots.count ? 'slot-dot slot-dot-filled' : 'slot-dot'} />
                  ))}
                </span>
                <span className="slot-time">{countdown ?? t('feed.full')}</span>
              </button>
              <button
                type="button"
                className="role-badge"
                onClick={onOpenProfile}
                aria-label={t('nav.menu') + ', ' + roleName(profile.role, lang)}
              >
                <span className={`role-square role-square-${profile.role}`} aria-hidden="true" />
                <span>{roleName(profile.role, lang)}</span>
                <ChevronDownIcon size={12} />
              </button>
              <button
                type="button"
                className="avatar-button"
                onClick={onOpenProfile}
                aria-label={t('nav.menu')}
              >
                <PersonIcon size={17} />
              </button>
            </>
          ) : null}
          <div className="lang-switch" role="group" aria-label={t('nav.language')}>
            <button
              type="button"
              className="lang-button"
              aria-pressed={lang === 'ko'}
              onClick={() => app.setLang('ko')}
            >
              KO
            </button>
            <button
              type="button"
              className="lang-button"
              aria-pressed={lang === 'en'}
              onClick={() => app.setLang('en')}
            >
              EN
            </button>
          </div>
          {showAccount ? (
            <button type="button" className="icon-button" onClick={onOpenSettings} aria-label={t('nav.settings')}>
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false">
                <circle cx="10" cy="10" r="2.5" />
                <path d="M10 3v1.7M10 15.3V17M3 10h1.7M15.3 10H17M5.1 5.1l1.2 1.2M13.7 13.7l1.2 1.2M14.9 5.1l-1.2 1.2M6.3 13.7l-1.2 1.2" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  )
}
