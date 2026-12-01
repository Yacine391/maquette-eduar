// ── POST /api/stripe/webhook — checkout.session.completed ────────────
// Signature vérifiée sur le corps brut (STRIPE_WEBHOOK_SECRET). Paiement
// enregistré une seule fois (événement rejoué sans effet), course passée
// à « Acompte payé ».
import { json, fail, methodNotAllowed } from '../_lib/http.js'
import { getStore } from '../_lib/store.js'
import { verifyWebhook } from '../_lib/stripe.js'
import { features } from '../_lib/features.js'

export async function POST(request) {
  if (!features().stripe) return fail(503, 'Stripe non configuré')
  const payload = await request.text()
  if (payload.length > 512 * 1024) return fail(413, 'Trop volumineux')
  if (!verifyWebhook(payload, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) return fail(400, 'Signature invalide')
  let event
  try { event = JSON.parse(payload) } catch { return fail(400, 'JSON invalide') }
  if (event.type !== 'checkout.session.completed') return json({ received: true, ignored: event.type })

  const s = event.data?.object ?? {}
  if (s.payment_status !== 'paid') return json({ received: true, ignored: 'non payé' })
  const store = await getStore()
  const payment = await store.getPayment(s.id)
  if (!payment) return json({ received: true, ignored: 'session inconnue' })
  const amount = Number.isInteger(s.amount_total) ? s.amount_total : payment.amount_cents
  if (await store.markPaymentPaid(s.id, amount)) {
    const b = await store.getBooking(payment.booking_id)
    if (b) {
      const patch = { paid_cents: (b.paid_cents ?? 0) + amount }
      if (['new', 'confirmed'].includes(b.status)) patch.status = 'deposit_paid'
      await store.updateBooking(b.id, patch)
    }
  }
  return json({ received: true })
}

export const GET = methodNotAllowed
