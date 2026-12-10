// /menu/: the page is complete HTML (scripts/pages/render.js). This adds the
// cinematic effects (cine.js) and the menu book on top.
import '../styles/fonts.css'
import './cine.css'
import './cine.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BookHost } from '@/components/menu-book/BookHost'

const host = document.createElement('div')
host.id = 'book-host'
document.body.appendChild(host)
createRoot(host).render(
  <StrictMode>
    <BookHost />
  </StrictMode>
)
