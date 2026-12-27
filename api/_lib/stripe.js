// ── Stripe (compte du client) — sans SDK, par l'API REST ─────────────
// • createCheckout : session Stripe Checkout avec price_data (montant
//   calculé côté serveur, aucun produit à maintenir), métadonnées de la
//   course ; la carte est saisie sur la page Stripe, jamais sur le site ;
// • verifyWebhook : signature Stripe-Signature (HMAC SHA-256 du corps brut,
//   tolérance 5 min) — un événement non signé est refusé ;
// • expireCheckout : ferme un ancien lien (jamais deux liens payables).
// Seul droit nécessaire pour une clé restreinte (rk_…) : « Checkout
// Sessions : écriture » (création et expiration, aucun autre appel).
// Clés : STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (variables Vercel).
// ────────────────────────────────────────────────────────────────────
import { createHmac, timingSafeEqual } from 'node:crypto'
import { SITE } from './http.js'

const KIND_LABEL = {
  fr: { deposit: 'Acompte', full: 'Paiement' },
  en: { deposit: 'Deposit', full: 'Payment' },
}

// Retour client : le site, ou l'aperçu Vercel lors d'un essai
const siteBase = (env) => (env.PUBLIC_SITE_URL
  || (env.VERCEL_ENV === 'preview' && env.VERCEL_BRANCH_URL ? `https://${env.VERCEL_BRANCH_URL}` : SITE)).replace(/\/$/, '')

export const LINK_HOURS = 23

export function checkoutParams(booking, kind, amountCents, depositPct, env = process.env) {
  const l = booking.lang === 'fr' ? 'fr' : 'en'
  const label = kind === 'deposit' ? `${KIND_LABEL[l].deposit} ${depositPct} %` : KIND_LABEL[l].full
  const ride = `${booking.ride_date.split('-').reverse().join('/')} ${booking.ride_time}`
  const p = new URLSearchParams({
    mode: 'payment',
    locale: l,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(amountCents),
    'line_items[0][price_data][product_data][name]': `CDG TRANSFERT VTC — ${label} — ${ride}`.slice(0, 250),
    'metadata[booking_id]': booking.id,
    'metadata[kind]': kind,
    'payment_intent_data[metadata][booking_id]': booking.id,
    success_url: `${siteBase(env)}/paiement-recu`,
    cancel_url: `${siteBase(env)}${l === 'fr' ? '/' : '/en'}`,
    expires_at: String(Math.floor(Date.now() / 1000) + LINK_HOURS * 3600),
  })
  if (booking.email) p.set('customer_email', booking.email)
  return p
}

export async function createCheckout(booking, kind, amountCents, depositPct, env = process.env, fetchImpl = fetch) {
  const res = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY.trim()}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: checkoutParams(booking, kind, amountCents, depositPct, env),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.id || !data.url) return { error: data?.error?.message || `Stripe : erreur ${res.status}` }
  return { id: data.id, url: data.url }
}

// Ferme une session encore ouverte ; faux si Stripe refuse (déjà payée…)
export async function expireCheckout(sessionId, env = process.env, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}/expire`, {
      method: 'POST', headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY.trim()}` },
    })
    return res.ok
  } catch { return false }
}

export function signPayload(payload, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const sig = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')
  return `t=${timestamp},v1=${sig}`
}

export function verifyWebhook(payload, header, secret, toleranceSec = 300, now = Date.now()) {
  if (!header || !secret) return false
  secret = secret.trim()
  const parts = {}
  const sigs = []
  for (const item of String(header).split(',')) {
    const [k, v] = item.split('=')
    if (k === 't') parts.t = v
    if (k === 'v1') sigs.push(v)
  }
  const t = Number(parts.t)
  if (!Number.isInteger(t) || Math.abs(now / 1000 - t) > toleranceSec || !sigs.length) return false
  const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex'))
  return sigs.some(s => { const b = Buffer.from(s); return b.length === expected.length && timingSafeEqual(b, expected) })
}
