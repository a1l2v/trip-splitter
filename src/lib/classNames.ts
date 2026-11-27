/** Joins class names, skipping empty ones: cx('a', false, undefined, 'b') -> "a b". */
export function cx(...classNames: (string | false | null | undefined)[]): string {
  return classNames.filter((name) => typeof name === 'string' && name !== '').join(' ')
}
