import { createSelector } from '@reduxjs/toolkit'
import { computeBalances } from '../lib/balances'
import { memberTone } from '../lib/members'
import type { RootState } from './store'

export const selectMembers = (state: RootState) => state.trip.members
export const selectExpenses = (state: RootState) => state.trip.expenses

/** Newest date first. Expenses on the same date: the one added last comes first. */
export const selectExpensesNewestFirst = createSelector([selectExpenses], (expenses) =>
  expenses
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.index - a.index)
    .map(({ expense }) => expense),
)

export const selectBalances = createSelector([selectMembers, selectExpenses], computeBalances)

/** Member id -> colour, so each person keeps one colour across the app. */
export const selectMemberTones = createSelector([selectMembers], (members) =>
  Object.fromEntries(members.map((member, index) => [member.id, memberTone(index)])),
)
