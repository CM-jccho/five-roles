import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Role } from '../data/types'
import { ROLES, roleName } from '../data/roles'
import { QUESTIONS, resultCopy, scoreDiagnosis, toPercentages, topRole } from '../data/diagnosis'
import type { AppApi } from '../lib/useApp'
import { downloadResultCard } from '../lib/resultCard'
import { ResultCard } from './ResultCardPreview'
import { ArrowLeftIcon, DownloadIcon } from './Icons'

interface DiagnosisPageProps {
  app: AppApi
  navigate: (hash: string) => void
}

type Stage = 'intro' | 'survey' | 'result'

export function DiagnosisPage({ app, navigate }: DiagnosisPageProps) {
  const { t, lang, state, notify } = app
  const wantsCard = window.location.hash.includes('card')
  const prior = state.profile?.diagnosis ?? null
  const [stage, setStage] = useState<Stage>(wantsCard && prior ? 'result' : 'intro')
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [scores, setScores] = useState<Record<Role, number> | null>(wantsCard && prior ? prior.scores : null)
  const [name, setName] = useState(state.profile?.nickname ?? '')
  const [saving, setSaving] = useState(false)
  const [draftSeed] = useState(() => state.profile?.handleSeed ?? 100 + Math.floor(Math.random() * 900))
  const headingRef = useRef<HTMLHeadingElement>(null)

  const question = QUESTIONS[step]
  const pct = useMemo(() => (scores ? toPercentages(scores) : null), [scores])
  const top = useMemo(() => (scores ? topRole(scores) : null), [scores])

  useEffect(() => {
    headingRef.current?.focus()
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [stage, step])

  const begin = () => {
    setAnswers({})
    setScores(null)
    setStep(0)
    setStage('survey')
  }

  const choose = (index: number) => {
    const next = { ...answers, [question.id]: index }
    setAnswers(next)
    if (step + 1 >= QUESTIONS.length) {
      const tally = scoreDiagnosis(next)
      setScores(tally)
      setStage('result')
    } else {
      setStep(step + 1)
    }
  }

  const saveCard = async () => {
    if (!scores || !top) return
    setSaving(true)
    try {
      await downloadResultCard({ role: top, scores, lang, handleSeed: draftSeed })
      notify(t('diag.savedImage'))
    } catch {
      notify(t('diag.imageFailed'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const apply = () => {
    if (!scores || !top) return
    app.applyDiagnosis(scores, top, draftSeed, name)
    navigate('#/')
    notify(t('diag.applied'))
  }

  return (
    <main className="shell">
      <div className="diag-shell diag">
        {stage === 'intro' ? (
          <section className="diag-intro">
            <p className="section-label">{t('diag.title')}</p>
            <h1 ref={headingRef} tabIndex={-1}>
              {t('diag.introTitle')}
            </h1>
            <p className="diag-lede">{t('diag.intro')}</p>
            {!state.profile ? (
              <div style={{ marginTop: 22, maxWidth: 360 }}>
                <label className="field-label" htmlFor="diag-name">
                  {t('welcome.loginLabel')} ({t('common.optional')})
                </label>
                <input
                  id="diag-name"
                  className="input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('welcome.loginPlaceholder')}
                  autoComplete="nickname"
                />
              </div>
            ) : null}
            <div className="diag-start">
              <button type="button" className="button button-accent" onClick={begin}>
                {t('diag.start')}
              </button>
              {prior ? (
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    setScores(prior.scores)
                    setStage('result')
                  }}
                >
                  {t('diag.prior')}
                </button>
              ) : null}
            </div>
          </section>
        ) : null}

        {stage === 'survey' ? (
          <section>
            <div className="diag-progress">
              <span>
                {t('diag.question')} {step + 1}
                {t('diag.of')}
                {QUESTIONS.length}
              </span>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={QUESTIONS.length}
                aria-valuenow={step + 1}
                aria-label={t('diag.title')}
              >
                <div className="progress-fill" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
              </div>
            </div>
            <div className="diag-question">
              <h1 ref={headingRef} tabIndex={-1}>
                {lang === 'ko' ? question.ko : question.en}
              </h1>
              <p className="diag-hint">{t('diag.answerNote')}</p>
              <div className="options">
                {question.options.map((option, index) => (
                  <button
                    type="button"
                    className="option"
                    key={option.ko}
                    onClick={() => choose(index)}
                  >
                    <span className="option-num">{String(index + 1).padStart(2, '0')}</span>
                    <span>{lang === 'ko' ? option.ko : option.en}</span>
                  </button>
                ))}
              </div>
              <div className="diag-nav">
                {step > 0 ? (
                  <button
                    type="button"
                    className="button-link"
                    onClick={() => {
                      setStep(step - 1)
                    }}
                  >
                    <ArrowLeftIcon size={15} />
                    {t('diag.back')}
                  </button>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {stage === 'result' && scores && pct && top ? (
          <ResultView
            app={app}
            top={top}
            scores={scores}
            pct={pct}
            draftSeed={draftSeed}
            saving={saving}
            onSave={() => void saveCard()}
            onApply={apply}
            onRetake={begin}
            headingRef={headingRef}
          />
        ) : null}
      </div>
    </main>
  )
}

interface ResultViewProps {
  app: AppApi
  top: Role
  scores: Record<Role, number>
  pct: Record<Role, number>
  draftSeed: number
  saving: boolean
  onSave: () => void
  onApply: () => void
  onRetake: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}

function ResultView({ app, top, scores, pct, draftSeed, saving, onSave, onApply, onRetake, headingRef }: ResultViewProps) {
  const { t, lang } = app
  const profile = app.state.profile
  const copy = resultCopy(top, lang)
  const order = [...ROLES].sort((a, b) => pct[b] - pct[a] || (a === top ? -1 : b === top ? 1 : 0))

  return (
    <section className="result">
      <p className="result-kicker">{t('diag.resultTitle')}</p>
      <h1
        className={`result-role role-${top}`}
        style={{ color: 'var(--role-color)' }}
        ref={headingRef}
        tabIndex={-1}
      >
        {roleName(top, lang)}
      </h1>
      <p className="result-headline">{copy.headline}</p>

      <p className="section-label" style={{ marginTop: 26 }}>{t('diag.fit')}</p>
      <div className="fit-list" aria-label={t('diag.fit')}>
        {order.map((role) => (
          <div className={`fit-row role-${role}`} key={role}>
            <span className="fit-name">{roleName(role, lang)}</span>
            <span className="fit-track">
              <span
                className={role === top ? 'fit-bar fit-bar-top' : 'fit-bar'}
                style={{ width: `${pct[role]}%`, display: 'block' }}
              />
            </span>
            <span className="fit-pct">{pct[role]}%</span>
          </div>
        ))}
      </div>

      <dl className="result-notes">
        <div className="note">
          <dt>{t('diag.strength')}</dt>
          <dd>{copy.strength}</dd>
        </div>
        <div className="note">
          <dt>{t('diag.caution')}</dt>
          <dd>{copy.caution}</dd>
        </div>
        <div className="note">
          <dt>{t('diag.partner')}</dt>
          <dd>{copy.partnerWhy}</dd>
        </div>
        <div className="note">
          <dt>{t('diag.mission')}</dt>
          <dd>{copy.mission}</dd>
        </div>
      </dl>

      <div className="card-wrap">
        <div className="card-caption">
          <span>{t('diag.cardTop')}</span>
          <span>{t('diag.shareHint')}</span>
        </div>
        <ResultCard role={top} scores={scores} lang={lang} handleSeed={draftSeed} label={t('diag.cardLabel')} />
        <div className="result-actions">
          <button type="button" className="button button-quiet" onClick={onSave} disabled={saving}>
            <DownloadIcon size={15} />
            {saving ? t('diag.saving') : t('diag.saveCard')}
          </button>
          <button type="button" className="button button-accent" onClick={onApply}>
            {t('diag.startWithRole')}
          </button>
          <button type="button" className="button-link" onClick={onRetake}>
            {t('diag.retake')}
          </button>
        </div>
        <p className="share-hint">
          {profile
            ? `${t('feed.anonymous')} ${roleName(top, lang)} #${profile.handleSeed}`
            : `${t('feed.anonymous')} ${roleName(top, lang)} #${draftSeed}`}
        </p>
      </div>
    </section>
  )
}
