import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts (work offline, no Google Fonts request). Latin only: the site is in English.
import '@fontsource/michroma/latin-400.css'
import '@fontsource/saira/latin-400.css'
import '@fontsource/saira/latin-500.css'
import '@fontsource/saira/latin-600.css'
import '@fontsource/saira/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'

import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
