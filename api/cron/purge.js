// ── GET /api/cron/purge — purge RGPD quotidienne (Vercel Cron) ───────
// Demandes non suivies (Nouvelle) supprimées après 1 an, courses après
// 3 ans. Appel autorisé uniquement avec « Authorization: Bearer CRON_SECRET »
// (ajouté automatiquement par Vercel Cron).
import { json, fail, guard } from '../_lib/http.js'
import { getStore } from '../_lib/store.js'
import { purgeCutoffs } from '../_lib/booking-rules.js'
import { features } from '../_lib/features.js'
import { timingSafeEqual } from 'node:crypto'

export const GET = guard(async (request) => {
  if (!features().cron) return fail(503, 'Purge non configurée')
  const got = Buffer.from(request.headers.get('authorization') ?? '')
  const want = Buffer.from(`Bearer ${process.env.CRON_SECRET}`)
  if (got.length !== want.length || !timingSafeEqual(got, want)) return fail(401, 'Non autorisé')
  const store = await getStore()
  const deleted = await store.purge(purgeCutoffs())
  return json({ ok: true, deleted })
})
