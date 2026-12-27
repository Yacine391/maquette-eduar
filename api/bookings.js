// ── POST /api/bookings — enregistrement d'une demande du formulaire ──
// En plus de l'e-mail EmailJS (inchangé). Même validation et même
// anti-spam que le formulaire, appliqués côté serveur : origine du site,
// champ piège, délai minimal, 5 demandes par IP en 10 min.
// Sans base de données configurée : 503, le site continue de marcher.
// ────────────────────────────────────────────────────────────────────
import { json, fail, readJson, sameOrigin, ipHash, methodNotAllowed, guard } from './_lib/http.js'
import { getStore } from './_lib/store.js'
import { parseBookingRequest, announcedPriceCents } from './_lib/booking-rules.js'
import DEFAULTS from '../src/constants/rates-data.json' with { type: 'json' }
import { MIN_DELAY_MS } from '../src/utils/bookingGuard.js'

export const LIMIT = { max: 5, windowMs: 10 * 60 * 1000 }

export const POST = guard(async (request) => {
  const store = await getStore()
  if (!store) return fail(503, 'Enregistrement désactivé')
  if (!sameOrigin(request)) return fail(403, 'Origine refusée')
  const body = await readJson(request)
  if (!body) return fail(400, 'Requête invalide')
  // Robot : champ piège rempli ou envoi trop rapide → réponse neutre, rien n'est enregistré
  if (body.website || !(Number(body.elapsedMs) >= MIN_DELAY_MS)) return json({ ok: true })
  const ip = ipHash(request)
  const since = new Date(Date.now() - LIMIT.windowMs).toISOString()
  if (await store.countEvents('booking', ip, since) >= LIMIT.max) return fail(429, 'Trop de demandes')
  const parsed = parseBookingRequest(body)
  if (parsed.errors) return json({ error: 'Champs invalides', fields: parsed.errors }, 422)
  const settings = await store.getSettings()
  const past = [DEFAULTS.rates, ...(await store.listHistory()).flatMap(h => [h.before?.rates, h.after?.rates])]
  await store.addEvent('booking', ip)
  const b = await store.insertBooking({ ...parsed.record, price_cents: announcedPriceCents(body.priceSeen, settings.rates, past, parsed.record.zone, parsed.record.vehicle) })
  return json({ ok: true, id: b.id }, 201)
})

export const GET = methodNotAllowed
