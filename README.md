# Trip Splitter

Record shared trip expenses, split them equally, by exact amounts or by percentages, and see who owes whom.
React 19, Redux Toolkit, React Router 7 and strict TypeScript, with data kept in `localStorage`.

## How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest + React Testing Library
npm run typecheck  # strict, zero errors
npm run lint       # ESLint + typescript-eslint (strictTypeChecked)
npm run build
```

The app starts from `src/data/sample-data.json`. To start over, clear the `trip-splitter:v1` key in localStorage.

**Not finished.** There is no way to edit an expense or manage trip members.

The styling is hand-written CSS Modules with shared colour and spacing tokens in `src/index.css`. It starts in dark mode, with a toggle for light that is remembered, and below 640px each expense becomes a card.

## Rounding rule (the extra paisa)

Amounts are integers in paise everywhere. Percentages become basis points (33.33% → 3333), so no floating point touches money.
For equal and percent splits, everyone first gets their share rounded down.
The leftover paise then go, one each, to the members with the largest rounded-off remainder.
**Ties go to whoever comes first in the trip's member list.**
For an equal split every remainder is the same, so the extra paise go to the first members in trip order: ₹100 between Aarav, Diya and Kabir is ₹33.34 + ₹33.33 + ₹33.33.
All of this lives in `allocate()` in `src/lib/split.ts`.

## Three decisions

1. **Where state lives.** Redux holds only what's shared and persisted: members and expenses.
   Balances and the sorted list are derived with memoized selectors (`src/store/selectors.ts`), never stored, so they can't drift out of sync.
   UI-only state stays in components: the category filter, which expense is waiting for delete confirmation, and the form's inputs.
   The "expense added" message travels in router navigation state, and the page clears it so a reload doesn't show it again.

2. **localStorage in one subscriber.** `persistTrip()` in `src/store/store.ts` writes the trip whenever it changes, which keeps reducers pure and puts every write in one place.
   On startup `loadTripData()` reads the saved value and runs it through `parseTripData()`.
   That function checks the shape and the money rules: exact shares add up to the amount, percentages to 100, and every id is a real member.
   Anything unreadable falls back to the sample data. The sample JSON goes through the same parser instead of an `as` cast.

3. **The form keeps raw strings, and errors are derived.** The form state is one object of strings exactly as typed.
   `validateExpenseForm()` (pure, in `src/lib/validation.ts`) returns either a ready-to-save expense in paise or an error for every broken field.
   Errors are never stored. After the first Save they are recalculated on each render, so they always match the screen.
   The same functions drive the live "₹12.50 left to assign" hint.

## With another day

- Edit an expense, which would reuse the same form and validation.
- A "settle up" view showing the fewest payments that clear all balances.
- Keep the category filter in the URL (`?category=Food`) so it survives a reload.
- Browser end-to-end tests (Playwright) for the real `<dialog>` and the mobile layout.

## How I used AI

<!-- Fill this in yourself: 2–3 sentences on how you used AI tools. -->
