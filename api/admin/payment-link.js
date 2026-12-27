// ── POST /api/admin/payment-link — lien Stripe Checkout ──────────────
// { id, kind: 'deposit' | 'full', send: true|false } → lien copiable et,
// si demandé, envoi par e-mail au client. Montant calculé côté serveur.
import { json, fail, readJson, methodNotAllowed, guard } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { createPaymentLink } from '../_lib/actions.js'

export const POST = guard(async (request) => {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response) return auth.response
  const body = await readJson(request, 2048)
  if (!body || !['deposit', 'full'].includes(body.kind) || typeof body.id !== 'string') return fail(400, 'Requête invalide')
  const booking = await auth.store.getBooking(body.id)
  if (!booking) return fail(404, 'Course introuvable')
  const res = await createPaymentLink(auth.store, booking, body.kind, body.send === true)
  if (res.error) return fail(res.status, res.error)
  return json(res)
})

export const GET = methodNotAllowed
