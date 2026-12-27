// ── POST /api/stripe/webhook — paiements reçus ───────────────────────
// Signature vérifiée sur le corps brut (STRIPE_WEBHOOK_SECRET). Paiement
// enregistré une seule fois et course passée à « Acompte payé » dans une
// même écriture (recordPayment) : événement rejoué ou reçu en double sans
// effet, panne de base → 503 et Stripe renvoie l'événement.
import { json, fail, methodNotAllowed, guard } from '../_lib/http.js'
import { getStore } from '../_lib/store.js'
import { verifyWebhook } from '../_lib/stripe.js'
import { features } from '../_lib/features.js'

// async_payment_succeeded : moyens de paiement à confirmation différée
const PAID_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded']

export const POST = guard(async (request) => {
  if (!features().stripe) return fail(503, 'Stripe non configuré')
  const payload = await request.text()
  if (payload.length > 512 * 1024) return fail(413, 'Trop volumineux')
  if (!verifyWebhook(payload, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) return fail(400, 'Signature invalide')
  let event
  try { event = JSON.parse(payload) } catch { return fail(400, 'JSON invalide') }
  if (!PAID_EVENTS.includes(event.type)) return json({ received: true, ignored: event.type })

  const s = event.data?.object ?? {}
  if (s.payment_status !== 'paid') return json({ received: true, ignored: 'non payé' })
  const store = await getStore()
  const payment = await store.getPayment(s.id)
  if (!payment) {
    console.warn(`Stripe : paiement reçu pour une session inconnue (${String(s.id).slice(0, 80)}), à vérifier dans Stripe`)
    return json({ received: true, ignored: 'session inconnue' })
  }
  await store.recordPayment(s.id, Number.isInteger(s.amount_total) ? s.amount_total : payment.amount_cents)
  return json({ received: true })
})

export const GET = methodNotAllowed
