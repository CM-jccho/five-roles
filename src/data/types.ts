export type Role = 'prototyper' | 'builder' | 'sweeper' | 'grower' | 'maintainer'
export type Lang = 'ko' | 'en'
export type Sort = 'popular' | 'latest'

export interface RoleHistoryEntry {
  role: Role
  at: string
}

export interface DiagnosisResult {
  scores: Record<Role, number>
  top: Role
  at: string
}

export interface Profile {
  id: string
  nickname: string
  email: string
  handleSeed: number
  role: Role
  roleHistory: RoleHistoryEntry[]
  joinedAt: string
  xp: number
  xpByRole: Record<Role, number>
  activityDates: string[]
  diagnosis: DiagnosisResult | null
  viaGoogle: boolean
}

export interface Post {
  id: string
  authorSeed: number
  role: Role
  title: string
  titleEn?: string
  body: string
  bodyEn?: string
  tags: string[]
  tagsEn?: string[]
  createdAt: string
  upvotes: number
  voted?: boolean
  bookmarked?: boolean
  mine?: boolean
}

export interface Comment {
  id: string
  postId: string
  parentId: string | null
  authorSeed: number
  role: Role
  body: string
  bodyEn?: string
  createdAt: string
  likes: number
  liked?: boolean
  mine?: boolean
}

export interface SlotState {
  count: number
  nextRefillAt: number | null
}

export interface Settings {
  lang: Lang
  sort: Sort
  supabaseUrl: string
  supabaseKey: string
  connected: boolean
}

export interface AppState {
  version: number
  profile: Profile | null
  posts: Post[]
  comments: Comment[]
  slots: SlotState
  settings: Settings
  roleFilter: Role | 'all'
  onboarded: boolean
  googleNotice: string
}
