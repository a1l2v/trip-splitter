import { createSlice, nanoid } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Expense, ExpenseDraft, TripData } from '../types'

const initialState: TripData = { members: [], expenses: [] }

const tripSlice = createSlice({
  name: 'trip',
  initialState,
  reducers: {
    expenseAdded: {
      reducer(state, action: PayloadAction<Expense>) {
        state.expenses.push(action.payload)
      },
      // Creating the id here keeps the reducer pure and the form unaware of ids.
      prepare(draft: ExpenseDraft) {
        return { payload: { ...draft, id: nanoid() } }
      },
    },
    expenseDeleted(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((expense) => expense.id !== action.payload)
    },
  },
})

export const { expenseAdded, expenseDeleted } = tripSlice.actions
export const tripReducer = tripSlice.reducer
