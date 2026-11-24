import type { Lang, Role } from '../data/types'
import { ROLES, ROLE_COPY, ROLE_HEX } from '../data/roles'
import { resultCopy, toPercentages } from '../data/diagnosis'
import { dateKey } from './time'

const PAPER = '#f7f4ec'
const INK = '#191813'
const INK_SOFT = '#403d34'
const MUTED = '#6b6658'
const RULE = '#d8d1c0'
const DEEP = '#efe9db'

export interface CardData {
  role: Role
  scores: Record<Role, number>
  lang: Lang
  handleSeed: number
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

export async function renderResultCard(data: CardData): Promise<HTMLCanvasElement> {
  const { role, scores, lang, handleSeed } = data
  const pct = toPercentages(scores)
  const copy = resultCopy(role, lang)
  const order = [...ROLES].sort((a, b) => pct[b] - pct[a] || (a === role ? -1 : b === role ? 1 : 0))
  const color = ROLE_HEX[role]

  try {
    await document.fonts.load('700 120px Pretendard')
    await document.fonts.load('400 32px Pretendard')
    await document.fonts.load('600 32px Pretendard')
    await document.fonts.ready
  } catch {
    // The card still draws with the fallback face when a font cannot load.
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, 1080, 1350)
  ctx.strokeStyle = RULE
  ctx.lineWidth = 2
  ctx.strokeRect(44, 44, 992, 1262)

  ctx.fillStyle = INK
  ctx.font = '700 46px Georgia, serif'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('FIVE', 96, 152)

  ctx.fillStyle = MUTED
  ctx.font = '400 24px Pretendard, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(`${dateKey().replaceAll('-', '.')}`, 984, 150)
  ctx.textAlign = 'left'

  ctx.fillStyle = color
  ctx.font = '600 27px Pretendard, sans-serif'
  ctx.fillText(lang === 'ko' ? '대표 역할' : 'Main role', 96, 318)

  ctx.fillStyle = INK
  ctx.font = '700 124px Pretendard, sans-serif'
  const roleName = lang === 'ko' ? ROLE_COPY[role].name : ROLE_COPY[role].en
  ctx.fillText(roleName, 92, 440)

  if (lang === 'ko') {
    ctx.fillStyle = MUTED
    ctx.font = '400 38px Georgia, serif'
    ctx.fillText(ROLE_COPY[role].en, 96, 498)
  }

  ctx.fillStyle = INK_SOFT
  ctx.font = '400 40px Pretendard, sans-serif'
  const headlineLines = wrap(ctx, copy.headline, 860)
  headlineLines.slice(0, 3).forEach((line, index) => {
    ctx.fillText(line, 96, 590 + index * 60)
  })

  const barTop = 770
  ctx.font = '600 28px Pretendard, sans-serif'
  order.forEach((item, index) => {
    const y = barTop + index * 70
    ctx.fillStyle = item === role ? INK : INK_SOFT
    ctx.font = item === role ? '600 30px Pretendard, sans-serif' : '400 30px Pretendard, sans-serif'
    ctx.fillText(lang === 'ko' ? ROLE_COPY[item].name : ROLE_COPY[item].en, 96, y)

    ctx.fillStyle = DEEP
    ctx.fillRect(320, y - 20, 600, 12)
    ctx.strokeStyle = RULE
    ctx.lineWidth = 1
    ctx.strokeRect(320, y - 20, 600, 12)
    ctx.fillStyle = item === role ? color : MUTED
    ctx.fillRect(321, y - 19, Math.max(2, (600 - 2) * (pct[item] / 100)), 10)

    ctx.fillStyle = item === role ? INK : MUTED
    ctx.font = '600 30px Pretendard, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(`${pct[item]}%`, 984, y)
    ctx.textAlign = 'left'
  })

  ctx.fillStyle = MUTED
  ctx.font = '600 22px Pretendard, sans-serif'
  ctx.fillText(lang === 'ko' ? '첫 미션' : 'First mission', 96, 1102)
  ctx.fillStyle = INK_SOFT
  ctx.font = '400 27px Pretendard, sans-serif'
  wrap(ctx, copy.mission, 860)
    .slice(0, 2)
    .forEach((line, index) => {
      ctx.fillText(line, 96, 1140 + index * 35)
    })

  ctx.fillStyle = INK_SOFT
  ctx.font = '400 26px Pretendard, sans-serif'
  let tagX = 96
  const tagY = 1222
  for (const tag of copy.tags) {
    const text = `#${tag}`
    const width = ctx.measureText(text).width + 22
    if (tagX + width > 984) break
    ctx.fillText(text, tagX, tagY)
    tagX += width
  }

  ctx.strokeStyle = RULE
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(96, 1258)
  ctx.lineTo(984, 1258)
  ctx.stroke()

  ctx.fillStyle = MUTED
  ctx.font = '400 24px Pretendard, sans-serif'
  const handle = `${lang === 'ko' ? '익명의' : 'Anonymous'} ${roleName} #${handleSeed}`
  ctx.fillText(handle, 96, 1292)
  ctx.textAlign = 'right'
  ctx.font = '400 22px Pretendard, sans-serif'
  ctx.fillText(lang === 'ko' ? '다섯 역할, 익명 노하우 커뮤니티' : 'Five roles, anonymous know-how', 984, 1292)
  ctx.textAlign = 'left'

  return canvas
}

export async function downloadResultCard(data: CardData): Promise<void> {
  const canvas = await renderResultCard(data)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('png')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `five-roles-${data.role}-${dateKey()}.png`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}
