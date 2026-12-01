// ── /api/admin/booking?id=… — fiche d'une course ─────────────────────
//   GET              : fiche + paiements (export=1 : téléchargement JSON, RGPD)
//   PATCH            : statut (e-mails automatiques), prix sur devis, notes,
//                      acompte reçu par virement (paid_cents)
//   DELETE           : suppression définitive (droit à l'effacement)
import { json, fail, readJson } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { changeStatus } from '../_lib/actions.js'
import { STATUSES } from '../_lib/booking-rules.js'
import { cleanText } from '../../src/utils/bookingGuard.js'

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const idOf = (request) => {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  return ID.test(id) ? id : null
}

export async function GET(request) {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const id = idOf(request)
  const booking = id && await auth.store.getBooking(id)
  if (!booking) return fail(404, 'Course introuvable')
  const payments = await auth.store.listPayments(id)
  if (new URL(request.url).searchParams.get('export') === '1')
    return json({ exported_at: new Date().toISOString(), booking, payments }, 200, { 'Content-Disposition': `attachment; filename="reservation-${id}.json"` })
  return json({ booking, payments })
}

export async function PATCH(request) {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response) return auth.response
  const id = idOf(request)
  const booking = id && await auth.store.getBooking(id)
  if (!booking) return fail(404, 'Course introuvable')
  const body = await readJson(request, 8192)
  if (!body) return fail(400, 'Requête invalide')

  const patch = {}
  if ('price_cents' in body) {
    const p = body.price_cents
    if (booking.zone !== 'quote') return fail(400, 'Prix fixé par le tableau des tarifs')
    if (p !== null && (!Number.isInteger(p) || p < 100 || p > 1000000)) return fail(400, 'Prix invalide')
    patch.price_cents = p
  }
  if ('paid_cents' in body) {
    const p = body.paid_cents
    if (!Number.isInteger(p) || p < 0 || p > 1000000) return fail(400, 'Montant payé invalide')
    patch.paid_cents = p
  }
  if ('notes' in body) patch.notes = cleanText(body.notes, 2000) || null
  let current = Object.keys(patch).length ? await auth.store.updateBooking(id, patch) : booking

  let mails = []
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return fail(400, 'Statut inconnu')
    const res = await changeStatus(auth.store, current, body.status)
    if (res.error) return fail(409, res.error)
    current = res.booking
    mails = res.mails
  }
  return json({ booking: current, mails })
}

export async function DELETE(request) {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response) return auth.response
  const id = idOf(request)
  if (!id || !(await auth.store.deleteBooking(id))) return fail(404, 'Course introuvable')
  return json({ ok: true })
}
