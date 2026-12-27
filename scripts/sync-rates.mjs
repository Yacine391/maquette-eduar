// ── Tarifs de l'espace d'administration → build du site ──────────────
// Lancé avant `vite build` (npm run build). Si DATABASE_URL est défini
// (Vercel) et que des tarifs ont été enregistrés dans l'admin, ils
// remplacent src/constants/rates-data.json pour ce build : tableau des
// tarifs, estimation du formulaire, JSON-LD et llms.txt suivent.
//
// Garde-fou (le site ne doit afficher que des informations vraies) : des
// textes citent les prix, l'acompte et l'attente incluse en toutes lettres.
// Si un montant cité n'existe plus dans les nouveaux tarifs, ou si
// l'acompte / l'attente diffèrent des valeurs écrites dans les textes,
// le build s'arrête : Vercel garde alors la version en ligne précédente.
// Sans base ou si elle est injoignable : valeurs versionnées, sans erreur.
// ────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FILE = path.join(root, 'src/constants/rates-data.json')
// Valeurs écrites en toutes lettres dans les textes (CLAUDE.md, conditions)
export const CONTENT_POLICY = { depositPct: 30, airportWaitMin: 60, otherWaitMin: 20 }

const walk = (dir, exts) => readdirSync(dir).flatMap(f => {
  const p = path.join(dir, f)
  return statSync(p).isDirectory() ? (f === 'generated' ? [] : walk(p, exts)) : exts.some(e => f.endsWith(e)) ? [p] : []
})

// Montants en euros cités littéralement dans les textes
export function citedPrices() {
  const files = [...walk(path.join(root, 'content/blog'), ['.md']), ...walk(path.join(root, 'src/content'), ['.js']), path.join(root, 'src/constants/translations.js')]
  const found = new Map()
  for (const f of files) {
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:€\s?(\d+)|(\d+)\s?€)/g)) {
      const n = Number(m[1] ?? m[2])
      if (!found.has(n)) found.set(n, path.relative(root, f))
    }
  }
  return found
}

export function checkCompatible(data) {
  const allowed = new Set(Object.values(data.rates).flatMap(r => Object.values(r)))
  const problems = []
  for (const [n, f] of citedPrices()) if (!allowed.has(n)) problems.push(`${n} € cité dans ${f} n’existe plus dans les tarifs`)
  for (const [k, v] of Object.entries(CONTENT_POLICY)) if (data.policy[k] !== v) problems.push(`${k} = ${data.policy[k]} (les textes indiquent ${v})`)
  return problems
}

async function main() {
  if (!process.env.DATABASE_URL) { console.log('sync-rates : pas de base de données, tarifs versionnés utilisés'); return }
  let data
  try {
    const { createPgStore } = await import('../api/_lib/pg-store.js')
    // 20 s au plus : une base qui ne répond pas ne bloque pas le build
    const timeout = new Promise((_, no) => setTimeout(() => no(new Error('délai dépassé')), 20000).unref())
    data = await Promise.race([createPgStore(process.env.DATABASE_URL).getSettings(), timeout])
  } catch (err) {
    console.warn(`sync-rates : base injoignable (${err.message}), tarifs versionnés utilisés`)
    return
  }
  const current = JSON.parse(readFileSync(FILE, 'utf8'))
  if (JSON.stringify(current) === JSON.stringify(data)) { console.log('sync-rates : tarifs identiques aux valeurs versionnées'); return }
  const problems = checkCompatible(data)
  if (problems.length) {
    console.error('sync-rates : DÉPLOIEMENT REFUSÉ — les tarifs de l’admin ne correspondent plus aux textes du site :\n  - ' + problems.join('\n  - ') +
      '\nMettez à jour les textes (ou rétablissez les tarifs dans l’admin) : la version en ligne reste inchangée.')
    process.exit(1)
  }
  writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n')
  console.log('sync-rates : tarifs de l’admin appliqués au build')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
