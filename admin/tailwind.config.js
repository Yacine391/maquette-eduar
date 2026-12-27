// Tailwind de l'espace d'administration (couleurs du site, police système)
import site from '../tailwind.config.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = path.dirname(fileURLToPath(import.meta.url))

export default {
  content: [path.join(dir, 'index.html'), path.join(dir, 'src/**/*.{js,jsx}')],
  theme: { extend: { colors: site.theme.extend.colors } },
  plugins: [],
}
