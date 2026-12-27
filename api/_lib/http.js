// ── Outils HTTP des fonctions serverless (/api) ──────────────────────
// Réponses JSON sans cache, lecture du corps avec taille limitée, origine
// autorisée (protection CSRF : seules les pages du site peuvent écrire),
// adresse IP hachée (limitation des tentatives sans stocker l'IP en clair).
// Les fichiers de api/_lib ne sont pas exposés comme routes par Vercel.
// ────────────────────────────────────────────────────────────────────
import { createHash } from 'node:crypto'

export const SITE = (process.env.PUBLIC_SITE_URL || 'https://cdgtransfertvtc.fr').replace(/\/$/, '')

// Adresse des liens envoyés : le site, ou l'aperçu Vercel lors d'un essai
// (jamais l'en-tête Host de la requête)
export const siteBase = (env) => (env.PUBLIC_SITE_URL
  || (env.VERCEL_ENV === 'preview' && env.VERCEL_BRANCH_URL ? `https://${env.VERCEL_BRANCH_URL}` : SITE)).replace(/\/$/, '')

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...BASE_HEADERS, ...extra } })
}

export const fail = (status, error, extra) => json({ error }, status, extra)

// Corps JSON (64 Ko au plus) ; null si invalide
export async function readJson(request, max = 64 * 1024) {
  const text = await request.text()
  if (text.length > max) return null
  try {
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null
  } catch { return null }
}

// Origines autorisées à appeler l'API en écriture : le site (avec ou sans
// www) et, sur un aperçu Vercel, l'URL du déploiement et celle de la branche.
export function allowedOrigins(env = process.env) {
  const list = new Set([SITE, SITE.replace('://', '://www.')])
  // Aperçus Vercel : URL du déploiement et URL stable de la branche
  if (env.VERCEL_URL) list.add(`https://${env.VERCEL_URL}`)
  if (env.VERCEL_BRANCH_URL) list.add(`https://${env.VERCEL_BRANCH_URL}`)
  if (env.ADMIN_EXTRA_ORIGIN) list.add(env.ADMIN_EXTRA_ORIGIN.replace(/\/$/, ''))
  return list
}

export function sameOrigin(request, env = process.env) {
  const origin = request.headers.get('origin')
  return !!origin && allowedOrigins(env).has(origin)
}

// Empreinte de l'adresse IP (jamais stockée en clair)
export function ipHash(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || request.headers.get('x-real-ip') || 'inconnue'
  return createHash('sha256').update(`cdgtv:${ip}`).digest('hex').slice(0, 32)
}

// Base injoignable ou erreur imprévue : réponse 503 propre (sans détail
// technique), message court dans les journaux Vercel. Stripe renvoie son
// événement après un 503 : aucun paiement n'est perdu.
export const guard = (handler) => async (request) => {
  try { return await handler(request) } catch (err) {
    console.error(`API ${new URL(request.url).pathname} : ${String(err?.message ?? err).slice(0, 200)}`)
    return fail(503, 'Base de données momentanément injoignable : réessayez dans quelques minutes')
  }
}

export const methodNotAllowed = () => fail(405, 'Méthode non autorisée')
