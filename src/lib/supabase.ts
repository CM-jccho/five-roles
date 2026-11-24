import type { SupabaseClient } from '@supabase/supabase-js'
import type { Comment, Post, Profile, Role, SlotState } from '../data/types'

let client: SupabaseClient | null = null
let currentUserId: string | null = null

export function isConfigured(): boolean {
  return client != null
}

export function configuredClient(): SupabaseClient | null {
  return client
}

export function userId(): string | null {
  return currentUserId
}

function rows(data: unknown): Record<string, unknown>[] {
  return Array.isArray(data) ? (data as Record<string, unknown>[]) : []
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' ? value : fallback
}

export async function initRemote(url: string, key: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { createClient } = await import('@supabase/supabase-js')
    const next = createClient(url.replace(/\/$/, ''), key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
    const session = await next.auth.getSession()
    if (session.data.session?.user) {
      currentUserId = session.data.session.user.id
    } else {
      const anon = await next.auth.signInAnonymously()
      if (anon.error) return { ok: false, error: anon.error.message }
      currentUserId = anon.data.user?.id ?? null
    }
    const { error } = await next.from('profiles').select('id', { count: 'exact', head: true })
    if (error) return { ok: false, error: error.message }
    client = next
    return { ok: true }
  } catch (err) {
    client = null
    currentUserId = null
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export function disconnectRemote() {
  client = null
  currentUserId = null
}

export async function signInWithGoogle(redirectTo: string): Promise<{ ok: boolean; error?: string }> {
  if (!client) return { ok: false, error: 'not configured' }
  const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
  return error ? { ok: false, error: error.message } : { ok: true }
}

export async function ensureProfileRow(profile: Profile): Promise<void> {
  if (!client || !currentUserId) return
  await client.from('profiles').upsert({
    id: currentUserId,
    nickname: profile.nickname,
    email: profile.email,
    handle_seed: profile.handleSeed,
    role: profile.role,
    xp: profile.xp,
    xp_by_role: profile.xpByRole,
    activity_dates: profile.activityDates,
    diagnosis: profile.diagnosis,
    role_history: profile.roleHistory,
  })
}

export async function loadRemoteProfile(): Promise<Partial<Profile> | null> {
  if (!client || !currentUserId) return null
  const { data, error } = await client.from('profiles').select('*').eq('id', currentUserId).maybeSingle()
  if (error || !data) return null
  const row = data as Record<string, unknown>
  return {
    nickname: asString(row.nickname),
    email: asString(row.email),
    handleSeed: asNumber(row.handle_seed, 100 + Math.floor(Math.random() * 900)),
    role: asString(row.role, 'builder') as Role,
    xp: asNumber(row.xp),
    xpByRole: (row.xp_by_role as Profile['xpByRole']) ?? undefined,
    activityDates: (row.activity_dates as string[]) ?? [],
    diagnosis: (row.diagnosis as Profile['diagnosis']) ?? null,
    roleHistory: (row.role_history as Profile['roleHistory']) ?? [],
  }
}

export async function fetchRemoteFeed(): Promise<{ posts: Post[]; comments: Comment[] }> {
  if (!client) return { posts: [], comments: [] }
  const { data: postRows, error } = await client
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(120)
  if (error) throw new Error(error.message)
  const { data: commentRows } = await client
    .from('comments')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(600)
  const postIds = new Set(rows(postRows).map((p) => asString(p.id)))
  const votedIds = new Set<string>()
  const savedIds = new Set<string>()
  if (currentUserId) {
    const { data: votes } = await client.from('post_votes').select('post_id').eq('user_id', currentUserId)
    for (const vote of rows(votes)) votedIds.add(asString(vote.post_id))
    const { data: saves } = await client.from('bookmarks').select('post_id').eq('user_id', currentUserId)
    for (const save of rows(saves)) savedIds.add(asString(save.post_id))
  }
  const posts: Post[] = rows(postRows).map((row) => ({
    id: asString(row.id),
    authorSeed: asNumber(row.author_seed),
    role: asString(row.role, 'builder') as Role,
    title: asString(row.title),
    body: asString(row.body),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    createdAt: asString(row.created_at, new Date().toISOString()),
    upvotes: asNumber(row.upvotes),
    voted: votedIds.has(asString(row.id)),
    bookmarked: savedIds.has(asString(row.id)),
    mine: currentUserId != null && asString(row.author_id) === currentUserId,
  }))
  const comments: Comment[] = rows(commentRows)
    .filter((row) => postIds.has(asString(row.post_id)))
    .map((row) => ({
      id: asString(row.id),
      postId: asString(row.post_id),
      parentId: row.parent_id ? asString(row.parent_id) : null,
      authorSeed: asNumber(row.author_seed),
      role: asString(row.role, 'builder') as Role,
      body: asString(row.body),
      createdAt: asString(row.created_at, new Date().toISOString()),
      likes: asNumber(row.likes),
      liked: false,
      mine: currentUserId != null && asString(row.author_id) === currentUserId,
    }))
  return { posts, comments }
}

export async function pushPost(post: Post, profile: Profile): Promise<void> {
  if (!client || !currentUserId) return
  await client.from('posts').insert({
    id: post.id,
    author_id: currentUserId,
    author_seed: profile.handleSeed,
    role: post.role,
    title: post.title,
    body: post.body,
    tags: post.tags,
  })
}

export async function pushComment(comment: Comment, profile: Profile): Promise<void> {
  if (!client || !currentUserId) return
  await client.from('comments').insert({
    id: comment.id,
    post_id: comment.postId,
    parent_id: comment.parentId,
    author_id: currentUserId,
    author_seed: profile.handleSeed,
    role: comment.role,
    body: comment.body,
  })
}

export async function pushVote(postId: string, on: boolean): Promise<void> {
  if (!client || !currentUserId) return
  const { error } = await client.rpc('toggle_post_vote', { p_post: postId, p_on: on })
  if (error) await client.from('post_votes').upsert({ post_id: postId, user_id: currentUserId })
}

export async function pushBookmark(postId: string, on: boolean): Promise<void> {
  if (!client || !currentUserId) return
  if (on) await client.from('bookmarks').upsert({ post_id: postId, user_id: currentUserId })
  else await client.from('bookmarks').delete().eq('post_id', postId).eq('user_id', currentUserId)
}

export async function pushCommentLike(commentId: string, on: boolean): Promise<void> {
  if (!client || !currentUserId) return
  const { error } = await client.rpc('toggle_comment_like', { p_comment: commentId, p_on: on })
  if (error) {
    if (on) await client.from('comment_likes').upsert({ comment_id: commentId, user_id: currentUserId })
    else await client.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', currentUserId)
  }
}

export async function remoteSlots(): Promise<SlotState | null> {
  if (!client || !currentUserId) return null
  const { data, error } = await client.from('slot_states').select('*').eq('user_id', currentUserId).maybeSingle()
  if (error || !data) return null
  const row = data as Record<string, unknown>
  const next = row.next_refill_at ? new Date(asString(row.next_refill_at)).getTime() : null
  return { count: asNumber(row.slots, 5), nextRefillAt: next }
}

export async function pushSlots(slots: SlotState): Promise<void> {
  if (!client || !currentUserId) return
  await client.from('slot_states').upsert({
    user_id: currentUserId,
    slots: slots.count,
    next_refill_at: slots.nextRefillAt ? new Date(slots.nextRefillAt).toISOString() : null,
  })
}

export function subscribeFeed(onChange: () => void): () => void {
  if (!client) return () => {}
  const channel = client
    .channel('five-roles-feed')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, onChange)
    .subscribe()
  return () => {
    void client?.removeChannel(channel)
  }
}
