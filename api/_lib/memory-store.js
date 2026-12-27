// ── Stockage en mémoire (tests automatisés) ──────────────────────────
// Même interface que pg-store.js. Jamais utilisé en production.
// ────────────────────────────────────────────────────────────────────
import { randomUUID } from 'node:crypto'
import { isExpired } from './booking-rules.js'
import DEFAULTS from '../../src/constants/rates-data.json' with { type: 'json' }

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)))

export function createMemoryStore() {
  const db = { bookings: new Map(), events: [], sessions: new Map(), payments: new Map(), settings: null, history: [], account: null, link: null }
  return {
    db,
    async init() {},
    async insertBooking(rec) {
      const now = new Date().toISOString()
      const b = { id: randomUUID(), status: 'new', created_at: now, updated_at: now, price_cents: null, paid_cents: 0, manual_cents: 0,
        notes: null, animal: 'Non', wheelchair: 'Non', unaccompanied_minor: 'Non', review_mail_sent_at: null, cancel_mail_sent_at: null, completed_at: null, cancelled_at: null, ...clone(rec) }
      db.bookings.set(b.id, b)
      return clone(b)
    },
    async getBooking(id) { return clone(db.bookings.get(id) ?? null) },
    async listBookings({ status, from, to } = {}) {
      return [...db.bookings.values()]
        .filter(b => (!status || b.status === status) && (!from || b.ride_at >= from) && (!to || b.ride_at < to))
        .sort((a, b) => a.ride_at.localeCompare(b.ride_at)).slice(0, 1000).map(clone)
    },
    async updateBooking(id, patch) {
      const b = db.bookings.get(id)
      if (!b) return null
      Object.assign(b, clone(patch), { updated_at: new Date().toISOString() })
      return clone(b)
    },
    async deleteBooking(id) {
      for (const [k, p] of db.payments) if (p.booking_id === id) db.payments.delete(k)
      return db.bookings.delete(id)
    },
    async addEvent(kind, key) { db.events.push({ kind, key, at: new Date().toISOString() }) },
    async countEvents(kind, key, since) { return db.events.filter(e => e.kind === kind && e.key === key && e.at >= since).length },
    async clearEvents(kind, key) { db.events = db.events.filter(e => !(e.kind === kind && e.key === key)) },
    async createSession(idHash, csrf, expiresAt, version) { db.sessions.set(idHash, { id_hash: idHash, csrf, expires_at: expiresAt, version }) },
    async getSession(idHash) {
      const s = db.sessions.get(idHash)
      return s && s.expires_at > new Date().toISOString() && s.version === db.account?.version ? clone(s) : null
    },
    async deleteSession(idHash) { db.sessions.delete(idHash) },
    async getAccount() { return clone(db.account) },
    async saveAdminLink(tokenHash, kind, expiresAt) { db.link = { token_hash: tokenHash, kind, expires_at: expiresAt } },
    async hasAdminLink(tokenHash) { return db.link?.token_hash === tokenHash && db.link.expires_at > new Date().toISOString() },
    async useAdminLink(tokenHash, passwordHash) {
      const l = db.link
      if (l?.token_hash !== tokenHash || l.expires_at <= new Date().toISOString()) return false
      db.link = null
      if (db.account && l.kind !== 'reset') return false
      db.account = { password_hash: passwordHash, version: (db.account?.version ?? 0) + 1 }
      db.sessions.clear()
      return true
    },
    async getSettings() { return clone(db.settings ?? DEFAULTS) },
    async saveSettings(next, previous) {
      db.history.unshift({ at: new Date().toISOString(), before: clone(previous), after: clone(next) })
      db.settings = clone(next)
    },
    async listHistory() { return clone(db.history.slice(0, 50)) },
    async insertPayment(p) { db.payments.set(p.session_id, { status: 'open', paid_at: null, created_at: new Date().toISOString(), ...clone(p) }) },
    async getPayment(sessionId) { return clone(db.payments.get(sessionId) ?? null) },
    async listPayments(bookingId) { return [...db.payments.values()].filter(p => p.booking_id === bookingId).map(clone) },
    // Crédite la course au premier passage seulement (webhook rejoué = null)
    async recordPayment(sessionId, amount) {
      const p = db.payments.get(sessionId)
      if (!p || p.status === 'paid') return null
      Object.assign(p, { status: 'paid', paid_at: new Date().toISOString(), amount_cents: amount })
      const b = db.bookings.get(p.booking_id)
      b.paid_cents += amount
      if (['new', 'confirmed'].includes(b.status)) b.status = 'deposit_paid'
      return clone(b)
    },
    async expirePayment(sessionId) {
      const p = db.payments.get(sessionId)
      if (p?.status === 'open') p.status = 'expired'
    },
    async setManualPaid(id, cents) {
      const b = db.bookings.get(id)
      if (!b) return null
      b.paid_cents += cents - b.manual_cents
      b.manual_cents = cents
      return clone(b)
    },
    async purge({ pendingBefore, rideBefore }) {
      let n = 0
      for (const b of [...db.bookings.values()]) {
        if (isExpired(b, { pendingBefore, rideBefore })) { await this.deleteBooking(b.id); n++ }
      }
      const old = new Date(Date.now() - 864e5).toISOString()
      db.events = db.events.filter(e => e.at >= old)
      return n
    },
  }
}
