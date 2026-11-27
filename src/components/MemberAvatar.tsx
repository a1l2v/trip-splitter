import { cx } from '../lib/classNames'
import type { Member } from '../types'
import styles from './MemberAvatar.module.css'

interface MemberAvatarProps {
  member: Member
  /** From `memberTone` in lib/members; the same member gets the same colour everywhere. */
  tone: number
  size?: 'xs' | 'sm' | 'md'
  className?: string
}

/** A member's initial in their colour. Decorative: the name is always written nearby. */
export function MemberAvatar({ member, tone, size = 'md', className }: MemberAvatarProps) {
  return (
    <span
      className={cx('avatar', size === 'sm' && 'avatar-sm', size === 'xs' && styles.xs, className)}
      data-tone={tone}
      aria-hidden="true"
    >
      {member.name.charAt(0).toUpperCase()}
    </span>
  )
}

interface AvatarStackProps {
  members: readonly Member[]
  tones: Readonly<Record<string, number>>
  /** Show at most this many faces, then "+2". */
  max?: number
}

/** Small overlapping avatars, for "who is in this". Names are in each avatar's tooltip. */
export function AvatarStack({ members, tones, max = 4 }: AvatarStackProps) {
  const shown = members.slice(0, max)
  const extra = members.length - shown.length
  return (
    <span className={styles.stack} aria-hidden="true">
      {shown.map((member) => (
        <span key={member.id} title={member.name} className={styles.item}>
          <MemberAvatar member={member} tone={tones[member.id] ?? 0} size="xs" />
        </span>
      ))}
      {extra > 0 && <span className={cx(styles.item, styles.extra)}>+{extra}</span>}
    </span>
  )
}
