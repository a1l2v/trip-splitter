/** Five colours, given out by each member's place in the trip. */
export function memberTone(index: number): number {
  return index % 5
}
