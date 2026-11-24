import { useState } from 'react'
import type { AppApi } from '../lib/useApp'
import { ROLES, roleLine, roleName } from '../data/roles'
import { ArrowLeftIcon } from './Icons'

interface WelcomeProps {
  app: AppApi
  onDiagnosis: () => void
  onChooseRole: (name: string) => void
}

export function Welcome({ app, onDiagnosis, onChooseRole }: WelcomeProps) {
  const { t, lang, state, notify } = app
  const [name, setName] = useState('')

  const startGoogle = async () => {
    const result = await app.googleSignIn()
    if (!result.ok) notify(t('welcome.googleOff'), 'error')
  }

  return (
    <main className="shell">
      <section className="welcome">
        <div className="welcome-grid">
          <div>
            <p className="welcome-mark">{t('welcome.mark')}</p>
            <h1>{t('welcome.headline')}</h1>
            <p className="welcome-sentence">{t('welcome.sentence')}</p>
            <div className="welcome-actions">
              <button type="button" className="button button-accent" onClick={onDiagnosis}>
                {t('welcome.diagnosis')}
                <span className="welcome-time">{t('welcome.diagnosisTime')}</span>
              </button>
              <button type="button" className="button button-quiet" onClick={() => onChooseRole(name)}>
                {t('welcome.browse')}
              </button>
            </div>

            <div className="login-block">
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  onChooseRole(name)
                }}
              >
                <label className="field-label" htmlFor="welcome-name">
                  {t('welcome.loginLabel')}
                </label>
                <div className="login-row">
                  <input
                    id="welcome-name"
                    className="input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t('welcome.loginPlaceholder')}
                    autoComplete="nickname"
                  />
                  <button type="submit" className="button button-quiet">
                    {t('welcome.enter')}
                  </button>
                </div>
              </form>
              <button
                type="button"
                className="google-button"
                onClick={startGoogle}
                disabled={!state.settings.connected}
                aria-describedby="google-note"
              >
                <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path fill="currentColor" d="M10 8.7v2.6h3.7c-.2 1-1.3 2.8-3.7 2.8a4.1 4.1 0 0 1 0-8.2c1.2 0 2 .5 2.5 1l1.7-1.7A6.6 6.6 0 0 0 10 3.4a6.6 6.6 0 1 0 0 13.2c3.8 0 6.3-2.7 6.3-6.4 0-.5 0-.9-.1-1.2H10Z" />
                </svg>
                {t('welcome.google')}
              </button>
              <p className="login-note" id="google-note">
                {state.settings.connected ? t('welcome.anonNote') : t('welcome.googleOff')}
              </p>
            </div>
          </div>

          <aside className="welcome-index" aria-labelledby="role-index-title">
            <div className="index-head">
              <h2 id="role-index-title">{t('welcome.indexTitle')}</h2>
              <p className="index-note">{t('welcome.indexNote')}</p>
            </div>
            <ol>
              {ROLES.map((role, index) => (
                <li className="index-row reveal" key={role} style={{ animationDelay: `${index * 60}ms` }}>
                  <span className="index-num">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <div className="index-role">
                      <strong>{roleName(role, lang)}</strong>
                      <span>{lang === 'ko' ? roleName(role, 'en') : roleName(role, 'ko')}</span>
                    </div>
                    <p className="index-line">{roleLine(role, lang)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
        <p className="welcome-foot">{t('welcome.anonNote')}</p>
      </section>
    </main>
  )
}

interface RolePickerProps {
  app: AppApi
  open: boolean
  onClose: () => void
  name: string
  onStart: (role: (typeof ROLES)[number]) => void
}

export function RolePicker({ app, open, onClose, name, onStart }: RolePickerProps) {
  const { t, lang } = app
  const [selected, setSelected] = useState<(typeof ROLES)[number]>('builder')
  if (!open) return null
  return (
    <>
      <div className="dialog-head">
        <h2 id="role-picker-title">{t('rolePicker.title')}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}>
          <ArrowLeftIcon size={18} />
        </button>
      </div>
      <div className="dialog-body">
        <p className="dialog-note" style={{ marginTop: 0 }}>{t('rolePicker.note')}</p>
        <div className="role-list">
          {ROLES.map((role) => (
            <button
              type="button"
              key={role}
              className="role-option"
              aria-current={selected === role}
              onClick={() => setSelected(role)}
            >
              <span className={`role-square role-square-${role}`} aria-hidden="true" style={{ marginTop: 6 }} />
              <span>
                <span className="role-option-name">
                  {roleName(role, lang)}
                  <small>{role}</small>
                </span>
                <span className="role-option-line">{roleLine(role, lang)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="dialog-foot">
        <button type="button" className="button" onClick={() => onStart(selected)}>
          {t('rolePicker.confirm')}
          {name.trim() ? ` (${name.trim()})` : ''}
        </button>
      </div>
    </>
  )
}
