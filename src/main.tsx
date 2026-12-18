import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppGate } from './features/auth/AppGate'
import { startAccountFlow } from './cloud/accountFlow'
import { requestPersistentStorage } from './db/db'
import { applyStoredAccent } from './app/theme'
import { startUpdates } from './app/pwa'

applyStoredAccent()
void requestPersistentStorage()
void startAccountFlow()
startUpdates()

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <AppGate />
  </StrictMode>,
)
