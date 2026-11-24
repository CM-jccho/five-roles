import type { AppApi } from '../lib/useApp'
import { ROLES, roleName } from '../data/roles'
import { weeklyCredits } from '../lib/progress'
import { MAX_SLOTS } from '../lib/slots'
import { Composer } from './Composer'
import { PostItem } from './PostItem'

interface FeedProps {
  app: AppApi
  navigate: (hash: string) => void
}

export function Feed({ app, navigate }: FeedProps) {
  const { t, lang, state, visiblePosts, commentsByPost } = app
  const weekly = weeklyCredits(state.posts, state.comments, Date.now(), true)
  const total = state.posts.length

  return (
    <main className="shell">
      <div className="measure feed">
        <div className="feed-head">
          <h1>{t('feed.title')}</h1>
          <span className="feed-count">
            {t('feed.postCount')} {total}, {t('common.slot')} {state.slots.count}/{MAX_SLOTS}
          </span>
        </div>

        <div className="feed-bar">
          <div className="feed-tabs" role="tablist" aria-label={t('nav.feed')}>
            <button
              type="button"
              className="tab"
              role="tab"
              aria-selected={state.roleFilter === 'all'}
              onClick={() => app.setFilter('all')}
            >
              {t('feed.filterAll')}
            </button>
            {ROLES.map((role) => (
              <button
                key={role}
                type="button"
                className="tab"
                role="tab"
                aria-selected={state.roleFilter === role}
                onClick={() => app.setFilter(role)}
              >
                {roleName(role, lang)}
              </button>
            ))}
          </div>
          <div className="sort-switch" role="group" aria-label={t('feed.sortPopular')}>
            <button
              type="button"
              className="sort-button"
              aria-pressed={state.settings.sort === 'popular'}
              onClick={() => app.setSort('popular')}
            >
              {t('feed.sortPopular')}
            </button>
            <button
              type="button"
              className="sort-button"
              aria-pressed={state.settings.sort === 'latest'}
              onClick={() => app.setSort('latest')}
            >
              {t('feed.sortLatest')}
            </button>
          </div>
        </div>

        <div className="feed-body">
          <Composer app={app} />
          {visiblePosts.length === 0 ? (
            <p className="empty">{t('feed.empty')}</p>
          ) : (
            <div className="posts">
              {visiblePosts.map((post) => (
                <PostItem key={post.id} post={post} comments={commentsByPost.get(post.id) ?? []} app={app} />
              ))}
            </div>
          )}

          <div className="feed-foot">
            <div className="weekly-line">
              <span>{t('feed.weekly')}</span>
              {ROLES.map((role) => (
                <span key={role}>
                  {roleName(role, lang)} <strong>{weekly[role]}</strong>
                </span>
              ))}
            </div>
            <button type="button" className="button-link" onClick={() => navigate('#/me')}>
              {t('profile.weeklyBoard')}
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
