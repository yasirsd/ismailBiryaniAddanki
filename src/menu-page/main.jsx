// /menu/: the page is complete HTML (scripts/pages/render.js). This adds the
// cinematic effects (cine.js) and the menu book on top.
import '../styles/fonts.css'
import '../styles/optical-glass.css'
import './cine.css'
import './cine.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BookHost } from '@/components/menu-book/BookHost'
import { GLASS_MATERIAL, OPTICAL_GLASS } from '@/config/glass'
import { installGlassPress } from '@/lib/glassPress'

// The book's controls share the site's glass material (src/config/glass.js).
document.documentElement.dataset.glass = GLASS_MATERIAL
if (OPTICAL_GLASS) installGlassPress()

const host = document.createElement('div')
host.id = 'book-host'
document.body.appendChild(host)
createRoot(host).render(
  <StrictMode>
    <BookHost />
  </StrictMode>
)
