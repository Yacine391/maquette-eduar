// ── /api/admin/booking?id=… — fiche d'une course ─────────────────────
//   GET              : fiche + paiements (export=1 : téléchargement JSON, RGPD)
//   PATCH            : statut (e-mails automatiques), prix de la course, notes,
//                      total reçu hors Stripe (manual_cents : virement, espèces)
//   DELETE           : suppression définitive (droit à l'effacement)
import { json, fail, readJson, guard } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { changeStatus, closeOpenLinks, LINK_WARNING } from '../_lib/actions.js'
import { STATUSES, canTransition, paymentAmountCents } from '../_lib/booking-rules.js'
import { cleanText } from '../../src/utils/bookingGuard.js'

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const idOf = (request) => {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  return ID.test(id) ? id : null
}

export const GET = guard(async (request) => {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const id = idOf(request)
  const booking = id && await auth.store.getBooking(id)
  if (!booking) return fail(404, 'Course introuvable')
  const payments = await auth.store.listPayments(id)
  if (new URL(request.url).searchParams.get('export') === '1')
    return json({ exported_at: new Date().toISOString(), booking, payments }, 200, { 'Content-Disposition': `attachment; filename="reservation-${id}.json"` })
  // Acompte proposé par défaut lors d'une saisie manuelle
  const { policy } = await auth.store.getSettings()
  const deposit = paymentAmountCents(booking.price_cents, booking.paid_cents, 'deposit', policy.depositPct)
  return json({ booking, payments, deposit_cents: deposit.amount ?? null })
})

export const PATCH = guard(async (request) => {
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
    if (['completed', 'cancelled'].includes(booking.status)) return fail(409, 'Course terminée ou annulée : prix non modifiable')
    if ((p === null && booking.zone !== 'quote') || p !== null && (!Number.isInteger(p) || p < 100 || p > 1000000)) return fail(400, 'Prix invalide')
    if ((p ?? 0) < booking.paid_cents) return fail(400, 'Prix inférieur au montant déjà payé')
    patch.price_cents = p
  }
  const manual = body.manual_cents
  if (manual !== undefined && (!Number.isInteger(manual) || manual < 0 || manual > 1000000)) return fail(400, 'Montant reçu invalide')
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return fail(400, 'Statut inconnu')
    if (!canTransition(booking.status, body.status)) return fail(409, `Passage impossible de « ${booking.status} » à « ${body.status} »`)
    // « Acompte payé » saisi à la main : montant nécessaire (solde, remboursement)
    const paid = booking.paid_cents + (manual === undefined ? 0 : manual - booking.manual_cents)
    if (body.status === 'deposit_paid' && paid <= 0) return fail(400, 'Indiquez le montant de l’acompte reçu')
  }
  if ('notes' in body) patch.notes = cleanText(body.notes, 2000) || null
  let current = Object.keys(patch).length ? await auth.store.updateBooking(id, patch) : booking

  if (manual !== undefined) current = await auth.store.setManualPaid(id, manual)

  let mails = []
  if (body.status !== undefined) {
    const res = await changeStatus(auth.store, current, body.status)
    if (res.error) return fail(409, res.error)
    current = res.booking
    mails = res.mails
  }
  // Prix modifié, paiement reçu autrement ou course annulée : l'ancien lien Stripe est fermé
  const newPrice = 'price_cents' in patch && patch.price_cents !== booking.price_cents
  const closed = !newPrice && manual === undefined && body.status !== 'cancelled' ? true : await closeOpenLinks(auth.store, id)
  return json({ booking: current, mails, ...(closed ? {} : { warning: `${LINK_WARNING}.` }) })
})

export const DELETE = guard(async (request) => {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response) return auth.response
  const id = idOf(request)
  if (id && !(await closeOpenLinks(auth.store, id))) return fail(409, `${LINK_WARNING}, puis réessayez.`)
  if (!id || !(await auth.store.deleteBooking(id))) return fail(404, 'Course introuvable')
  return json({ ok: true })
})
