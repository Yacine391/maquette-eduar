// ── Espace d'administration et API (/api) ────────────────────────────
// Stockage en mémoire (api/_lib/memory-store.js), aucun appel réseau réel :
// fetch est remplacé par un faux Stripe / Resend / Deploy Hook.
// Vérifie : désactivation propre sans clés, authentification (hachage,
// cookie, limitation), CSRF, enregistrement des demandes (validation,
// anti-spam), statuts et e-mails, calcul des montants, webhook signé,
// tarifs, purge RGPD, robots / noindex, CSP de /admin.
// ────────────────────────────────────────────────────────────────────
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createMemoryStore } from '../api/_lib/memory-store.js'
import { hashPassword, verifyPassword, COOKIE } from '../api/_lib/auth.js'
import { features } from '../api/_lib/features.js'
import { paymentAmountCents, remainingCents, canTransition, mailsForTransition, parisToUtc, shouldPurge, tablePriceCents, validateRates } from '../api/_lib/booking-rules.js'
import { verifyWebhook, signPayload, checkoutParams } from '../api/_lib/stripe.js'
import { buildMail } from '../api/_lib/mail.js'
import * as bookingsApi from '../api/bookings.js'
import * as loginApi from '../api/admin/login.js'
import * as passwordApi from '../api/admin/password.js'
import * as logoutApi from '../api/admin/logout.js'
import * as sessionApi from '../api/admin/session.js'
import * as listApi from '../api/admin/bookings.js'
import * as bookingApi from '../api/admin/booking.js'
import * as linkApi from '../api/admin/payment-link.js'
import * as ratesApi from '../api/admin/rates.js'
import * as webhookApi from '../api/stripe/webhook.js'
import * as purgeApi from '../api/cron/purge.js'
import { robotsTxt, sitemapXml } from '../src/seo/files.js'
import DEFAULTS from '../src/constants/rates-data.json' with { type: 'json' }

const ORIGIN = 'https://cdgtransfertvtc.fr'
const PASSWORD = 'motdepasse-de-test-123'
const HASH = hashPassword(PASSWORD)
const ENV_KEYS = ['DATABASE_URL', 'ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'ADMIN_MAIL_FROM', 'PUBLIC_SITE_URL', 'VERCEL_ENV', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'RESEND_API_KEY', 'MAIL_FROM', 'VERCEL_DEPLOY_HOOK_URL', 'CRON_SECRET', 'VERCEL_URL', 'VERCEL_BRANCH_URL']
const realFetch = globalThis.fetch
let store, calls

function setEnv(extra = {}) {
  for (const k of ENV_KEYS) delete process.env[k]
  Object.assign(process.env, { ADMIN_EMAIL: 'eduard@example.com' }, extra)
}

beforeEach(() => {
  store = createMemoryStore()
  store.db.account = { password_hash: HASH, version: 1 }
  globalThis.__CDGTV_TEST_STORE__ = store
  setEnv()
  calls = []
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init })
    if (String(url).includes('stripe.com')) return new Response(JSON.stringify({ id: `cs_test_${calls.length}`, url: `https://checkout.stripe.com/c/pay/cs_test_${calls.length}` }), { status: 200 })
    return new Response('{}', { status: 200 })
  }
})
process.on('exit', () => { globalThis.fetch = realFetch })

const req = (path, { method = 'GET', body, headers = {}, cookie, csrf, origin = ORIGIN, ip = '203.0.113.7' } = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...(origin ? { origin } : {}),
      ...(cookie ? { cookie } : {}), ...(csrf ? { 'x-csrf-token': csrf } : {}), ...headers },
  })

async function signIn() {
  const res = await loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'Eduard@example.com', password: PASSWORD } }))
  assert.equal(res.status, 200)
  const cookie = res.headers.get('set-cookie').split(';')[0]
  const { csrf } = await res.json()
  return { cookie, csrf }
}

const future = (days = 10) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)
const validBooking = (over = {}) => ({
  name: 'Jean Dupont', email: 'jean@example.com', phone: '+33 6 12 34 56 78', date: future(), time: '10:30',
  pickup: '10 rue de Rivoli 75001 Paris', dropoff: 'Aéroport CDG Terminal 2E', flightNumber: 'AF123',
  vehicleId: 'business', childSeats: '1', passengers: '2', luggage: '2', lang: 'fr', website: '', elapsedMs: 8000, ...over,
})

async function createBooking(over) {
  const res = await bookingsApi.POST(req('/api/bookings', { method: 'POST', body: validBooking(over) }))
  assert.equal(res.status, 201)
  return (await res.json()).id
}

// ── Désactivation propre ─────────────────────────────────────────────
test('sans clés : chaque fonction est désactivée (503), sans erreur', async () => {
  delete globalThis.__CDGTV_TEST_STORE__
  setEnv(); delete process.env.ADMIN_EMAIL
  assert.deepEqual(features(), { database: false, admin: false, stripe: false, stripeTest: false, adminMail: false, mail: false, deploy: false, cron: false })
  assert.equal((await bookingsApi.POST(req('/api/bookings', { method: 'POST', body: validBooking() }))).status, 503)
  assert.equal((await loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'a@b.fr', password: 'x' } }))).status, 503)
  assert.equal((await sessionApi.GET(req('/api/admin/session'))).status, 503)
  assert.equal((await webhookApi.POST(req('/api/stripe/webhook', { method: 'POST', body: '{}' }))).status, 503)
  assert.equal((await purgeApi.GET(req('/api/cron/purge'))).status, 503)
  globalThis.__CDGTV_TEST_STORE__ = store
})

// ── Authentification ─────────────────────────────────────────────────
test('mot de passe : hachage scrypt salé, vérification en temps constant', () => {
  assert.match(HASH, /^scrypt\$16384\$8\$5\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/)
  assert.notEqual(hashPassword(PASSWORD), HASH, 'sel aléatoire')
  assert.ok(verifyPassword(PASSWORD, HASH))
  assert.ok(!verifyPassword('mauvais', HASH))
  assert.ok(!verifyPassword(PASSWORD, 'n’importe quoi'))
})

test('connexion : cookie __Host- HttpOnly Secure SameSite=Strict, session puis déconnexion', async () => {
  const res = await loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'eduard@example.com', password: PASSWORD } }))
  const set = res.headers.get('set-cookie')
  assert.match(set, new RegExp(`^${COOKIE}=[A-Za-z0-9_-]{43}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800$`))
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const cookie = set.split(';')[0]
  // seule l'empreinte du jeton est stockée
  assert.ok(![...store.db.sessions.keys()].includes(cookie.split('=')[1]))
  const s = await sessionApi.GET(req('/api/admin/session', { cookie }))
  assert.equal(s.status, 200)
  const { csrf } = await s.json()
  const out = await logoutApi.POST(req('/api/admin/logout', { method: 'POST', cookie, csrf }))
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal((await sessionApi.GET(req('/api/admin/session', { cookie }))).status, 401)
})

test('connexion : identifiants faux refusés, 5 échecs par IP → blocage 15 min', async () => {
  const bad = () => loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'eduard@example.com', password: 'faux' } }))
  for (let i = 0; i < 5; i++) assert.equal((await bad()).status, 401)
  assert.equal((await bad()).status, 429)
  // même le bon mot de passe est bloqué pendant la fenêtre
  const ok = await loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'eduard@example.com', password: PASSWORD } }))
  assert.equal(ok.status, 429)
  // une autre IP n'est pas bloquée
  const other = await loginApi.POST(req('/api/admin/login', { method: 'POST', ip: '198.51.100.9', body: { email: 'eduard@example.com', password: PASSWORD } }))
  assert.equal(other.status, 200)
})

test('connexion depuis une autre origine refusée (CSRF de connexion)', async () => {
  const res = await loginApi.POST(req('/api/admin/login', { method: 'POST', origin: 'https://evil.example', body: { email: 'eduard@example.com', password: PASSWORD } }))
  assert.equal(res.status, 403)
})

test('routes /api/admin protégées : sans session 401, écriture sans jeton CSRF ou d’une autre origine 403', async () => {
  const id = await createBooking()
  assert.equal((await listApi.GET(req('/api/admin/bookings'))).status, 401)
  assert.equal((await bookingApi.GET(req(`/api/admin/booking?id=${id}`))).status, 401)
  assert.equal((await ratesApi.GET(req('/api/admin/rates'))).status, 401)
  const { cookie, csrf } = await signIn()
  const patch = (opts) => bookingApi.PATCH(req(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { status: 'confirmed' }, cookie, ...opts }))
  assert.equal((await patch({})).status, 403, 'sans jeton CSRF')
  assert.equal((await patch({ csrf: 'faux' })).status, 403, 'jeton faux')
  assert.equal((await patch({ csrf, origin: 'https://evil.example' })).status, 403, 'autre origine')
  assert.equal((await patch({ csrf })).status, 200)
  assert.equal((await bookingApi.DELETE(req(`/api/admin/booking?id=${id}`, { method: 'DELETE', cookie }))).status, 403)
})

// ── Enregistrement des demandes ──────────────────────────────────────
test('POST /api/bookings : demande valide enregistrée avec le prix du tableau (heure de Paris)', async () => {
  const id = await createBooking()
  const b = store.db.bookings.get(id)
  assert.equal(b.status, 'new')
  assert.equal(b.zone, 'cdg')
  assert.equal(b.price_cents, DEFAULTS.rates.airport.business * 100)
  assert.equal(b.ride_at, parisToUtc(b.ride_date, '10:30'))
  assert.equal(b.email, 'jean@example.com')
  assert.equal(b.lang, 'fr')
})

test('POST /api/bookings : trajet hors tableau → sur devis (prix vide)', async () => {
  const id = await createBooking({ dropoff: 'Disneyland Paris 77700 Chessy' })
  assert.equal(store.db.bookings.get(id).zone, 'quote')
  assert.equal(store.db.bookings.get(id).price_cents, null)
})

test('POST /api/bookings : validation stricte et anti-spam côté serveur', async () => {
  const post = (body, opts) => bookingsApi.POST(req('/api/bookings', { method: 'POST', body, ...opts }))
  assert.equal((await post(validBooking({ phone: '123' }))).status, 422)
  assert.equal((await post(validBooking({ date: '2020-01-01' }))).status, 422)
  assert.equal((await post(validBooking({ vehicleId: 'tank' }))).status, 422)
  assert.equal((await post(validBooking({ name: '1234' }))).status, 422)
  assert.equal((await post('pas du json')).status, 400)
  assert.equal((await post(validBooking(), { origin: 'https://evil.example' })).status, 403)
  // champ piège / envoi trop rapide : réponse neutre, rien n'est enregistré
  for (const b of [validBooking({ website: 'http://spam' }), validBooking({ elapsedMs: 500 })]) {
    const res = await post(b)
    assert.equal(res.status, 200)
  }
  assert.equal(store.db.bookings.size, 0)
  // 5 demandes par IP en 10 min
  for (let i = 0; i < 5; i++) assert.equal((await post(validBooking())).status, 201)
  assert.equal((await post(validBooking())).status, 429)
  assert.equal((await post(validBooking(), { ip: '192.0.2.44' })).status, 201)
})

test('parisToUtc : heure de Paris en hiver (UTC+1) et en été (UTC+2)', () => {
  assert.equal(parisToUtc('2027-01-15', '10:30'), '2027-01-15T09:30:00.000Z')
  assert.equal(parisToUtc('2027-07-15', '10:30'), '2027-07-15T08:30:00.000Z')
})

// ── Statuts et e-mails ───────────────────────────────────────────────
test('statuts : Nouvelle → Confirmée → Acompte payé → Terminée, ou Annulée ; transitions interdites refusées', () => {
  assert.ok(canTransition('new', 'confirmed'))
  assert.ok(canTransition('confirmed', 'deposit_paid'))
  assert.ok(canTransition('deposit_paid', 'completed'))
  for (const s of ['new', 'confirmed', 'deposit_paid']) assert.ok(canTransition(s, 'cancelled'))
  assert.ok(!canTransition('new', 'completed'))
  assert.ok(!canTransition('cancelled', 'completed'))
  assert.ok(!canTransition('completed', 'cancelled'))
})

test('Terminée : e-mail de remerciement avec le lien d’avis Google, une seule fois', async () => {
  setEnv({ RESEND_API_KEY: 're_test', MAIL_FROM: 'CDG TRANSFERT VTC <reservations@cdgtransfertvtc.fr>' })
  const id = await createBooking({ lang: 'en' })
  const { cookie, csrf } = await signIn()
  for (const s of ['confirmed', 'deposit_paid', 'completed']) {
    const res = await bookingApi.PATCH(req(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { status: s, ...(s === 'deposit_paid' ? { manual_cents: 2970 } : {}) }, cookie, csrf }))
    assert.equal(res.status, 200, s)
  }
  const mails = calls.filter(c => c.url.includes('resend.com'))
  assert.equal(mails.length, 1)
  const sent = JSON.parse(mails[0].init.body)
  assert.match(sent.subject, /Thank you/)
  assert.ok(sent.text.includes('https://g.page/r/CfqSDSmBkk6BEBM/review'))
  assert.ok(store.db.bookings.get(id).review_mail_sent_at)
  // nouvelle tentative : refusée (déjà terminée), aucun second e-mail
  assert.equal((await bookingApi.PATCH(req(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { status: 'completed' }, cookie, csrf }))).status, 409)
  assert.equal(calls.filter(c => c.url.includes('resend.com')).length, 1)
})

test('Annulée : e-mail d’annulation sans demande d’avis ; remboursement mentionné si > 24 h et acompte payé', async () => {
  const b = { email: 'a@b.fr', lang: 'fr', paid_cents: 2970, ride_at: new Date(Date.now() + 3 * 864e5).toISOString(), name: 'A', ride_date: '2027-01-01', ride_time: '10:00', pickup: 'x', dropoff: 'y' }
  assert.deepEqual(mailsForTransition(b, 'cancelled'), [{ type: 'cancelled', refund: true }])
  assert.deepEqual(mailsForTransition({ ...b, ride_at: new Date(Date.now() + 3600e3).toISOString() }, 'cancelled'), [{ type: 'cancelled', refund: false }])
  assert.deepEqual(mailsForTransition({ ...b, paid_cents: 0 }, 'cancelled'), [{ type: 'cancelled', refund: false }])
  assert.deepEqual(mailsForTransition({ ...b, email: null }, 'cancelled'), [])
  const mail = buildMail('cancelled', b, { refund: true })
  assert.match(mail.text, /acompte versé vous sera remboursé/)
  assert.doesNotMatch(mail.text + mail.html, /g\.page|avis/i)
  assert.doesNotMatch(buildMail('cancelled', b, { refund: false }).text, /rembours/)
})

test('e-mails : français pour une demande en français, anglais sinon ; contenu échappé', () => {
  const b = { name: '<b>Léa</b>', lang: 'ru', ride_date: '2027-01-02', ride_time: '08:15', pickup: 'A', dropoff: 'B' }
  const en = buildMail('payment', b, { kind: 'deposit', amountCents: 2970, url: 'https://checkout.stripe.com/x' })
  assert.match(en.subject, /deposit link/)
  assert.ok(!en.html.includes('<b>Léa</b>') && en.html.includes('&lt;b&gt;Léa&lt;/b&gt;'))
  const fr = buildMail('payment', { ...b, lang: 'fr' }, { kind: 'deposit', amountCents: 2970, url: 'https://checkout.stripe.com/x' })
  assert.match(fr.text, /acompte de 29,70 €/)
})

test('sans clé Resend : le changement de statut fonctionne, l’e-mail est signalé non envoyé', async () => {
  const id = await createBooking()
  const { cookie, csrf } = await signIn()
  const res = await bookingApi.PATCH(req(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { status: 'cancelled' }, cookie, csrf }))
  const data = await res.json()
  assert.equal(data.booking.status, 'cancelled')
  assert.equal(data.mails[0].sent, false)
  assert.equal(calls.length, 0)
})

// ── Montants et Stripe ───────────────────────────────────────────────
test('montants : acompte 30 % arrondi au centime, solde, cas refusés', () => {
  assert.deepEqual(paymentAmountCents(9900, 0, 'deposit', 30), { amount: 2970 })
  assert.deepEqual(paymentAmountCents(6500, 0, 'deposit', 30), { amount: 1950 })
  assert.deepEqual(paymentAmountCents(9900, 0, 'full', 30), { amount: 9900 })
  assert.deepEqual(paymentAmountCents(9900, 2970, 'full', 30), { amount: 6930 })
  assert.ok(paymentAmountCents(9900, 2970, 'deposit', 30).error, 'acompte déjà payé')
  assert.ok(paymentAmountCents(null, 0, 'deposit', 30).error, 'sur devis sans prix')
  assert.ok(paymentAmountCents(9900, 9900, 'full', 30).error, 'déjà payé')
  assert.ok(paymentAmountCents(9900, 0, 'autre', 30).error)
  assert.equal(tablePriceCents(DEFAULTS.rates, 'orly', 'van'), DEFAULTS.rates.airport.van * 100)
  assert.equal(tablePriceCents(DEFAULTS.rates, 'quote', 'van'), null)
})

test('Stripe Checkout : price_data calculé côté serveur, métadonnées, sans produit', () => {
  const p = checkoutParams({ id: 'b1', lang: 'fr', email: 'a@b.fr', ride_date: '2027-01-02', ride_time: '08:15' }, 'deposit', 2970, 30, { PUBLIC_SITE_URL: ORIGIN })
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), '2970')
  assert.equal(p.get('line_items[0][price_data][currency]'), 'eur')
  assert.equal(p.get('metadata[booking_id]'), 'b1')
  assert.equal(p.get('success_url'), `${ORIGIN}/paiement-recu`)
  assert.equal(p.get('customer_email'), 'a@b.fr')
  assert.ok(![...p.keys()].some(k => k.includes('[price]')), 'aucun produit Stripe à maintenir')
})

test('lien de paiement : désactivé sans clés Stripe ; avec clés, prix annoncé au client conservé après un changement de tarifs + e-mail', async () => {
  const id = await createBooking()
  let { cookie, csrf } = await signIn()
  const link = (body) => linkApi.POST(req('/api/admin/payment-link', { method: 'POST', body: { id, ...body }, cookie, csrf }))
  assert.equal((await link({ kind: 'deposit' })).status, 503)
  setEnv({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', RESEND_API_KEY: 're_x', MAIL_FROM: 'x <r@cdgtransfertvtc.fr>' })
  // tarif modifié depuis la demande : le lien garde le prix annoncé (99 €), jamais un montant du navigateur
  await store.saveSettings({ ...DEFAULTS, rates: { ...DEFAULTS.rates, airport: { ...DEFAULTS.rates.airport, business: 110 } } }, DEFAULTS)
  const res = await link({ kind: 'deposit', send: true, amount_cents: 1 })
  assert.equal(res.status, 200)
  const data = await res.json()
  assert.equal(data.amount_cents, 2970)
  assert.equal(data.booking.status, 'confirmed')
  assert.equal(data.mail.sent, true)
  const stripeCall = calls.find(c => c.url.includes('stripe.com'))
  assert.equal(stripeCall.init.headers.Authorization, 'Bearer sk_test_x')
  assert.equal(new URLSearchParams(stripeCall.init.body.toString()).get('line_items[0][price_data][unit_amount]'), '2970')
  assert.equal(store.db.bookings.get(id).price_cents, 9900)
})

test('webhook : signature vérifiée, paiement enregistré une seule fois → Acompte payé', async () => {
  setEnv({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test' })
  const id = await createBooking()
  const { cookie, csrf } = await signIn()
  const link = await (await linkApi.POST(req('/api/admin/payment-link', { method: 'POST', body: { id, kind: 'deposit' }, cookie, csrf }))).json()
  const sessionId = [...store.db.payments.keys()][0]
  const payload = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: sessionId, payment_status: 'paid', amount_total: link.amount_cents } } })
  const send = (sig, body = payload) => webhookApi.POST(req('/api/stripe/webhook', { method: 'POST', body, origin: null, headers: { 'stripe-signature': sig } }))
  assert.equal((await send('t=1,v1=00')).status, 400, 'signature fausse')
  assert.equal((await send(signPayload(payload, 'autre_secret'))).status, 400, 'mauvais secret')
  assert.equal((await send(signPayload(payload, 'whsec_test', Math.floor(Date.now() / 1000) - 3600))).status, 400, 'trop ancien')
  assert.equal((await send(signPayload(payload, 'whsec_test'))).status, 200)
  assert.equal((await send(signPayload(payload, 'whsec_test'))).status, 200, 'rejoué')
  const b = store.db.bookings.get(id)
  assert.equal(b.status, 'deposit_paid')
  assert.equal(b.paid_cents, link.amount_cents, 'compté une seule fois')
})

test('verifyWebhook : plusieurs signatures v1 acceptées, en-tête absent refusé', () => {
  const now = Date.now()
  const h = signPayload('{}', 's', Math.floor(now / 1000))
  assert.ok(verifyWebhook('{}', `${h},v1=abc`, 's', 300, now))
  assert.ok(!verifyWebhook('{}', null, 's'))
  assert.ok(!verifyWebhook('{"x":1}', h, 's', 300, now))
})

// ── Fiche, RGPD, tarifs ──────────────────────────────────────────────
test('fiche : prix modifiable (devis et tableau), montants invalides refusés ; export et suppression', async () => {
  const quoteId = await createBooking({ dropoff: 'Versailles 78000' })
  const tableId = await createBooking({ phone: '+33 6 99 99 99 99' })
  const { cookie, csrf } = await signIn()
  const patch = (id, body) => bookingApi.PATCH(req(`/api/admin/booking?id=${id}`, { method: 'PATCH', body, cookie, csrf }))
  assert.equal((await patch(quoteId, { price_cents: 18000 })).status, 200)
  assert.equal(store.db.bookings.get(quoteId).price_cents, 18000)
  assert.equal((await patch(tableId, { price_cents: 12000 })).status, 200)
  assert.equal((await patch(tableId, { price_cents: null })).status, 400)
  assert.equal((await patch(quoteId, { price_cents: -5 })).status, 400)
  const exp = await bookingApi.GET(req(`/api/admin/booking?id=${quoteId}&export=1`, { cookie }))
  assert.match(exp.headers.get('content-disposition'), /attachment; filename="reservation-/)
  assert.equal((await exp.json()).booking.id, quoteId)
  assert.equal((await bookingApi.DELETE(req(`/api/admin/booking?id=${quoteId}`, { method: 'DELETE', cookie, csrf }))).status, 200)
  assert.equal(store.db.bookings.has(quoteId), false)
  assert.equal((await bookingApi.GET(req('/api/admin/booking?id=pas-un-uuid', { cookie }))).status, 404)
})

test('liste : filtres par statut et par date validés', async () => {
  await createBooking({ date: future(5) })
  await createBooking({ date: future(40), phone: '+33 6 11 11 11 11' })
  const { cookie } = await signIn()
  const get = async (qs) => bookingApi && listApi.GET(req(`/api/admin/bookings${qs}`, { cookie }))
  assert.equal((await (await get('')).json()).bookings.length, 2)
  assert.equal((await (await get(`?from=${future(1)}&to=${future(20)}`)).json()).bookings.length, 1)
  assert.equal((await (await get('?status=cancelled')).json()).bookings.length, 0)
  assert.equal((await get('?status=autre')).status, 400)
  assert.equal((await get('?from=hier')).status, 400)
})

test('tarifs : validation, historique, redéploiement via Deploy Hook (désactivé sans URL)', async () => {
  const { cookie, csrf } = await signIn()
  const put = (body) => ratesApi.PUT(req('/api/admin/rates', { method: 'PUT', body, cookie, csrf }))
  assert.equal((await put({ ...DEFAULTS, rates: { ...DEFAULTS.rates, city: { ...DEFAULTS.rates.city, eco: -1 } } })).status, 400)
  assert.equal((await put({ ...DEFAULTS, policy: { ...DEFAULTS.policy, depositPct: 150 } })).status, 400)
  let res = await (await put(DEFAULTS)).json()
  assert.equal(res.deploy.triggered, false)
  setEnv({ VERCEL_DEPLOY_HOOK_URL: 'https://api.vercel.com/v1/integrations/deploy/xyz' })
  const { cookie: c2, csrf: k2 } = await signIn()
  res = await (await ratesApi.PUT(req('/api/admin/rates', { method: 'PUT', body: DEFAULTS, cookie: c2, csrf: k2 }))).json()
  assert.equal(res.deploy.triggered, true)
  assert.ok(calls.some(c => c.url.includes('deploy/xyz') && c.init.method === 'POST'))
  assert.equal((await (await ratesApi.GET(req('/api/admin/rates', { cookie: c2 }))).json()).history.length, 2)
  assert.ok(validateRates(DEFAULTS.rates).rates)
})

test('purge RGPD : demandes non suivies > 1 an, courses > 3 ans ; route protégée par CRON_SECRET', async () => {
  const now = new Date()
  const old = (d) => new Date(now - d * 864e5).toISOString()
  assert.ok(shouldPurge({ status: 'new', created_at: old(400), ride_at: old(390) }, now))
  assert.ok(!shouldPurge({ status: 'completed', created_at: old(400), ride_at: old(390) }, now))
  assert.ok(shouldPurge({ status: 'cancelled', paid_cents: 0, created_at: old(400), ride_at: old(390) }, now), 'annulée sans paiement')
  assert.ok(!shouldPurge({ status: 'cancelled', paid_cents: 2970, created_at: old(400), ride_at: old(390) }, now), 'annulée mais payée')
  assert.ok(!shouldPurge({ status: 'new', created_at: old(400), ride_at: old(-30) }, now), 'course encore à venir')
  assert.ok(shouldPurge({ status: 'completed', created_at: old(1200), ride_at: old(1100) }, now))
  setEnv({ CRON_SECRET: 'cron-secret' })
  const id = await createBooking()
  Object.assign(store.db.bookings.get(id), { created_at: old(400), ride_at: old(390) })
  await createBooking({ phone: '+33 6 22 22 22 22' })
  assert.equal((await purgeApi.GET(req('/api/cron/purge'))).status, 401)
  const res = await purgeApi.GET(req('/api/cron/purge', { headers: { authorization: 'Bearer cron-secret' } }))
  assert.equal((await res.json()).deleted, 1)
  assert.equal(store.db.bookings.size, 1)
})

// ── Indexation et en-têtes ───────────────────────────────────────────
test('/admin et /api : non indexés (robots Disallow, noindex), hors sitemap, CSP stricte dédiée', () => {
  const robots = robotsTxt()
  assert.match(robots, /User-agent: \*\nAllow: \/\nDisallow: \/admin\nDisallow: \/api\//)
  assert.doesNotMatch(sitemapXml('2026-01-01'), /\/admin|\/api\//)
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const block = (src) => Object.fromEntries(vercel.headers.find(h => h.source === src).headers.map(h => [h.key.toLowerCase(), h.value]))
  const admin = block('/admin(.*)')
  assert.equal(admin['x-robots-tag'], 'noindex, nofollow')
  assert.equal(admin['cache-control'], 'no-store')
  assert.match(admin['content-security-policy'], /default-src 'self'; script-src 'self'; style-src 'self'/)
  assert.doesNotMatch(admin['content-security-policy'], /unsafe|\*/)
  assert.equal(block('/api/(.*)')['x-robots-tag'], 'noindex, nofollow')
  const html = readFileSync(new URL('../admin/index.html', import.meta.url), 'utf8')
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/)
  assert.ok(vercel.crons.some(c => c.path === '/api/cron/purge'))
  // aucun secret côté client : l'interface n'utilise que des appels /api
  for (const f of ['admin/src/api.js', 'admin/src/App.jsx']) assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /sk_live|sk_test|whsec_|re_[A-Za-z0-9]{8}|process\.env/)
})

test('page /paiement-recu (retour Stripe) : noindex, CSS autorisé par son empreinte, sans script', async () => {
  const { createHash } = await import('node:crypto')
  const html = readFileSync(new URL('../public/paiement-recu.html', import.meta.url), 'utf8')
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/)
  assert.doesNotMatch(html, /<script/)
  const css = html.match(/<style>([^<]*)<\/style>/)[1]
  const hash = `'sha256-${createHash('sha256').update(css).digest('base64')}'`
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const csp = vercel.headers.find(h => h.source === '/paiement-recu(.*)').headers.find(h => h.key === 'Content-Security-Policy').value
  assert.ok(csp.includes(`style-src ${hash}`))
  assert.doesNotMatch(sitemapXml('2026-01-01'), /paiement-recu/, 'hors sitemap')
})

test('origines autorisées : site, www, URL du déploiement et URL de branche Vercel ; autres refusées', async () => {
  const { allowedOrigins } = await import('../api/_lib/http.js')
  const list = allowedOrigins({ VERCEL_URL: 'cdgtransfertvtc-abc.vercel.app', VERCEL_BRANCH_URL: 'cdgtransfertvtc-git-x.vercel.app' })
  for (const o of ['https://cdgtransfertvtc.fr', 'https://www.cdgtransfertvtc.fr', 'https://cdgtransfertvtc-abc.vercel.app', 'https://cdgtransfertvtc-git-x.vercel.app']) assert.ok(list.has(o), o)
  assert.ok(!list.has('https://evil.vercel.app'))
})

test('POST /api/bookings : besoins particuliers validés et enregistrés (mêmes textes qu’EmailJS)', async () => {
  const post = (over) => bookingsApi.POST(req('/api/bookings', { method: 'POST', body: validBooking(over), ip: `198.51.100.${Math.floor(Math.random() * 200)}` }))
  assert.equal((await post({ pet: 'yes' })).status, 422, 'animal sans espèce')
  assert.equal((await post({ minor: 'yes', minorAge: '30' })).status, 422, 'âge invalide')
  const res = await post({ pet: 'yes', petType: 'chat', petCarrier: 'yes', wheelchair: 'yes', minor: 'yes', minorAge: '15' })
  assert.equal(res.status, 201)
  const b = store.db.bookings.get((await res.json()).id)
  assert.equal(b.animal, 'Oui – chat, en cage ou panier : oui')
  assert.equal(b.wheelchair, 'Oui')
  assert.equal(b.unaccompanied_minor, 'Oui – 15 ans, autorisation parentale à fournir')
  const plain = store.db.bookings.get((await (await post({})).json()).id)
  assert.deepEqual([plain.animal, plain.wheelchair, plain.unaccompanied_minor], ['Non', 'Non', 'Non'])
  const assist = store.db.bookings.get((await (await post({ pet: 'yes', petAssist: 'yes' })).json()).id)
  assert.equal(assist.animal, 'Oui – chien guide ou d’assistance')
})

test('POST /api/bookings : mineur seul refusé en dessous de 12 ans, accepté de 12 à 17 ans', async () => {
  const post = (over) => bookingsApi.POST(req('/api/bookings', { method: 'POST', body: validBooking(over), ip: `192.0.2.${Math.floor(Math.random() * 200)}` }))
  const young = await post({ minor: 'yes', minorAge: 'under12' })
  assert.equal(young.status, 422)
  assert.deepEqual((await young.json()).fields, ['errMinorYoung'])
  assert.equal((await post({ minor: 'yes', minorAge: '10' })).status, 422)
  const ok = await post({ minor: 'yes', minorAge: '12' })
  assert.equal(ok.status, 201)
  assert.equal(store.db.bookings.get((await ok.json()).id).unaccompanied_minor, 'Oui – 12 ans, autorisation parentale à fournir')
})

// ── Mise en ligne : clés absentes, panne de base, double paiement ────
const STRIPE_ENV = { STRIPE_SECRET_KEY: 'rk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test' }
const api = (handler, path, method, body, auth) => handler(req(path, { method, body, ...auth }))

test('sans clés Stripe : aucun bouton de paiement en ligne, « Acompte payé » saisi à la main avec son montant', async () => {
  const id = await createBooking()
  const auth = await signIn()
  const url = `/api/admin/booking?id=${id}`
  assert.equal((await (await bookingApi.GET(req(url, auth))).json()).deposit_cents, 2970, 'acompte proposé')
  assert.equal((await api(bookingApi.PATCH, url, 'PATCH', { status: 'deposit_paid' }, auth)).status, 400, 'montant exigé')
  assert.equal(store.db.bookings.get(id).status, 'new')
  const res = await api(bookingApi.PATCH, url, 'PATCH', { status: 'deposit_paid', manual_cents: 2970 }, auth)
  const { booking } = await res.json()
  assert.deepEqual([booking.status, booking.paid_cents, booking.manual_cents], ['deposit_paid', 2970, 2970])
  assert.equal(calls.length, 0, 'aucun appel externe')
  const app = readFileSync(new URL('../admin/src/App.jsx', import.meta.url), 'utf8')
  assert.match(app, /\{features\.stripe && !closed && <div/, 'boutons Stripe masqués sans clés')
})

test('clé Stripe de test (secrète ou restreinte) signalée, clé réelle non', () => {
  const on = (k) => features({ DATABASE_URL: 'x', STRIPE_SECRET_KEY: k, STRIPE_WEBHOOK_SECRET: 'whsec' })
  for (const k of ['sk_test_a', 'rk_test_a']) assert.equal(on(k).stripeTest, true, k)
  for (const k of ['sk_live_a', 'rk_live_a']) { assert.equal(on(k).stripeTest, false, k); assert.equal(on(k).stripe, true, k) }
  assert.match(readFileSync(new URL('../admin/src/App.jsx', import.meta.url), 'utf8'), /features\.stripeTest && \([\s\S]{0,200}MODE TEST/)
})

test('base en panne : l’API répond 503 proprement, Stripe pourra renvoyer son événement', async () => {
  setEnv({ ...STRIPE_ENV, CRON_SECRET: 'c' })
  const down = async () => { throw new Error('connexion refusée') }
  globalThis.__CDGTV_TEST_STORE__ = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : down) })
  const log = console.error; console.error = () => {}
  try {
    const payload = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_1', payment_status: 'paid', amount_total: 1 } } })
    const all = [
      bookingsApi.POST(req('/api/bookings', { method: 'POST', body: validBooking() })),
      loginApi.POST(req('/api/admin/login', { method: 'POST', body: { email: 'eduard@example.com', password: PASSWORD } })),
      sessionApi.GET(req('/api/admin/session', { cookie: `${COOKIE}=x` })),
      webhookApi.POST(req('/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': signPayload(payload, 'whsec_test') } })),
      purgeApi.GET(req('/api/cron/purge', { headers: { authorization: 'Bearer c' } })),
    ]
    for (const p of all) {
      const res = await p
      assert.equal(res.status, 503)
      assert.doesNotMatch(await res.text(), /connexion refusée/, 'aucun détail technique')
    }
  } finally { console.error = log }
})

test('base en panne : le formulaire n’attend jamais l’API avant l’e-mail EmailJS', () => {
  const form = readFileSync(new URL('../src/components/BookingModule/index.jsx', import.meta.url), 'utf8')
  assert.match(form, /\n {6}fetch\('\/api\/bookings'/)
  assert.doesNotMatch(form, /await fetch\('\/api\/bookings'/)
  assert.match(form, /\}\)\.catch\(\(\) => \{\}\)/)
})

test('stockage Postgres : une panne au premier appel n’est pas mémorisée', async () => {
  const { createPgStore } = await import('../api/_lib/pg-store.js')
  let up = false
  const sql = async () => []
  sql.query = async () => { if (!up) throw new Error('panne'); return [] }
  const pg = createPgStore('', sql)
  await assert.rejects(pg.getSettings(), /panne/)
  up = true
  assert.deepEqual(await pg.getSettings(), DEFAULTS)
})

test('liens Stripe : l’ancien lien est fermé avant d’en créer un autre ; refus s’il vient d’être payé', async () => {
  setEnv(STRIPE_ENV)
  const id = await createBooking()
  const auth = await signIn()
  const link = (kind) => api(linkApi.POST, '/api/admin/payment-link', 'POST', { id, kind }, auth)
  assert.equal((await link('deposit')).status, 200)
  const [first] = store.db.payments.keys()
  assert.equal((await link('full')).status, 200)
  assert.ok(calls.some(c => c.url === `https://api.stripe.com/v1/checkout/sessions/${first}/expire` && c.init.method === 'POST'))
  assert.equal(store.db.payments.get(first).status, 'expired')
  assert.equal([...store.db.payments.values()].filter(p => p.status === 'open').length, 1, 'un seul lien payable')
  // seuls appels à Stripe : création et expiration de sessions (droit « Checkout Sessions : écriture »)
  for (const c of calls) assert.match(c.url, /^https:\/\/api\.stripe\.com\/v1\/checkout\/sessions(\/[^/]+\/expire)?$/)
  // Stripe refuse de fermer le lien (déjà payé) : aucun nouveau lien
  const fake = globalThis.fetch
  globalThis.fetch = async (u, i) => (String(u).endsWith('/expire') ? new Response('{}', { status: 400 }) : fake(u, i))
  const n = store.db.payments.size
  assert.equal((await link('deposit')).status, 409)
  assert.equal(store.db.payments.size, n)
  // acompte reçu par virement alors que le lien n'a pas pu être fermé : enregistré, avec avertissement
  const res = await (await api(bookingApi.PATCH, `/api/admin/booking?id=${id}`, 'PATCH', { status: 'deposit_paid', manual_cents: 2970 }, auth)).json()
  assert.match(res.warning, /lien de paiement précédent/)
})

test('paiement Stripe et saisie manuelle s’additionnent, aucun n’écrase l’autre ; événement différé accepté une fois', async () => {
  setEnv(STRIPE_ENV)
  const id = await createBooking()
  const auth = await signIn()
  await api(linkApi.POST, '/api/admin/payment-link', 'POST', { id, kind: 'deposit' }, auth)
  const [sid] = store.db.payments.keys()
  const send = (type, status = 'paid') => {
    const p = JSON.stringify({ type, data: { object: { id: sid, payment_status: status, amount_total: 2970 } } })
    return webhookApi.POST(req('/api/stripe/webhook', { method: 'POST', body: p, origin: null, headers: { 'stripe-signature': signPayload(p, 'whsec_test') } }))
  }
  await send('checkout.session.completed', 'unpaid')
  assert.equal(store.db.bookings.get(id).paid_cents, 0)
  await Promise.all([send('checkout.session.async_payment_succeeded'), send('checkout.session.completed'), send('checkout.session.completed')])
  assert.equal(store.db.bookings.get(id).paid_cents, 2970)
  const manual = (c) => api(bookingApi.PATCH, `/api/admin/booking?id=${id}`, 'PATCH', { manual_cents: c }, auth)
  await manual(5000); await manual(6930)
  assert.equal(store.db.bookings.get(id).paid_cents, 9900)
  await manual(0)
  assert.equal(store.db.bookings.get(id).paid_cents, 2970, 'paiement Stripe conservé')
})

// ── Prix annoncé au client ───────────────────────────────────────────
test('prix annoncé : celui vu sur le site est enregistré s’il est réel, un montant inventé est ignoré', async () => {
  const rates = { ...DEFAULTS.rates, airport: { ...DEFAULTS.rates.airport, business: 110 } }
  await store.saveSettings({ ...DEFAULTS, rates }, DEFAULTS)   // tarif changé, site pas encore redéployé
  const price = async (over) => store.db.bookings.get(await createBooking(over)).price_cents
  assert.equal(await price({ priceSeen: 99 }), 9900, 'ancien tarif encore affiché')
  assert.equal(await price({ priceSeen: 110 }), 11000)
  assert.equal(await price({ priceSeen: 1 }), 11000, 'montant inventé')
  assert.equal(await price({}), 11000)
  assert.equal(await price({ priceSeen: 99, dropoff: 'Versailles 78000' }), null, 'sur devis')
})

test('prix modifié à la main avant l’envoi : utilisé par le lien, ancien lien fermé', async () => {
  setEnv(STRIPE_ENV)
  const id = await createBooking()
  const auth = await signIn()
  const patch = (body) => api(bookingApi.PATCH, `/api/admin/booking?id=${id}`, 'PATCH', body, auth)
  const link = async (kind) => (await api(linkApi.POST, '/api/admin/payment-link', 'POST', { id, kind }, auth)).json()
  assert.equal((await link('deposit')).amount_cents, 2970)
  const [first] = store.db.payments.keys()
  assert.equal((await patch({ price_cents: 12000 })).status, 200)
  assert.equal(store.db.payments.get(first).status, 'expired', 'lien à l’ancien prix fermé')
  assert.equal((await link('deposit')).amount_cents, 3600)
  assert.equal((await link('full')).amount_cents, 12000)
  await patch({ status: 'deposit_paid', manual_cents: 3600 })
  assert.equal((await patch({ price_cents: 3000 })).status, 400, 'inférieur au montant déjà payé')
  assert.equal((await link('full')).amount_cents, 8400, 'solde')
  await patch({ status: 'cancelled' })
  assert.equal((await patch({ price_cents: 15000 })).status, 409, 'course annulée')
})

// ── Compte unique créé par e-mail ────────────────────────────────────
const ADMIN_MAIL = { RESEND_API_KEY: 're_test', ADMIN_MAIL_FROM: 'Administration <admin@cdgtransfertvtc.fr>' }
const NEW = 'un-nouveau-mot-de-passe'
const askLink = (opts = {}) => passwordApi.POST(req('/api/admin/password', { method: 'POST', ...opts }))
const choose = (token, password = NEW, confirm = password, opts = {}) => passwordApi.PUT(req('/api/admin/password', { method: 'PUT', body: { token, password, confirm }, ...opts }))
const loginWith = (password, ip = '198.51.100.77') => loginApi.POST(req('/api/admin/login', { method: 'POST', ip, body: { email: 'eduard@example.com', password } }))
const mailsSent = () => calls.filter(c => c.url.includes('resend.com')).map(c => JSON.parse(c.init.body))
const lastToken = () => mailsSent().filter(m => m.text.includes('#lien=')).at(-1).text.match(/#lien=([\w-]+)/)[1]
const quiet = async (fn) => { const log = console.error; console.error = () => {}; try { return await fn() } finally { console.error = log } }

test('première connexion : proposée tant qu’aucun mot de passe n’existe, lien envoyé à ADMIN_EMAIL seulement', async () => {
  setEnv(ADMIN_MAIL)
  store.db.account = null
  assert.equal((await (await sessionApi.GET(req('/api/admin/session'))).json()).firstLogin, true)
  // une adresse glissée dans la requête est ignorée
  assert.equal((await askLink({ body: { email: 'pirate@evil.example', to: 'pirate@evil.example' } })).status, 200)
  const [mail] = mailsSent()
  assert.deepEqual(mail.to, ['eduard@example.com'])
  assert.equal(mail.from, ADMIN_MAIL.ADMIN_MAIL_FROM)
  assert.match(mail.subject, /Première connexion/)
  assert.match(mail.text, /https:\/\/cdgtransfertvtc\.fr\/admin#lien=[\w-]{43}\n/)
  assert.doesNotMatch(JSON.stringify(calls), /pirate/)
  // empreinte seule en base, 30 minutes
  assert.ok(!JSON.stringify(store.db.link).includes(lastToken()))
  assert.match(store.db.link.token_hash, /^[0-9a-f]{64}$/)
  assert.ok(Math.abs(new Date(store.db.link.expires_at) - Date.now() - 30 * 60e3) < 5000)
  assert.equal((await choose(lastToken())).status, 200)
  assert.equal((await loginWith(NEW)).status, 200)
  assert.equal((await (await sessionApi.GET(req('/api/admin/session'))).json()).firstLogin, false)
})

test('création du mot de passe : deux envois simultanés, un seul accepté ; lien à usage unique', async () => {
  setEnv(ADMIN_MAIL)
  store.db.account = null
  await askLink()
  const token = lastToken()
  const res = await Promise.all([choose(token, 'mot-de-passe-numero-1'), choose(token, 'mot-de-passe-numero-2')])
  assert.deepEqual(res.map(r => r.status).sort(), [200, 400])
  assert.equal(store.db.account.version, 1)
  assert.equal((await choose(token)).status, 400, 'déjà utilisé')
  // un lien de première connexion ne remplace jamais un mot de passe existant
  const { sha } = await import('../api/_lib/auth.js')
  const t = 'A'.repeat(43)
  await store.saveAdminLink(sha(t), 'setup', new Date(Date.now() + 1e6).toISOString())
  assert.equal((await choose(t)).status, 400)
  assert.equal(store.db.account.version, 1)
})

test('mot de passe oublié : nouveau lien = ancien annulé, lien expiré refusé, sessions fermées, alerte envoyée', async () => {
  setEnv(ADMIN_MAIL)
  const { cookie } = await signIn()
  await askLink(); const old = lastToken()
  await askLink(); const token = lastToken()
  assert.notEqual(old, token)
  assert.equal((await choose(old)).status, 400, 'ancien lien annulé')
  const link = { ...store.db.link }
  store.db.link.expires_at = new Date(Date.now() - 1000).toISOString()
  assert.equal((await choose(token)).status, 400, 'expiré')
  store.db.link = link
  assert.equal((await sessionApi.GET(req('/api/admin/session', { cookie }))).status, 200)
  assert.deepEqual(await (await choose(token)).json(), { ok: true, alertSent: true })
  assert.equal((await sessionApi.GET(req('/api/admin/session', { cookie }))).status, 401, 'session fermée')
  const alert = mailsSent().at(-1)
  assert.match(alert.subject, /Mot de passe modifié/)
  assert.deepEqual(alert.to, ['eduard@example.com'])
  assert.doesNotMatch(alert.text, /#lien=/)
  assert.equal((await loginWith(PASSWORD)).status, 401, 'ancien mot de passe')
  assert.equal((await loginWith(NEW)).status, 200)
})

test('session ouverte avec l’ancien mot de passe pendant un changement : refusée (version du compte)', async () => {
  const { sha } = await import('../api/_lib/auth.js')
  store.db.account.version = 2
  await store.createSession(sha('jeton'), 'csrf', new Date(Date.now() + 1e6).toISOString(), 1)
  assert.equal((await sessionApi.GET(req('/api/admin/session', { cookie: `${COOKIE}=jeton` }))).status, 401)
})

test('mot de passe : 12 caractères minimum, saisi deux fois ; un refus ne consomme pas le lien', async () => {
  setEnv(ADMIN_MAIL)
  await askLink()
  const token = lastToken()
  assert.equal((await choose(token, 'onze-caract')).status, 400)
  assert.equal((await choose(token, NEW, `${NEW}x`)).status, 400)
  assert.equal((await choose(token, 'x'.repeat(201))).status, 400)
  for (const bad of [undefined, '', 'faux', 'B'.repeat(43), { a: 1 }]) assert.equal((await choose(bad)).status, 400)
  assert.equal((await choose(token)).status, 200)
  assert.match(store.db.account.password_hash, /^scrypt\$16384\$8\$5\$/)
})

test('demandes de lien : 3 par IP et 5 au total par heure, même simultanées ; réponse identique', async () => {
  setEnv(ADMIN_MAIL)
  const same = []
  for (let i = 0; i < 5; i++) same.push(await askLink())
  assert.equal(mailsSent().length, 3, 'par IP')
  const other = []
  for (let i = 0; i < 6; i++) other.push(await askLink({ ip: `192.0.2.${i}` }))
  assert.equal(mailsSent().length, 5, 'au total')
  const seen = new Set()
  for (const r of [...same, ...other]) seen.add(JSON.stringify([r.status, await r.text(), [...r.headers]]))
  assert.equal(seen.size, 1, 'réponse identique')
  // rafale simultanée : la limite n'est jamais dépassée
  store.db.events = []; calls = []
  await Promise.all(Array.from({ length: 8 }, () => askLink()))
  assert.ok(mailsSent().length <= 3)
})

test('envoi impossible : message clair sans détail technique ; origine étrangère refusée', async () => {
  assert.equal((await askLink()).status, 503, 'ADMIN_MAIL_FROM absent')
  setEnv({ RESEND_API_KEY: 're_x', MAIL_FROM: 'x <r@cdgtransfertvtc.fr>' })
  assert.equal((await askLink()).status, 503, 'MAIL_FROM ne remplace pas ADMIN_MAIL_FROM')
  setEnv(ADMIN_MAIL)
  for (const o of ['https://evil.example', null]) {
    assert.equal((await askLink({ origin: o })).status, 403)
    assert.equal((await choose('C'.repeat(43), NEW, NEW, { origin: o })).status, 403)
  }
  assert.equal(calls.length, 0)
  globalThis.fetch = async () => new Response('{"message":"domain not verified"}', { status: 403 })
  const res = await quiet(() => askLink())
  assert.equal(res.status, 502)
  const { error } = await res.json()
  assert.match(error, /L’e-mail n’a pas pu être envoyé/)
  assert.doesNotMatch(error, /Resend|403|domain/i)
})

test('ADMIN_MAIL_FROM sans MAIL_FROM : les e-mails aux clients restent désactivés', async () => {
  setEnv(ADMIN_MAIL)
  assert.equal(features().adminMail, true)
  assert.equal(features().mail, false)
  const id = await createBooking()
  const auth = await signIn()
  const { mails } = await (await api(bookingApi.PATCH, `/api/admin/booking?id=${id}`, 'PATCH', { status: 'cancelled' }, auth)).json()
  assert.equal(mails[0].sent, false)
  assert.equal(mailsSent().length, 0)
})

test('ADMIN_PASSWORD_HASH ne donne plus accès et n’est plus lu ; moins de 12 fonctions Vercel', async () => {
  store.db.account = null
  process.env.ADMIN_PASSWORD_HASH = HASH
  assert.equal((await loginWith(PASSWORD)).status, 401)
  const files = readdirSync(new URL('../api', import.meta.url), { recursive: true }).filter(f => f.endsWith('.js'))
  for (const f of files) assert.doesNotMatch(readFileSync(new URL(`../api/${f}`, import.meta.url), 'utf8'), /ADMIN_PASSWORD_HASH/, f)
  assert.ok(files.filter(f => !f.startsWith('_lib')).length < 12)
})

// ── Course terminée : solde ──────────────────────────────────────────
test('course terminée : le solde reçu reste enregistrable, sans changer le prix ni le statut', async () => {
  const id = await createBooking()
  const auth = await signIn()
  const patch = async (body) => { const r = await api(bookingApi.PATCH, `/api/admin/booking?id=${id}`, 'PATCH', body, auth); return { status: r.status, ...(await r.json()) } }
  await patch({ price_cents: 12000 })
  await patch({ status: 'deposit_paid', manual_cents: 3600 })
  assert.equal((await patch({ status: 'completed' })).status, 200)
  assert.equal(remainingCents(store.db.bookings.get(id)), 8400)
  const { status, booking } = await patch({ manual_cents: 12000 })
  assert.equal(status, 200)
  assert.deepEqual([booking.status, booking.price_cents, booking.paid_cents], ['completed', 12000, 12000])
  assert.equal(remainingCents(booking), 0)
  assert.equal((await patch({ price_cents: 15000 })).status, 409, 'prix figé')
  assert.equal(remainingCents({ price_cents: null, paid_cents: 0 }), 0, 'sur devis')
})

// ── Démarrage des fonctions ──────────────────────────────────────────
test('tables : créées une fois, puis une seule requête au démarrage ; rejouées si une table manque', async () => {
  const { createPgStore } = await import('../api/_lib/pg-store.js')
  let comment = null, missing = 0, queries = []
  const sql = async () => []
  sql.query = async (q, params) => {
    queries.push(q)
    if (q.startsWith('SELECT obj_description')) return [{ id: comment, tables: params[0].length - missing }]
    if (q.startsWith('COMMENT')) comment = q.match(/'(.+)'/)[1]
    return []
  }
  const start = async () => { queries = []; await createPgStore('', sql).init(); return queries.length }
  assert.ok(await start() > 10, 'base vide')
  assert.equal(await start(), 1, 'tables à jour')
  missing = 1
  assert.ok(await start() > 10, 'table manquante')
  missing = 0; comment = 'cdgtv ancien'
  assert.ok(await start() > 10, 'schéma modifié')
})

test('vercel.json : fonctions à Francfort, près de la base', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).regions, ['fra1'])
})
