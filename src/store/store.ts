import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { saveTripData } from '../lib/storage'
import { tripReducer } from './tripSlice'

const rootReducer = combineReducers({ trip: tripReducer })

export type RootState = ReturnType<typeof rootReducer>

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState })
}

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']

/**
 * Saves the trip to localStorage whenever it changes. Doing it in one
 * subscriber keeps reducers pure and puts every storage write in one place.
 * Returns the unsubscribe function.
 */
export function persistTrip(store: AppStore, storage: Pick<Storage, 'setItem'>): () => void {
  let lastSaved = store.getState().trip
  return store.subscribe(() => {
    const trip = store.getState().trip
    if (trip === lastSaved) return
    lastSaved = trip
    try {
      saveTripData(storage, trip)
    } catch {
      // Storage is full or blocked. The app keeps working in memory.
    }
  })
}
