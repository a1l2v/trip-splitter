import { useCallback, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cx } from '../lib/classNames'
import { CheckIcon, ChevronDownIcon } from './icons'
import styles from './Select.module.css'
import { useDismiss } from './useDismiss'

export interface SelectOption<T extends string> {
  value: T
  label: string
  /** Shown before the label, in the list and in the closed field. */
  icon?: ReactNode
  /** Small extra detail on the right of the option in the list, such as a count. */
  meta?: string
}

interface SelectProps<T extends string> {
  id: string
  /** The chosen value, or '' when nothing is chosen. */
  value: string
  options: readonly SelectOption<T>[]
  placeholder: string
  onChange: (value: T) => void
  /** Which edge of the field the open list lines up with. Use 'end' near the right of the page. */
  align?: 'start' | 'end'
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * A dropdown that can show icons next to each option. It follows the ARIA
 * "select-only combobox" pattern: focus stays on the button, and the
 * highlighted option is announced through aria-activedescendant.
 */
export function Select<T extends string>({
  id,
  value,
  options,
  placeholder,
  onChange,
  align = 'start',
  ...aria
}: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]

  const close = useCallback(() => {
    setOpen(false)
  }, [])
  useDismiss(rootRef, open, close)

  function openList(index = selectedIndex === -1 ? 0 : selectedIndex) {
    setActive(index)
    setOpen(true)
  }

  function choose(index: number) {
    const option = options[index]
    if (option !== undefined) onChange(option.value)
    setOpen(false)
  }

  /** Typing a letter jumps to the next option that starts with it. */
  function matchFrom(start: number, key: string): number | null {
    for (let step = 1; step <= options.length; step += 1) {
      const index = (start + step) % options.length
      if (options[index]?.label.toLowerCase().startsWith(key.toLowerCase())) return index
    }
    return null
  }

  function handleKeyDown(event: KeyboardEvent) {
    const last = options.length - 1
    if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = matchFrom(open ? active : selectedIndex, event.key)
      if (match !== null) {
        if (open) setActive(match)
        else openList(match)
      }
      return
    }

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        openList()
      }
      return
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActive(Math.min(active + 1, last))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActive(Math.max(active - 1, 0))
        break
      case 'Home':
        event.preventDefault()
        setActive(0)
        break
      case 'End':
        event.preventDefault()
        setActive(last)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        break
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  const optionId = (index: number) => `${listId}-option-${String(index)}`

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        id={id}
        type="button"
        role="combobox"
        className={cx('input', styles.trigger)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => {
          if (open) setOpen(false)
          else openList()
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setOpen(false)
        }}
        {...aria}
      >
        {selected?.icon}
        <span className={cx(styles.value, selected === undefined && styles.placeholder)}>
          {selected?.label ?? placeholder}
        </span>
        <span className={cx(styles.chevron, open && styles.chevronOpen)}>
          <ChevronDownIcon size={16} />
        </span>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={cx('popover', styles.list, align === 'end' && styles.alignEnd)}
          // Keep focus on the button when an option is clicked.
          onMouseDown={(event) => {
            event.preventDefault()
          }}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={index === selectedIndex}
              className={cx(styles.option, index === active && styles.active)}
              onMouseMove={() => {
                setActive(index)
              }}
              onClick={() => {
                choose(index)
              }}
            >
              {option.icon}
              <span className={styles.optionLabel}>{option.label}</span>
              {option.meta !== undefined && (
                // The count is a visual extra; the option's name stays the label alone.
                <span className={styles.meta} aria-hidden="true">
                  {option.meta}
                </span>
              )}
              {index === selectedIndex && (
                <span className={styles.check}>
                  <CheckIcon size={16} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
