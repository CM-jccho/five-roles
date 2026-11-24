import { useState, type FormEvent } from 'react'
import type { AppApi } from '../lib/useApp'
import { roleName } from '../data/roles'
import { CloseIcon } from './Icons'

interface SettingsDialogProps {
  app: AppApi
  onClose: () => void
}

export function SettingsDialog({ app, onClose }: SettingsDialogProps) {
  const { t, lang, state, notify, connecting } = app
  const profile = state.profile
  const [url, setUrl] = useState(state.settings.supabaseUrl)
  const [key, setKey] = useState(state.settings.supabaseKey)
  const [confirmReset, setConfirmReset] = useState(false)

  const connect = async (event: FormEvent) => {
    event.preventDefault()
    if (!url.trim() || !key.trim()) return
    const result = await app.connect(url.trim(), key.trim())
    if (result.ok) notify(t('settings.connectedOk'))
    else notify(t('settings.connectFailed'), 'error')
  }

  return (
    <>
      <div className="dialog-head">
        <h2 id="settings-title">{t('settings.title')}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}>
          <CloseIcon />
        </button>
      </div>
      <div className="dialog-body dialog-scroll">
        <section className="settings-section">
          <h3>{t('settings.account')}</h3>
          {profile ? (
            <div className="status-line">
              <span className={`role-square role-square-${profile.role}`} aria-hidden="true" />
              {t('feed.anonymous')} {roleName(profile.role, lang)} #{profile.handleSeed}
              {profile.nickname ? ` (${profile.nickname})` : ''}
            </div>
          ) : null}
          <div className="status-line" style={{ marginTop: 6 }}>
            <span className={`status-dot ${state.settings.connected ? 'status-dot-on' : ''}`} aria-hidden="true" />
            {state.settings.connected ? t('settings.connected') : t('settings.local')}
          </div>
          <div className="status-line" style={{ marginTop: 6 }}>
            {t('settings.google')}: {state.settings.connected ? t('settings.googleOn') : t('settings.googleOff')}
          </div>
        </section>

        <section className="settings-section">
          <h3>{t('settings.language')}</h3>
          <div className="lang-switch" role="group" aria-label={t('settings.language')}>
            <button type="button" className="lang-button" aria-pressed={lang === 'ko'} onClick={() => app.setLang('ko')}>
              한국어
            </button>
            <button type="button" className="lang-button" aria-pressed={lang === 'en'} onClick={() => app.setLang('en')}>
              English
            </button>
          </div>
        </section>

        <section className="settings-section">
          <h3>{t('settings.supabase')}</h3>
          <p className="dialog-note" style={{ marginTop: 0 }}>
            {t('settings.supabaseNote')}
          </p>
          <form onSubmit={connect}>
            <div className="settings-grid">
              <div>
                <label className="field-label" htmlFor="sb-url">
                  {t('settings.url')}
                </label>
                <input
                  id="sb-url"
                  className="input"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://xxxx.supabase.co"
                  inputMode="url"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="sb-key">
                  {t('settings.key')}
                </label>
                <input
                  id="sb-key"
                  className="input"
                  value={key}
                  onChange={(event) => setKey(event.target.value)}
                  placeholder="eyJhbGciOi..."
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="connect-row">
              <button type="submit" className="button" disabled={connecting || !url.trim() || !key.trim()}>
                {connecting ? t('settings.testing') : t('settings.connect')}
              </button>
              {state.settings.connected ? (
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => {
                    app.disconnect()
                    setKey('')
                    notify(t('settings.local'))
                  }}
                >
                  {t('settings.disconnect')}
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="settings-section">
          <h3>{t('settings.demo')}</h3>
          <p className="dialog-note" style={{ marginTop: 0 }}>
            {t('settings.demoNote')}
          </p>
          <button type="button" className="button button-quiet" onClick={() => app.advanceHour()}>
            {t('settings.advance')}
          </button>
        </section>

        <section className="settings-section">
          <h3>{t('settings.data')}</h3>
          <p className="dialog-note" style={{ marginTop: 0 }}>
            {t('settings.resetNote')}
          </p>
          <button
            type="button"
            className="button danger-button"
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true)
                return
              }
              app.reset()
              notify(t('settings.resetDone'))
              onClose()
            }}
          >
            {confirmReset ? t('settings.resetConfirm') : t('settings.reset')}
          </button>
        </section>
      </div>
      <div className="dialog-foot">
        <button type="button" className="button button-quiet" onClick={onClose}>
          {t('settings.close')}
        </button>
      </div>
    </>
  )
}
