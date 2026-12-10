import './lib/observerFallback'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './index.css'
import './styles/mobile-ui.css'
import App from './App.jsx'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { GLASS_MATERIAL, OPTICAL_GLASS } from './config/glass'
import { installGlassPress } from './lib/glassPress'

// Glass material (src/config/glass.js): set before the first render.
document.documentElement.dataset.glass = GLASS_MATERIAL
if (OPTICAL_GLASS) installGlassPress()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
