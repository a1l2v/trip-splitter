import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router'
import { App } from '../App'
import { sampleData } from '../data/sampleData'
import { makeStore } from '../store/store'
import type { TripData } from '../types'

/** Renders the whole app at `route` with its own store, like a fresh page load. */
export function renderApp(route = '/', trip: TripData = sampleData) {
  const store = makeStore({ trip })
  const user = userEvent.setup()
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </Provider>,
  )
  return { store, user, ...view }
}
