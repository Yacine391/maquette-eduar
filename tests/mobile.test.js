// ── Administration sur téléphone et message après l'envoi ────────────
// Composants rendus en HTML (JSX transformé par Vite, sans navigateur).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { revealMessage } from '../src/utils/revealMessage.js'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
let vite, ui
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } })
  ui = await vite.ssrLoadModule('/admin/src/ui.jsx')
})
after(() => vite?.close())

const booking = { id: 'x', ride_date: '2027-01-15', ride_time: '10:30', name: 'Jean Dupont', phone: '+33 6 12 34 56 78', pickup: '10 rue de Rivoli', dropoff: 'CDG Terminal 2E', vehicle: 'business', price_cents: 12000, status: 'deposit_paid' }

test('liste sur téléphone : carte complète, numéro cliquable, bouton « Fiche »', () => {
  const html = renderToStaticMarkup(createElement(ui.BookingCards, { list: [booking], onOpen() {} }))
  for (const text of ['15/01/2027', '10:30', 'Jean Dupont', '10 rue de Rivoli → CDG Terminal 2E', 'Classe E', '120 €', 'Acompte payé', '>Fiche</button>']) assert.ok(html.includes(text), text)
  assert.match(html, /href="tel:\+33612345678"/)
  assert.doesNotMatch(html, /<table/)
})

test('paiement hors Stripe : solde proposé après l’acompte, champ conservé une fois tout payé', () => {
  const render = (props) => renderToStaticMarkup(createElement(ui.ManualPayment, { value: '36', onChange() {}, onSubmit() {}, onBalance() {}, ...props }))
  assert.match(render({ awaiting: false, rest: 8400 }), /Solde reçu : 84 €/)
  const paid = render({ awaiting: false, rest: 0 })
  assert.doesNotMatch(paid, /Solde reçu/)
  assert.match(paid, /id="manual"/)
  assert.match(render({ awaiting: true, rest: 12000 }), /Acompte payé/)
  // masqué seulement pour une course annulée, pas pour une course terminée
  assert.match(read('admin/src/App.jsx'), /b\.status !== 'cancelled' && \(\s*<ManualPayment/)
})

test('admin : un tableau défilant contient ses éléments sr-only (sinon la page déborde)', () => {
  for (const cls of read('admin/src/App.jsx').match(/className="[^"]*overflow-x-auto[^"]*"/g)) assert.match(cls, /\brelative\b/)
})

test('message après envoi : amené en haut puis focus, corrigé si la page glisse encore, sauf geste du visiteur', () => {
  const run = (gesture) => {
    const calls = [], timers = [], listeners = new Map()
    let top = 0
    const win = { setTimeout: (f) => timers.push(f), addEventListener: (e, f) => listeners.set(e, f), removeEventListener: (e) => listeners.delete(e) }
    const el = { isConnected: true, getBoundingClientRect: () => ({ top }), scrollIntoView: (o) => { calls.push(['scroll', o]); top = 128 } }
    revealMessage(el, { focus: (o) => calls.push(['focus', o]) }, win)
    const scroll = ['scroll', { block: 'start', behavior: 'instant' }]
    assert.deepEqual(calls, [scroll, ['focus', { preventScroll: true }]])
    timers[0]()
    assert.equal(calls.length, 2, 'rien si la position est bonne')
    top = 60   // élan résiduel
    if (gesture) listeners.get('wheel')()
    timers[1](); timers[2]()
    assert.equal(calls.length, gesture ? 2 : 3)
    assert.equal(listeners.size, 0, 'écouteurs retirés')
  }
  run(false); run(true)
  revealMessage(null)
  const form = read('src/components/BookingModule/index.jsx')
  assert.match(form, /if \(confirmed\) revealMessage\(/)
  assert.match(form, /if \(emailError\) revealMessage\(/)
  assert.equal(form.match(/scroll-mt-32/g).length, 2)
})
