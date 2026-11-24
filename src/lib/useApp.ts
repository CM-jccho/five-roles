import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AppState, Comment, Lang, Post, Profile, Role, Sort } from '../data/types'
import { ROLES } from '../data/roles'
import { SEED_BOARD, SEED_COMMENTS, SEED_POSTS } from '../data/seed'
import { makeT } from '../i18n/strings'
import { dateKey } from './time'
import { advanceHour as advanceSlots, consumeSlot, MAX_SLOTS, refillSlots } from './slots'
import {
  disconnectRemote,
  ensureProfileRow,
  fetchRemoteFeed,
  initRemote,
  isConfigured,
  loadRemoteProfile,
  pushBookmark,
  pushComment,
  pushCommentLike,
  pushPost,
  pushSlots,
  pushVote,
  remoteSlots,
  signInWithGoogle,
  subscribeFeed,
  userId,
} from './supabase'

const STORAGE_KEY = 'five-roles.v1'

const zeroRoles = (): Record<Role, number> => ({
  prototyper: 0,
  builder: 0,
  sweeper: 0,
  grower: 0,
  maintainer: 0,
})

function envValue(name: string): string {
  const value = (import.meta.env as Record<string, unknown>)[name]
  return typeof value === 'string' ? value : ''
}

function freshState(lang: Lang = 'ko'): AppState {
  const envUrl = envValue('VITE_SUPABASE_URL')
  const envKey = envValue('VITE_SUPABASE_ANON_KEY')
  return {
    version: 1,
    profile: null,
    posts: SEED_POSTS,
    comments: SEED_COMMENTS,
    slots: { count: MAX_SLOTS, nextRefillAt: null },
    settings: {
      lang,
      sort: 'popular',
      supabaseUrl: envUrl,
      supabaseKey: envKey,
      connected: Boolean(envUrl && envKey),
    },
    roleFilter: 'all',
    onboarded: false,
    googleNotice: '',
  }
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshState()
    const parsed = JSON.parse(raw) as AppState
    if (!parsed || parsed.version !== 1) return freshState()
    return {
      ...freshState(parsed.settings?.lang ?? 'ko'),
      ...parsed,
      settings: { ...freshState().settings, ...parsed.settings },
      slots: parsed.slots ?? { count: MAX_SLOTS, nextRefillAt: null },
    }
  } catch {
    return freshState()
  }
}

function newHandleSeed(): number {
  return 100 + Math.floor(Math.random() * 900)
}

function makeProfile(name: string, role: Role, viaGoogle = false): Profile {
  const now = new Date().toISOString()
  const trimmed = name.trim()
  const email = trimmed.includes('@') ? trimmed : ''
  const nickname = email ? trimmed.split('@')[0] : trimmed
  return {
    id: crypto.randomUUID(),
    nickname,
    email,
    handleSeed: newHandleSeed(),
    role,
    roleHistory: [{ role, at: now }],
    joinedAt: now,
    xp: 0,
    xpByRole: zeroRoles(),
    activityDates: [dateKey()],
    diagnosis: null,
    viaGoogle,
  }
}

export interface Toast {
  id: number
  text: string
  tone: 'plain' | 'error'
}

export function useApp() {
  const [state, setState] = useState<AppState>(loadState)
  const [now, setNow] = useState(() => Date.now())
  const [toast, setToast] = useState<Toast | null>(null)
  const [connecting, setConnecting] = useState(false)
  const stateRef = useRef(state)
  const bootedRef = useRef(false)
  const toastTimer = useRef<number | null>(null)

  stateRef.current = state
  const lang = state.settings.lang
  const t = useMemo(() => makeT(lang), [lang])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Persist refills as the clock passes an hour boundary.
  useEffect(() => {
    const synced = refillSlots(state.slots, now)
    if (synced.count !== state.slots.count || synced.nextRefillAt !== state.slots.nextRefillAt) {
      setState((prev) => ({ ...prev, slots: synced }))
    }
  }, [now, state.slots])

  const notify = useCallback((text: string, tone: 'plain' | 'error' = 'plain') => {
    const id = Date.now()
    setToast({ id, text, tone })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  const start = useCallback((name: string, role: Role) => {
    setState((prev) => {
      const profile = makeProfile(name, role)
      if (prev.settings.connected) void ensureProfileRow(profile)
      return { ...prev, profile, onboarded: true, roleFilter: 'all' }
    })
  }, [])

  const applyDiagnosis = useCallback(
    (scores: Record<Role, number>, role: Role, handleSeed: number, name: string) => {
      const current = stateRef.current
      const at = new Date().toISOString()
      let profile: Profile
      if (current.profile) {
        const changed = current.profile.role !== role
        profile = {
          ...current.profile,
          diagnosis: { scores, top: role, at },
          role: changed ? role : current.profile.role,
          roleHistory: changed ? [...current.profile.roleHistory, { role, at }] : current.profile.roleHistory,
          xp: current.profile.xp + 10,
          xpByRole: {
            ...current.profile.xpByRole,
            [role]: current.profile.xpByRole[role] + 10,
          },
        }
      } else {
        profile = makeProfile(name, role)
        profile.handleSeed = handleSeed
        profile.diagnosis = { scores, top: role, at }
        profile.xp = 10
        profile.xpByRole[role] = 10
      }
      setState((prev) => ({ ...prev, profile, onboarded: true, roleFilter: 'all' }))
      if (current.settings.connected) void ensureProfileRow(profile)
    },
    [],
  )

  const setRole = useCallback((role: Role) => {
    setState((prev) => {
      if (!prev.profile) return prev
      if (prev.profile.role === role) return { ...prev, roleFilter: 'all' }
      const at = new Date().toISOString()
      return {
        ...prev,
        profile: {
          ...prev.profile,
          role,
          roleHistory: [...prev.profile.roleHistory, { role, at }],
        },
      }
    })
  }, [])

  const setLang = useCallback((next: Lang) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, lang: next } }))
  }, [])

  const setFilter = useCallback((role: Role | 'all') => {
    setState((prev) => ({ ...prev, roleFilter: role }))
  }, [])

  const setSort = useCallback((sort: Sort) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, sort } }))
  }, [])

  const publishPost = useCallback(
    (title: string, body: string): { ok: boolean; error?: string } => {
      const current = stateRef.current
      if (!current.profile) return { ok: false, error: 'profile' }
      if (!title.trim() || !body.trim()) return { ok: false, error: 'feed.needContent' }
      const slots = consumeSlot(current.slots)
      if (!slots) return { ok: false, error: 'feed.noSlots' }
      const post: Post = {
        id: crypto.randomUUID(),
        authorSeed: current.profile.handleSeed,
        role: current.profile.role,
        title: title.trim(),
        body: body.trim(),
        tags: [],
        createdAt: new Date().toISOString(),
        upvotes: 0,
        voted: false,
        bookmarked: false,
        mine: true,
      }
      const profile: Profile = {
        ...current.profile,
        xp: current.profile.xp + 20,
        xpByRole: { ...current.profile.xpByRole, [current.profile.role]: current.profile.xpByRole[current.profile.role] + 20 },
        activityDates: [...new Set([...current.profile.activityDates, dateKey()])],
      }
      setState((prev) => ({
        ...prev,
        posts: [post, ...prev.posts],
        comments: prev.comments,
        slots,
        profile,
        settings: { ...prev.settings, sort: 'latest' },
      }))
      if (current.settings.connected) {
        void pushPost(post, profile)
        void pushSlots(slots)
      }
      return { ok: true }
    },
    [],
  )

  const vote = useCallback((postId: string) => {
    const current = stateRef.current
    const post = current.posts.find((p) => p.id === postId)
    if (!post) return false
    const on = !post.voted
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, voted: on, upvotes: Math.max(0, p.upvotes + (on ? 1 : -1)) } : p,
      ),
    }))
    if (current.settings.connected) void pushVote(postId, on)
    return on
  }, [])

  const bookmark = useCallback((postId: string) => {
    const current = stateRef.current
    const post = current.posts.find((p) => p.id === postId)
    if (!post) return false
    const on = !post.bookmarked
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, bookmarked: on } : p)),
    }))
    if (current.settings.connected) void pushBookmark(postId, on)
    return on
  }, [])

  const addComment = useCallback((postId: string, parentId: string | null, body: string): boolean => {
    const current = stateRef.current
    if (!current.profile || !body.trim()) return false
    const comment: Comment = {
      id: crypto.randomUUID(),
      postId,
      parentId,
      authorSeed: current.profile.handleSeed,
      role: current.profile.role,
      body: body.trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      mine: true,
    }
    const profile: Profile = {
      ...current.profile,
      xp: current.profile.xp + 6,
      xpByRole: { ...current.profile.xpByRole, [current.profile.role]: current.profile.xpByRole[current.profile.role] + 6 },
      activityDates: [...new Set([...current.profile.activityDates, dateKey()])],
    }
    setState((prev) => ({ ...prev, comments: [...prev.comments, comment], profile }))
    if (current.settings.connected) void pushComment(comment, profile)
    return true
  }, [])

  const likeComment = useCallback((commentId: string) => {
    const current = stateRef.current
    const target = current.comments.find((c) => c.id === commentId)
    if (!target) return false
    const on = !target.liked
    setState((prev) => ({
      ...prev,
      comments: prev.comments.map((c) =>
        c.id === commentId ? { ...c, liked: on, likes: Math.max(0, c.likes + (on ? 1 : -1)) } : c,
      ),
    }))
    if (current.settings.connected) void pushCommentLike(commentId, on)
    return on
  }, [])

  const advanceHour = useCallback(() => {
    setState((prev) => {
      const slots = advanceSlots(prev.slots)
      return { ...prev, slots }
    })
    setNow(Date.now())
  }, [])

  const refreshRemote = useCallback(async () => {
    try {
      const feed = await fetchRemoteFeed()
      setState((prev) => ({
        ...prev,
        posts: feed.posts.length > 0 ? feed.posts : prev.posts,
        comments: feed.comments.length > 0 ? feed.comments : prev.comments,
      }))
    } catch {
      // A live feed hiccup leaves the local copy untouched.
    }
  }, [])

  const connect = useCallback(
    async (url: string, key: string): Promise<{ ok: boolean; error?: string }> => {
      setConnecting(true)
      try {
        const result = await initRemote(url, key)
        if (!result.ok) return result
        const remoteProfile = await loadRemoteProfile()
        const current = stateRef.current
        let profile = current.profile
        if (profile) {
          if (remoteProfile?.handleSeed) {
            profile = { ...profile, ...remoteProfile, id: userId() ?? profile.id }
          } else {
            profile = { ...profile, id: userId() ?? profile.id }
            await ensureProfileRow(profile)
          }
        }
        const slots = (await remoteSlots()) ?? current.slots
        const feed = await fetchRemoteFeed()
        setState((prev) => ({
          ...prev,
          profile,
          slots,
          posts: feed.posts.length > 0 ? feed.posts : prev.posts,
          comments: feed.comments.length > 0 ? feed.comments : prev.comments,
          settings: { ...prev.settings, supabaseUrl: url, supabaseKey: key, connected: true },
        }))
        if (profile) await ensureProfileRow(profile)
        await pushSlots(slots)
        return { ok: true }
      } catch (err) {
        disconnectRemote()
        return { ok: false, error: err instanceof Error ? err.message : String(err) }
      } finally {
        setConnecting(false)
      }
    },
    [],
  )

  const disconnect = useCallback(() => {
    disconnectRemote()
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, connected: false, supabaseUrl: '', supabaseKey: '' },
    }))
  }, [])

  const googleSignIn = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isConfigured()) return { ok: false, error: 'not configured' }
    return signInWithGoogle(window.location.href.split('#')[0])
  }, [])

  const reset = useCallback(() => {
    const langNow = stateRef.current.settings.lang
    setState(() => freshState(langNow))
    localStorage.removeItem(STORAGE_KEY)
    disconnectRemote()
  }, [])

  // Reconnect quietly when the page is reloaded after an OAuth round trip.
  useEffect(() => {
    if (bootedRef.current) return
    bootedRef.current = true
    const settings = stateRef.current.settings
    if (!settings.connected || !settings.supabaseUrl || !settings.supabaseKey) return
    void (async () => {
      const result = await initRemote(settings.supabaseUrl, settings.supabaseKey)
      if (!result.ok) return
      const feed = await fetchRemoteFeed()
      const slots = (await remoteSlots()) ?? stateRef.current.slots
      setState((prev) => ({
        ...prev,
        posts: feed.posts.length > 0 ? feed.posts : prev.posts,
        comments: feed.comments.length > 0 ? feed.comments : prev.comments,
        slots,
      }))
    })()
  }, [])

  useEffect(() => {
    if (!state.settings.connected) return
    const unsubscribe = subscribeFeed(() => {
      void refreshRemote()
    })
    return unsubscribe
  }, [state.settings.connected, refreshRemote])

  const visiblePosts = useMemo(() => {
    const list =
      state.roleFilter === 'all' ? state.posts : state.posts.filter((post) => post.role === state.roleFilter)
    return [...list].sort((a, b) => {
      if (state.settings.sort === 'popular') {
        const byVotes = b.upvotes - a.upvotes
        return byVotes !== 0 ? byVotes : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [state.posts, state.roleFilter, state.settings.sort])

  const commentsByPost = useMemo(() => {
    const map = new Map<string, Comment[]>()
    for (const comment of state.comments) {
      const bucket = map.get(comment.postId) ?? []
      bucket.push(comment)
      map.set(comment.postId, bucket)
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    }
    return map
  }, [state.comments])

  return {
    state,
    now,
    t,
    lang,
    toast,
    notify,
    connecting,
    start,
    applyDiagnosis,
    setRole,
    setLang,
    setFilter,
    setSort,
    publishPost,
    vote,
    bookmark,
    addComment,
    likeComment,
    advanceHour,
    connect,
    disconnect,
    googleSignIn,
    reset,
    visiblePosts,
    commentsByPost,
    seedBoard: SEED_BOARD,
    roles: ROLES,
  }
}

export type AppApi = ReturnType<typeof useApp>
