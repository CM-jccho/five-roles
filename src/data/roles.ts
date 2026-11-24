import type { Lang, Role } from './types'

export const ROLES: Role[] = ['prototyper', 'builder', 'sweeper', 'grower', 'maintainer']

interface RoleCopy {
  name: string
  en: string
  line: string
  lineEn: string
}

export const ROLE_COPY: Record<Role, RoleCopy> = {
  prototyper: {
    name: '프로토타이퍼',
    en: 'Prototyper',
    line: '아이디어를 끊임없이 꺼내는 사람',
    lineEn: 'Keeps pulling ideas out of thin air',
  },
  builder: {
    name: '빌더',
    en: 'Builder',
    line: '오늘 안에 돌아가는 것을 만드는 사람',
    lineEn: 'Ships something that runs today',
  },
  sweeper: {
    name: '스위퍼',
    en: 'Sweeper',
    line: '덜어내서 더 선명하게 만드는 사람',
    lineEn: 'Removes until it becomes clear',
  },
  grower: {
    name: '그로어',
    en: 'Grower',
    line: '쓰는 사람을 보며 제품을 키우는 사람',
    lineEn: 'Grows the product around real users',
  },
  maintainer: {
    name: '메인테이너',
    en: 'Maintainer',
    line: '조용히 돌아가게 지키는 사람',
    lineEn: 'Keeps it running without a sound',
  },
}

export const roleName = (role: Role, lang: Lang) =>
  lang === 'ko' ? ROLE_COPY[role].name : ROLE_COPY[role].en

export const roleLine = (role: Role, lang: Lang) =>
  lang === 'ko' ? ROLE_COPY[role].line : ROLE_COPY[role].lineEn

/** Canvas cannot read CSS variables, so the same palette is mirrored here. */
export const ROLE_HEX: Record<Role, string> = {
  prototyper: '#9a531b',
  builder: '#1f615b',
  sweeper: '#3b4a63',
  grower: '#4c6030',
  maintainer: '#5d3f5c',
}

export const ROLE_WASH: Record<Role, string> = {
  prototyper: '#f0e2cf',
  builder: '#dce8e4',
  sweeper: '#e0e3ea',
  grower: '#e3e8d6',
  maintainer: '#e9dee8',
}

export const roleTag = (seed: number) => String(seed).padStart(3, '0')
