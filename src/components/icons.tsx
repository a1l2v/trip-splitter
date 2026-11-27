import type { ReactNode } from 'react'
import type { Category } from '../types'

/** Inline SVG icons, drawn on a 24px grid. They are decorative, so screen readers skip them. */
function Svg({ size = 18, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function PlusIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function TrashIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </Svg>
  )
}

export function CheckIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="m5 12 5 5 9-10" />
    </Svg>
  )
}

export function XIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}

export function AlertIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5v.01" />
    </Svg>
  )
}

export function ReceiptIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Svg>
  )
}

export function FilterIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4 5h16l-6 8v5l-4 2v-7L4 5Z" />
    </Svg>
  )
}

export function MapIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </Svg>
  )
}

/** The app's mark: a map pin split into two halves, one solid and one faded. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="var(--color-primary)" />
      <path d="M16 26s-7-6.6-7-12a7 7 0 0 1 7-7Z" fill="var(--color-primary-text)" />
      <path d="M16 26s7-6.6 7-12a7 7 0 0 0-7-7Z" fill="var(--color-primary-text)" opacity="0.55" />
      <circle cx="16" cy="14" r="2.6" fill="var(--color-primary)" />
    </svg>
  )
}

export function CalendarIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  )
}

export function ChevronDownIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  )
}

export function ChevronLeftIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="m15 6-6 6 6 6" />
    </Svg>
  )
}

export function ChevronRightIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  )
}

export function ArrowRightIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Svg>
  )
}

/** One icon per expense category. */
export function CategoryIcon({ category, size }: { category: Category; size?: number }) {
  switch (category) {
    case 'Food':
      return (
        <Svg size={size}>
          <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2 1-3 4-3 7s1 4 3 4" />
        </Svg>
      )
    case 'Travel':
      return (
        <Svg size={size}>
          <path d="M5 16V9l2-4h10l2 4v7M3 16h18v3H3zM7 19v2M17 19v2M5 11h14" />
          <circle cx="8" cy="13.5" r="0.5" />
          <circle cx="16" cy="13.5" r="0.5" />
        </Svg>
      )
    case 'Stay':
      return (
        <Svg size={size}>
          <path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6" />
          <circle cx="7" cy="11" r="2" />
        </Svg>
      )
    case 'Activities':
      return (
        <Svg size={size}>
          <path d="M2 16c2 0 2-1.5 4-1.5S8 16 10 16s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 20c2 0 2-1.5 4-1.5S8 20 10 20s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" />
          <circle cx="15" cy="7" r="3" />
        </Svg>
      )
    case 'Other':
      return (
        <Svg size={size}>
          <path d="M3 12V4h8l10 10-8 8L3 12Z" />
          <circle cx="7.5" cy="8.5" r="1.2" />
        </Svg>
      )
  }
}

export function SunIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Svg>
  )
}

export function MoonIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </Svg>
  )
}

export function GridIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" />
    </Svg>
  )
}
