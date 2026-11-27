/** aria-* props that tie an input to its hint and error. */
export function fieldAria(id: string, error: string | undefined, hasHint = false) {
  const describedBy = [hasHint ? `${id}-hint` : null, error !== undefined ? `${id}-error` : null]
    .filter((value) => value !== null)
    .join(' ')
  return {
    'aria-invalid': error !== undefined ? true : undefined,
    'aria-describedby': describedBy === '' ? undefined : describedBy,
  }
}
