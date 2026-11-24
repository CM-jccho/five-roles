import type { Comment, Post, Profile, Role } from '../data/types'
import { ROLES } from '../data/roles'
import { startOfWeek } from './time'

const LEVELS = [0, 50, 140, 280, 480, 750, 1100]

export function levelInfo(xp: number) {
  let level = 1
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (xp >= LEVELS[i]) level = i + 1
  }
  const floor = LEVELS[level - 1]
  const next = LEVELS[level] ?? null
  const progress = next == null ? 1 : (xp - floor) / (next - floor)
  return { level, floor, next, progress: Math.min(1, Math.max(0, progress)), titleKey: `level.${level}` as const }
}

export function streakDays(dates: string[], now = new Date()): number {
  const set = new Set(dates)
  const cursor = new Date(now)
  const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (!set.has(key(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
    if (!set.has(key(cursor))) return 0
  }
  let count = 0
  while (set.has(key(cursor))) {
    count += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

export interface Badge {
  id: string
  a: Role | null
  b: Role | null
  nameKey: string
  descKey: string
  earned: boolean
  progress: number
}

const BADGE_DEFS: Array<{ id: string; a: Role; b: Role | null; nameKey: string; descKey: string }> = [
  { id: 'pb', a: 'prototyper', b: 'builder', nameKey: 'badge.pb', descKey: 'badge.pbDesc' },
  { id: 'bs', a: 'builder', b: 'sweeper', nameKey: 'badge.bs', descKey: 'badge.bsDesc' },
  { id: 'sg', a: 'sweeper', b: 'grower', nameKey: 'badge.sg', descKey: 'badge.sgDesc' },
  { id: 'gm', a: 'grower', b: 'maintainer', nameKey: 'badge.gm', descKey: 'badge.gmDesc' },
  { id: 'mp', a: 'maintainer', b: 'prototyper', nameKey: 'badge.mp', descKey: 'badge.mpDesc' },
  { id: 'all', a: 'prototyper', b: null, nameKey: 'badge.all', descKey: 'badge.allDesc' },
]

export function roleCredits(posts: Post[], comments: Comment[]): Record<Role, number> {
  const counts: Record<Role, number> = {
    prototyper: 0,
    builder: 0,
    sweeper: 0,
    grower: 0,
    maintainer: 0,
  }
  for (const post of posts) if (post.mine) counts[post.role] += 1
  for (const comment of comments) if (comment.mine) counts[comment.role] += 1
  return counts
}

export function badgesFor(posts: Post[], comments: Comment[]): Badge[] {
  const counts = roleCredits(posts, comments)
  const roleByPost = new Map(posts.map((post) => [post.id, post.role]))
  const crossReplies = comments.filter(
    (comment) => comment.mine && roleByPost.get(comment.postId) != null && roleByPost.get(comment.postId) !== comment.role,
  ).length
  const pairBadges = BADGE_DEFS.map((def) => {
    if (def.b == null) {
      const touched = ROLES.filter((role) => counts[role] > 0).length
      return {
        ...def,
        earned: touched === ROLES.length,
        progress: touched / ROLES.length,
      }
    }
    const a = counts[def.a] > 0
    const b = counts[def.b] > 0
    return { ...def, earned: a && b, progress: (Number(a) + Number(b)) / 2 }
  })
  return [
    ...pairBadges,
    {
      id: 'cross',
      a: null,
      b: null,
      nameKey: 'badge.cross',
      descKey: 'badge.crossDesc',
      earned: crossReplies > 0,
      progress: Math.min(1, crossReplies),
    },
  ]
}

export function weeklyCredits(posts: Post[], comments: Comment[], now = Date.now(), mineOnly = false) {
  const from = startOfWeek(now)
  const counts: Record<Role, number> = {
    prototyper: 0,
    builder: 0,
    sweeper: 0,
    grower: 0,
    maintainer: 0,
  }
  for (const post of posts) {
    if (mineOnly && !post.mine) continue
    if (new Date(post.createdAt).getTime() >= from) counts[post.role] += 1
  }
  for (const comment of comments) {
    if (mineOnly && !comment.mine) continue
    if (new Date(comment.createdAt).getTime() >= from) counts[comment.role] += 1
  }
  return counts
}

export function displayXp(profile: Profile | null): number {
  return profile?.xp ?? 0
}
