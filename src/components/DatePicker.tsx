import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { cx } from '../lib/classNames'
import {
  addDays,
  addMonths,
  compareMonths,
  formatDate,
  formatLongDate,
  formatMonth,
  isValidISODate,
  monthOf,
  monthWeeks,
  weekdayIndex,
} from '../lib/date'
import type { CalendarMonth } from '../lib/date'
import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from './icons'
import styles from './DatePicker.module.css'
import { useDismiss } from './useDismiss'

const WEEKDAYS = [
  { short: 'Mo', long: 'Monday' },
  { short: 'Tu', long: 'Tuesday' },
  { short: 'We', long: 'Wednesday' },
  { short: 'Th', long: 'Thursday' },
  { short: 'Fr', long: 'Friday' },
  { short: 'Sa', long: 'Saturday' },
  { short: 'Su', long: 'Sunday' },
]

interface DatePickerProps {
  id: string
  /** YYYY-MM-DD, or '' when nothing is chosen. */
  value: string
  /** The latest date that can be picked, YYYY-MM-DD. It is also "today". */
  max: string
  onChange: (value: string) => void
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** The same day number in another month, moved back to the month's last day if needed. */
function sameDayInMonth(value: string, month: CalendarMonth): string {
  const days = monthWeeks(month)
    .flat()
    .filter((day) => day !== null)
  const wanted = Number(value.slice(8, 10))
  return days[Math.min(wanted, days.length) - 1] ?? days[0] ?? value
}

/**
 * A button that opens a month calendar. Days after `max` are disabled.
 * Keyboard: arrows move by day and week, Home and End jump to the week's
 * start and end, Page Up and Page Down change month, Escape closes.
 */
export function DatePicker({ id, value, max, onChange, ...aria }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  // The day that holds keyboard focus inside the calendar.
  const [focusDay, setFocusDay] = useState(() => (isValidISODate(value) ? value : max))
  const view = monthOf(focusDay)

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const gridRef = useRef<HTMLTableElement>(null)
  const captionId = useId()

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  const dismiss = useCallback(() => {
    close(false)
  }, [close])
  useDismiss(rootRef, open, dismiss)

  // Move focus to the focused day when the calendar opens and on arrow keys,
  // but not after the month buttons, so repeated presses keep working.
  const focusGridRef = useRef(false)
  useEffect(() => {
    if (!open || !focusGridRef.current) return
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus()
  }, [open, focusDay])

  function toggle() {
    if (!open) {
      setFocusDay(isValidISODate(value) ? value : max)
      focusGridRef.current = true
    }
    setOpen(!open)
  }

  function moveFocus(day: string) {
    setFocusDay(day > max ? max : day)
  }

  function choose(day: string) {
    onChange(day)
    setFocusDay(day)
    close(true)
  }

  function showMonth(month: CalendarMonth) {
    focusGridRef.current = false
    moveFocus(sameDayInMonth(focusDay, month))
  }

  function handleGridKeyDown(event: KeyboardEvent) {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focusDay, -1),
      ArrowRight: () => addDays(focusDay, 1),
      ArrowUp: () => addDays(focusDay, -7),
      ArrowDown: () => addDays(focusDay, 7),
      Home: () => addDays(focusDay, -weekdayIndex(focusDay)),
      End: () => addDays(focusDay, 6 - weekdayIndex(focusDay)),
      PageUp: () => sameDayInMonth(focusDay, addMonths(view, -1)),
      PageDown: () => sameDayInMonth(focusDay, addMonths(view, 1)),
    }
    const move = moves[event.key]
    if (move === undefined) return
    event.preventDefault()
    focusGridRef.current = true
    moveFocus(move())
  }

  const atLatestMonth = compareMonths(view, monthOf(max)) >= 0
  const yesterday = addDays(max, -1)
  const relative = value === max ? 'Today' : value === yesterday ? 'Yesterday' : null

  return (
    <div
      ref={rootRef}
      className={styles.root}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          close(true)
        }
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={cx('input', styles.trigger)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        {...aria}
      >
        <span className={styles.triggerIcon}>
          <CalendarIcon size={18} />
        </span>
        <span className={cx(styles.triggerText, value === '' && styles.placeholder)}>
          {value === '' ? 'Choose a date' : formatDate(value)}
        </span>
        {relative !== null && <span className={styles.relative}>{relative}</span>}
        <span className={cx(styles.chevron, open && styles.chevronOpen)}>
          <ChevronDownIcon size={16} />
        </span>
      </button>

      {open && (
        <div className={cx('popover', styles.panel)} role="dialog" aria-labelledby={captionId}>
          <div className={styles.header}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous month"
              onClick={() => {
                showMonth(addMonths(view, -1))
              }}
            >
              <ChevronLeftIcon />
            </button>
            <p id={captionId} className={styles.caption} aria-live="polite">
              {formatMonth(view)}
            </p>
            <button
              type="button"
              className="icon-btn"
              aria-label="Next month"
              disabled={atLatestMonth}
              onClick={() => {
                showMonth(addMonths(view, 1))
              }}
            >
              <ChevronRightIcon />
            </button>
          </div>

          <table ref={gridRef} className={styles.grid} onKeyDown={handleGridKeyDown}>
            <thead>
              <tr>
                {WEEKDAYS.map((weekday) => (
                  <th key={weekday.short} scope="col" abbr={weekday.long}>
                    {weekday.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthWeeks(view).map((week, row) => (
                <tr key={row}>
                  {week.map((day, column) => (
                    <td key={day ?? `empty-${String(column)}`}>
                      {day !== null && (
                        <button
                          type="button"
                          data-day={day}
                          className={cx(
                            styles.day,
                            day === value && styles.selected,
                            day === max && styles.today,
                          )}
                          tabIndex={day === focusDay ? 0 : -1}
                          disabled={day > max}
                          aria-label={formatLongDate(day)}
                          aria-pressed={day === value}
                          aria-current={day === max ? 'date' : undefined}
                          onClick={() => {
                            choose(day)
                          }}
                        >
                          {Number(day.slice(8, 10))}
                        </button>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.shortcut}
              onClick={() => {
                choose(yesterday)
              }}
            >
              Yesterday
            </button>
            <button
              type="button"
              className={styles.shortcut}
              onClick={() => {
                choose(max)
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
