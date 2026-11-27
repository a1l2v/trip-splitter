import { parseTripData } from '../lib/storage'
import type { TripData } from '../types'
import rawSample from './sample-data.json'

/**
 * The JSON import is typed loosely (category is just `string`), so we run it
 * through the same parser as saved data instead of casting it.
 */
function loadSample(): TripData {
  const parsed = parseTripData(rawSample)
  if (parsed === null) throw new Error('src/data/sample-data.json does not match the expected shape')
  return parsed
}

export const sampleData: TripData = loadSample()
