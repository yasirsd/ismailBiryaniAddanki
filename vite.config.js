import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { staticPages } from './scripts/pages/plugin.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const alias = { '@': path.resolve(__dirname, './src') }

export default defineConfig({
  // The home page is the React app; /menu/, /visit/, /photo-credits/ and
  // the 404 page are static HTML rendered at build time (scripts/pages).
  plugins: [react(), tailwindcss(), staticPages({ root: __dirname, alias })],
  resolve: { alias },
  optimizeDeps: {
    include: [
      'react-intersection-observer',
      'embla-carousel-react',
      'embla-carousel-autoplay',
      'lenis',
    ],
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        // Desktop scroll and below-fold sections load when the page asks
        // for them. Preloading them on every visit competes with the
        // hero and the story on a phone.
        return deps.filter((dep) => !/motion-gsap|lenis-|embla-|StoryDesktop|DumReveal|desktopScroll|desktop-scroll|Marquee|ChefPromise|Menu-|WhyUs|Stats-|Gallery|Testimonials|FAQ-|Contact-/.test(dep))
      },
    },
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
        menu: path.resolve(__dirname, 'menu/index.html'),
        visit: path.resolve(__dirname, 'visit/index.html'),
        credits: path.resolve(__dirname, 'photo-credits/index.html'),
        notFound: path.resolve(__dirname, '404.html'),
      },
      output: {
        manualChunks(id) {
          const norm = id.replaceAll('\\', '/')
          if (norm.includes('node_modules')) {
            if (norm.includes('gsap')) return 'motion-gsap'
            if (norm.includes('lenis')) return 'lenis'
            if (norm.includes('framer-motion') || norm.includes('/motion/')) {
              return 'motion-framer'
            }
            if (norm.includes('lucide-react')) return 'icons'
            if (
              norm.includes('react-dom') ||
              norm.includes('/react/') ||
              norm.includes('scheduler')
            ) {
              return 'react-vendor'
            }
            return
          }
          // Keep the cinema chunks from importing the entry back.
          // That cycle left the desktop story on its text fallback.
          if (norm.includes('/desktopScroll')) return 'desktop-scroll'
          // QA placeholder testimonials: their own chunk, requested only
          // under ?qa=testimonials on a loopback host, never by visitors.
          if (norm.includes('/src/data/testimonials.qa')) return 'qa-fixture'
          // The menu catalogue loads with the menu section, and the menu
          // book's photograph register with the book (lazy chunks, split by
          // their dynamic imports). Neither belongs in the first download.
          if (norm.includes('/src/data/menu')) return
          if (
            norm.includes('/src/lib/') ||
            norm.includes('/src/providers/') ||
            norm.includes('/src/data/') ||
            norm.includes('/src/hooks/') ||
            norm.includes('/src/components/effects/') ||
            norm.includes('/ChapterDock')
          ) {
            return 'shared'
          }
        },
      },
    },
  },
})
