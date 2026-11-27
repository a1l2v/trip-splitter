import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { sampleData } from './data/sampleData'
import { loadTripData } from './lib/storage'
import { makeStore, persistTrip } from './store/store'
import './index.css'

/** localStorage can throw (e.g. blocked cookies), so reach it carefully. */
function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const storage = getStorage()
const store = makeStore({ trip: loadTripData(storage, sampleData) })
if (storage !== null) persistTrip(store, storage)

const rootElement = document.getElementById('root')
if (rootElement === null) throw new Error('index.html is missing <div id="root">')

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
