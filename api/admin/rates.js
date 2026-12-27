// ── /api/admin/rates — tarifs et conditions en base ──────────────────
//   GET : tarifs, acompte %, attente incluse, historique
//   PUT : enregistrement + historique + redéploiement du site (Deploy Hook)
//         pour que les pages statiques reprennent les nouveaux tarifs.
import { json, fail, readJson, guard } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { validateRates, validatePolicy } from '../_lib/booking-rules.js'
import { features } from '../_lib/features.js'

export const GET = guard(async (request) => {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  return json({ settings: await auth.store.getSettings(), history: await auth.store.listHistory() })
})

export const PUT = guard(async (request) => {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response) return auth.response
  const body = await readJson(request, 8192)
  const r = validateRates(body?.rates)
  if (r.error) return fail(400, r.error)
  const p = validatePolicy(body?.policy)
  if (p.error) return fail(400, p.error)
  const previous = await auth.store.getSettings()
  const next = { rates: r.rates, policy: p.policy }
  await auth.store.saveSettings(next, previous)

  let deploy = { triggered: false, reason: 'VERCEL_DEPLOY_HOOK_URL non configuré' }
  if (features().deploy) {
    try {
      const res = await fetch(process.env.VERCEL_DEPLOY_HOOK_URL, { method: 'POST' })
      deploy = res.ok ? { triggered: true } : { triggered: false, reason: `Deploy Hook : erreur ${res.status}` }
    } catch (err) { deploy = { triggered: false, reason: err.message } }
  }
  return json({ settings: next, deploy })
})
