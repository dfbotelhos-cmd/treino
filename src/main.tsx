import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { requestPersistentStorage } from './db/db'
import { applyStoredAccent } from './app/theme'

applyStoredAccent()
void requestPersistentStorage()

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
