// ── Actions de l'espace d'administration (partagées par les routes) ──
import { canTransition, mailsForTransition, paymentAmountCents, tablePriceCents } from './booking-rules.js'
import { buildMail, sendMail } from './mail.js'
import { createCheckout, expireCheckout, LINK_HOURS } from './stripe.js'
import { features, isStripeTestKey } from './features.js'

// Ferme les liens Stripe encore payables d'une course (nouveau lien,
// annulation, acompte reçu autrement) : le client ne peut pas payer deux fois.
// Renvoie faux si un lien n'a pas pu être fermé (peut-être déjà payé).
export async function closeOpenLinks(store, bookingId, env = process.env, deps = {}) {
  if (!features(env).stripe) return true
  const mode = isStripeTestKey(env.STRIPE_SECRET_KEY) ? 'cs_test_' : 'cs_live_'
  const limit = new Date(Date.now() - LINK_HOURS * 3600e3).toISOString()
  let ok = true
  for (const p of await store.listPayments(bookingId)) {
    // Déjà payé / fermé / expiré, ou créé avec les clés de l'autre mode
    if (p.status !== 'open' || p.created_at < limit || !p.session_id.startsWith(mode)) continue
    if (await expireCheckout(p.session_id, env, deps.fetch)) await store.expirePayment(p.session_id)
    else ok = false
  }
  return ok
}
export const LINK_WARNING = 'Un lien de paiement précédent n’a pas pu être fermé : il vient peut-être d’être payé. Vérifiez dans Stripe'

// Changement de statut + e-mails automatiques (envoyés une seule fois)
export async function changeStatus(store, booking, to, env = process.env, deps = {}) {
  if (!canTransition(booking.status, to)) return { error: `Passage impossible de « ${booking.status} » à « ${to} »` }
  const now = new Date()
  const patch = { status: to }
  if (to === 'completed') patch.completed_at = now.toISOString()
  if (to === 'cancelled') patch.cancelled_at = now.toISOString()
  let updated = await store.updateBooking(booking.id, patch)
  const mails = []
  for (const m of mailsForTransition(booking, to, now)) {
    const res = await sendMail(booking.email, buildMail(m.type, booking, { refund: m.refund }), env, deps.fetch)
    mails.push({ type: m.type, ...res })
    if (res.sent) updated = await store.updateBooking(booking.id, m.type === 'review' ? { review_mail_sent_at: now.toISOString() } : { cancel_mail_sent_at: now.toISOString() })
  }
  return { booking: updated, mails }
}

// Lien Stripe Checkout (acompte ou solde), montant calculé côté serveur
export async function createPaymentLink(store, booking, kind, send, env = process.env, deps = {}) {
  if (!features(env).stripe) return { status: 503, error: 'Paiement Stripe non configuré (STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET)' }
  if (['completed', 'cancelled'].includes(booking.status)) return { status: 409, error: 'Course terminée ou annulée' }
  const settings = await store.getSettings()
  // Trajet du tableau : prix recalculé depuis les tarifs en base ; sur devis : prix saisi dans la fiche
  let price = booking.price_cents
  if (booking.zone !== 'quote') {
    price = tablePriceCents(settings.rates, booking.zone, booking.vehicle)
    if (price !== booking.price_cents) booking = await store.updateBooking(booking.id, { price_cents: price })
  }
  const amount = paymentAmountCents(price, booking.paid_cents, kind, settings.policy.depositPct)
  if (amount.error) return { status: 409, error: amount.error }
  if (!(await closeOpenLinks(store, booking.id, env, deps))) return { status: 409, error: `${LINK_WARNING}, puis réessayez.` }
  const session = await createCheckout(booking, kind, amount.amount, settings.policy.depositPct, env, deps.fetch)
  if (session.error) return { status: 502, error: session.error }
  await store.insertPayment({ session_id: session.id, booking_id: booking.id, kind, amount_cents: amount.amount, url: session.url })
  if (booking.status === 'new') booking = await store.updateBooking(booking.id, { status: 'confirmed' })
  let mail = { sent: false, reason: 'Envoi non demandé' }
  if (send) mail = await sendMail(booking.email, buildMail('payment', booking, { kind, amountCents: amount.amount, url: session.url }), env, deps.fetch)
  return { url: session.url, amount_cents: amount.amount, booking, mail }
}
