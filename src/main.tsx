import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles/index.css'
import { App } from './App'
import { applyTheme, settingsStore } from './progress/settings'
import { dbClient } from './db/client'

applyTheme(settingsStore.get().theme)
settingsStore.subscribe(() => applyTheme(settingsStore.get().theme))
window.matchMedia?.('(prefers-color-scheme: light)').addEventListener('change', () => applyTheme(settingsStore.get().theme))

// Start PostgreSQL in the background as soon as the app loads.
void dbClient.start().catch(() => undefined)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
