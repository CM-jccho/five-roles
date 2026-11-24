import { useState, type FormEvent } from 'react'
import type { AppApi } from '../lib/useApp'
import { roleName } from '../data/roles'
import { clockCountdown } from '../lib/time'
import { MAX_SLOTS } from '../lib/slots'

export function Composer({ app }: { app: AppApi }) {
  const { t, lang, state, notify } = app
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [expanded, setExpanded] = useState(false)
  const profile = state.profile
  if (!profile) return null
  const countdown = state.slots.nextRefillAt == null ? null : clockCountdown(state.slots.nextRefillAt - app.now)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = app.publishPost(title, body)
    if (!result.ok) {
      notify(t(result.error === 'feed.needContent' ? 'feed.needContent' : 'feed.noSlots'), 'error')
      return
    }
    setTitle('')
    setBody('')
    setExpanded(false)
    notify(t('feed.posted'))
  }

  if (!expanded) {
    return (
      <div className="composer composer-collapsed">
        <button
          type="button"
          className="composer-open"
          aria-expanded={false}
          onClick={() => setExpanded(true)}
        >
          <span className="composer-who">
            <span className={`role-square role-square-${profile.role}`} aria-hidden="true" />
            {t('feed.anonymous')} {roleName(profile.role, lang)} #{profile.handleSeed}
          </span>
          <span className="composer-open-placeholder">{t('feed.composerTitlePlaceholder')}</span>
          <span className="composer-open-slot">
            {state.slots.count}/{MAX_SLOTS}
          </span>
        </button>
      </div>
    )
  }

  return (
    <form className="composer" onSubmit={submit} aria-label={t('feed.composerBody')}>
      <div className="composer-top">
        <span className="composer-who">
          <span className={`role-square role-square-${profile.role}`} aria-hidden="true" />
          {t('feed.anonymous')} {roleName(profile.role, lang)} #{profile.handleSeed}
        </span>
        <span className="composer-cost">{t('feed.slotCost')}</span>
      </div>
      <label className="visually-hidden" htmlFor="composer-title">
        {t('feed.composerTitle')}
      </label>
      <input
        id="composer-title"
        className="composer-title"
        value={title}
        maxLength={90}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('feed.composerTitlePlaceholder')}
      />
      <label className="visually-hidden" htmlFor="composer-body">
        {t('feed.composerBody')}
      </label>
      <textarea
        id="composer-body"
        className="composer-body"
        value={body}
        maxLength={900}
        onChange={(event) => setBody(event.target.value)}
        placeholder={t('feed.composerPlaceholder')}
        rows={3}
      />
      <div className="composer-foot">
        <span className="composer-meta">
          {t('feed.slotsLeft')} <strong>{state.slots.count}</strong>
          <span className="composer-next">{countdown ? `${t('feed.nextRefill')} ${countdown}` : t('feed.full')}</span>
        </span>
        <span className="composer-actions">
          <button type="button" className="button-link" onClick={() => setExpanded(false)}>
            {t('feed.cancel')}
          </button>
          <button type="submit" className="button" disabled={state.slots.count === 0}>
            {t('feed.publish')}
          </button>
        </span>
      </div>
    </form>
  )
}
