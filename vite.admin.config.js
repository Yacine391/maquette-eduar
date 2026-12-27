// ── Build de l'espace d'administration (/admin) ──────────────────────
// Application React distincte du site public : son JS et sa CSS ne sont
// jamais chargés par les pages publiques (score Lighthouse inchangé).
// Lancé après le pré-rendu ; sortie dans dist/admin, servie avec une CSP
// dédiée (script-src 'self', style-src 'self') et noindex (vercel.json).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: path.join(dir, 'admin'),
  base: '/admin/',
  plugins: [react()],
  css: { postcss: { plugins: [tailwind(path.join(dir, 'admin/tailwind.config.js')), autoprefixer()] } },
  build: {
    outDir: path.join(dir, 'dist/admin'),
    emptyOutDir: true,
    sourcemap: false,
    modulePreload: false,
    assetsInlineLimit: 0,
  },
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
