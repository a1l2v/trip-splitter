import type { ReactNode } from 'react'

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

/** The app's mark: a circle split into two halves. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="var(--color-primary)" />
      <path d="M16 7a9 9 0 0 1 0 18Z" fill="var(--color-primary-text)" />
      <circle cx="16" cy="16" r="9" fill="none" stroke="var(--color-primary-text)" strokeWidth="2.2" />
    </svg>
  )
}
