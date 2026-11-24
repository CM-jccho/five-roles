interface IconProps {
  size?: number
  className?: string
}

const common = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  className,
})

export function ArrowUpIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true" viewBox="0 0 20 20">
      <path d="M10 16V5" />
      <path d="M5.5 9.5 10 5l4.5 4.5" />
    </svg>
  )
}

export function BookmarkIcon({ size = 16, className, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg {...common(size, className)} aria-hidden="true" fill={filled ? 'currentColor' : 'none'}>
      <path d="M6 3.5h8a1 1 0 0 1 1 1V17l-5-3.2L5 17V4.5a1 1 0 0 1 1-1Z" />
    </svg>
  )
}

export function CommentIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="M4 5.5h12v8H9l-4 3v-3H4z" />
    </svg>
  )
}

export function ReplyIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="M8 6 3.5 10 8 14" />
      <path d="M3.5 10h7a5 5 0 0 1 5 5v1" />
    </svg>
  )
}

export function CloseIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="m5 5 10 10M15 5 5 15" />
    </svg>
  )
}

export function SettingsIcon({ size = 17, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <circle cx="10" cy="10" r="2.6" />
      <path d="M10 3v1.8M10 15.2V17M3 10h1.8M15.2 10H17M5.05 5.05l1.27 1.27M13.68 13.68l1.27 1.27M14.95 5.05l-1.27 1.27M6.32 13.68l-1.27 1.27" />
    </svg>
  )
}

export function ChevronDownIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="m5 8 5 5 5-5" />
    </svg>
  )
}

export function ArrowLeftIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="M16 10H4" />
      <path d="M9 5 4 10l5 5" />
    </svg>
  )
}

export function CheckIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="m4 10.5 4 4 8-9" />
    </svg>
  )
}

export function DownloadIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <path d="M10 3v9" />
      <path d="M6 8.5 10 12l4-3.5" />
      <path d="M4 16h12" />
    </svg>
  )
}

export function PersonIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...common(size, className)} aria-hidden="true">
      <circle cx="10" cy="7" r="3" />
      <path d="M4.5 16.5c.7-2.9 2.9-4.5 5.5-4.5s4.8 1.6 5.5 4.5" />
    </svg>
  )
}
