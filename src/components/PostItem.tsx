import { useMemo, useState, type FormEvent } from 'react'
import type { Comment, Post } from '../data/types'
import { roleName } from '../data/roles'
import type { AppApi } from '../lib/useApp'
import { timeAgo } from '../lib/time'
import { ArrowUpIcon, BookmarkIcon, CommentIcon, ReplyIcon } from './Icons'

interface PostItemProps {
  post: Post
  comments: Comment[]
  app: AppApi
}

export function PostItem({ post, comments, app }: PostItemProps) {
  const { t, lang, notify } = app
  const [open, setOpen] = useState(false)
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const tree = useMemo(() => {
    const top = comments.filter((comment) => !comment.parentId)
    return top.map((comment) => ({
      comment,
      replies: comments.filter((child) => child.parentId === comment.id),
    }))
  }, [comments])

  const submitComment = (event: FormEvent, parentId: string | null) => {
    event.preventDefault()
    if (!draft.trim()) return
    const ok = app.addComment(post.id, parentId, draft)
    if (ok) {
      setDraft('')
      setReplyTo(null)
      notify(t('feed.commentAdded'))
    }
  }

  return (
    <article className="post" aria-labelledby={`post-title-${post.id}`}>
      <div className="vote-col">
        <button
          type="button"
          className="vote-button"
          aria-pressed={Boolean(post.voted)}
          aria-label={t('feed.upvote')}
          onClick={() => app.vote(post.id)}
        >
          <ArrowUpIcon size={15} />
          <span className="vote-count">{post.upvotes}</span>
        </button>
        <button
          type="button"
          className="save-button"
          aria-pressed={Boolean(post.bookmarked)}
          aria-label={t('feed.bookmark')}
          onClick={() => app.bookmark(post.id)}
        >
          <BookmarkIcon size={15} filled={Boolean(post.bookmarked)} />
        </button>
      </div>

      <div className="post-main">
        <div className="post-meta">
          <span className={`role-square role-square-${post.role}`} aria-hidden="true" />
          <span className="post-handle">
            {t('feed.anonymous')}{' '}
            <span className={`post-role post-role-${post.role}`}>{roleName(post.role, lang)}</span> #{post.authorSeed}
          </span>
          {post.mine ? <span className="mine-mark">{t('feed.myPost')}</span> : null}
          <time className="post-time" dateTime={post.createdAt}>
            {timeAgo(post.createdAt, lang)}
          </time>
        </div>

        <h2 className="post-title" id={`post-title-${post.id}`}>
          {lang === 'en' && post.titleEn ? post.titleEn : post.title}
        </h2>
        <p className="post-body">{lang === 'en' && post.bodyEn ? post.bodyEn : post.body}</p>

        {post.tags.length > 0 ? (
          <p className="post-tags">
            {(lang === 'en' && post.tagsEn ? post.tagsEn : post.tags).map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </p>
        ) : null}

        <div className="post-foot">
          <button
            type="button"
            className="post-action"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <CommentIcon size={15} />
            {t('feed.comments')} {comments.length}
          </button>
        </div>

        {open ? (
          <section className="comments" aria-label={t('feed.comments')}>
            {tree.length === 0 ? <p className="comment-empty">{t('feed.commentPlaceholder')}</p> : null}
            {tree.map(({ comment, replies }) => (
              <div key={comment.id}>
                <CommentRow
                  comment={comment}
                  app={app}
                  onReply={() => {
                    setReplyTo(comment.id)
                    setDraft('')
                  }}
                />
                {replies.map((reply) => (
                  <div className="comment comment-reply" key={reply.id}>
                    <CommentBody comment={reply} app={app} />
                  </div>
                ))}
                {replyTo === comment.id ? (
                  <form className="reply-form" onSubmit={(event) => submitComment(event, comment.id)}>
                    <label className="visually-hidden" htmlFor={`reply-${comment.id}`}>
                      {t('feed.reply')}
                    </label>
                    <input
                      id={`reply-${comment.id}`}
                      className="input"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={t('feed.commentPlaceholder')}
                      autoFocus
                    />
                    <button type="submit" className="button button-quiet">
                      {t('feed.commentSubmit')}
                    </button>
                  </form>
                ) : null}
              </div>
            ))}

            <form className="reply-form" onSubmit={(event) => submitComment(event, null)}>
              <label className="visually-hidden" htmlFor={`comment-${post.id}`}>
                {t('feed.commentPlaceholder')}
              </label>
              <input
                id={`comment-${post.id}`}
                className="input"
                value={replyTo === null ? draft : ''}
                onChange={(event) => {
                  setReplyTo(null)
                  setDraft(event.target.value)
                }}
                placeholder={t('feed.commentPlaceholder')}
              />
              <button type="submit" className="button button-quiet">
                {t('feed.commentSubmit')}
              </button>
            </form>
          </section>
        ) : null}
      </div>
    </article>
  )
}

function CommentRow({ comment, app, onReply }: { comment: Comment; app: AppApi; onReply: () => void }) {
  const { t } = app
  return (
    <div className="comment">
      <CommentBody comment={comment} app={app} />
      <div className="comment-foot">
        <button
          type="button"
          className="comment-action"
          aria-pressed={Boolean(comment.liked)}
          onClick={() => app.likeComment(comment.id)}
          aria-label={t('feed.upvote')}
        >
          <ArrowUpIcon size={13} />
          {comment.likes}
        </button>
        <button type="button" className="comment-action" onClick={onReply}>
          <ReplyIcon size={13} />
          {t('feed.reply')}
        </button>
      </div>
    </div>
  )
}

function CommentBody({ comment, app }: { comment: Comment; app: AppApi }) {
  const { t, lang } = app
  return (
    <>
      <div className="comment-meta">
        <span className={`role-square role-square-${comment.role}`} aria-hidden="true" />
        <span className="post-handle">
          {t('feed.anonymous')}{' '}
          <span className={`post-role post-role-${comment.role}`}>{roleName(comment.role, lang)}</span> #{comment.authorSeed}
        </span>
        {comment.mine ? <span className="mine-mark">{t('feed.myPost')}</span> : null}
        <time className="post-time" dateTime={comment.createdAt}>
          {timeAgo(comment.createdAt, lang)}
        </time>
      </div>
      <p className="comment-body">{lang === 'en' && comment.bodyEn ? comment.bodyEn : comment.body}</p>
    </>
  )
}
