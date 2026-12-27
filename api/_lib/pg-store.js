// ── Stockage Postgres (Neon, via la variable DATABASE_URL) ───────────
// Tables créées automatiquement au premier appel (CREATE … IF NOT EXISTS).
// Ensuite, une seule requête au démarrage : l'empreinte du schéma, gardée en
// commentaire de la table bookings, dit si les tables sont déjà à jour.
// Requêtes paramétrées uniquement (gabarits sql`…`) : pas d'injection SQL.
// ────────────────────────────────────────────────────────────────────
import { createHash } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import DEFAULTS from '../../src/constants/rates-data.json' with { type: 'json' }

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    status text NOT NULL DEFAULT 'new',
    lang text NOT NULL DEFAULT 'fr',
    name text NOT NULL, email text, phone text NOT NULL,
    ride_date text NOT NULL, ride_time text NOT NULL, ride_at timestamptz NOT NULL,
    pickup text NOT NULL, dropoff text NOT NULL, flight text,
    vehicle text NOT NULL, passengers int NOT NULL, luggage int NOT NULL, child_seats int NOT NULL,
    zone text NOT NULL, price_cents int, paid_cents int NOT NULL DEFAULT 0, manual_cents int NOT NULL DEFAULT 0, notes text,
    animal text NOT NULL DEFAULT 'Non', wheelchair text NOT NULL DEFAULT 'Non', unaccompanied_minor text NOT NULL DEFAULT 'Non',
    review_mail_sent_at timestamptz, cancel_mail_sent_at timestamptz,
    completed_at timestamptz, cancelled_at timestamptz)`,
  'CREATE INDEX IF NOT EXISTS bookings_ride_at ON bookings (ride_at)',
  // Colonnes ajoutées en déc. 2026 (tables créées avant)
  "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS animal text NOT NULL DEFAULT 'Non'",
  "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS wheelchair text NOT NULL DEFAULT 'Non'",
  "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS unaccompanied_minor text NOT NULL DEFAULT 'Non'",
  'ALTER TABLE bookings ADD COLUMN IF NOT EXISTS manual_cents int NOT NULL DEFAULT 0',
  `CREATE TABLE IF NOT EXISTS payments (
    session_id text PRIMARY KEY, booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    kind text NOT NULL, amount_cents int NOT NULL, url text, status text NOT NULL DEFAULT 'open',
    created_at timestamptz NOT NULL DEFAULT now(), paid_at timestamptz)`,
  `CREATE TABLE IF NOT EXISTS sessions (id_hash text PRIMARY KEY, csrf text NOT NULL, expires_at timestamptz NOT NULL)`,
  'ALTER TABLE sessions ADD COLUMN IF NOT EXISTS version int NOT NULL DEFAULT 0',
  // Une seule ligne possible (id = 1) : un seul compte, un seul lien valable
  `CREATE TABLE IF NOT EXISTS admin_account (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), password_hash text NOT NULL,
    version int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS admin_link (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), token_hash text NOT NULL,
    kind text NOT NULL, expires_at timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS events (kind text NOT NULL, key text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  'CREATE INDEX IF NOT EXISTS events_lookup ON events (kind, key, at)',
  `CREATE TABLE IF NOT EXISTS settings (id int PRIMARY KEY DEFAULT 1, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS settings_history (id serial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), before jsonb, after jsonb NOT NULL)`,
]

// Change dès qu'une ligne de SCHEMA change : le schéma est alors rejoué
const SCHEMA_ID = `cdgtv ${createHash('sha256').update(SCHEMA.join(';')).digest('hex').slice(0, 16)}`
const TABLES = SCHEMA.map(q => q.match(/^CREATE TABLE IF NOT EXISTS (\w+)/)?.[1]).filter(Boolean)

async function ensureSchema(sql) {
  const [found] = await sql.query(`SELECT obj_description(to_regclass('bookings'), 'pg_class') AS id,
    (SELECT count(to_regclass(t))::int FROM unnest($1::text[]) AS t) AS tables`, [TABLES])
  if (found?.id === SCHEMA_ID && found.tables === TABLES.length) return
  for (const q of SCHEMA) await sql.query(q)
  // Simple repère : un échec (deux démarrages simultanés) ne bloque rien
  await sql.query(`COMMENT ON TABLE bookings IS '${SCHEMA_ID}'`).catch(() => {})
}

const iso = (v) => (v instanceof Date ? v.toISOString() : v)
const row = (r) => (r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, iso(v)])) : null)

// Colonnes modifiables par l'espace d'administration
const UPDATABLE = ['status', 'price_cents', 'notes', 'review_mail_sent_at', 'cancel_mail_sent_at', 'completed_at', 'cancelled_at']

export function createPgStore(url, sql = neon(url)) {
  let ready = null
  // Échec (base injoignable) non mémorisé : l'appel suivant réessaie
  const init = () => (ready ??= ensureSchema(sql)
    .catch((err) => { ready = null; throw err }))

  return {
    init,
    async insertBooking(r) {
      await init()
      const [b] = await sql`INSERT INTO bookings (lang, name, email, phone, ride_date, ride_time, ride_at, pickup, dropoff, flight,
        vehicle, passengers, luggage, child_seats, zone, price_cents, animal, wheelchair, unaccompanied_minor)
        VALUES (${r.lang}, ${r.name}, ${r.email}, ${r.phone}, ${r.ride_date}, ${r.ride_time}, ${r.ride_at}, ${r.pickup}, ${r.dropoff},
        ${r.flight}, ${r.vehicle}, ${r.passengers}, ${r.luggage}, ${r.child_seats}, ${r.zone}, ${r.price_cents ?? null},
        ${r.animal ?? 'Non'}, ${r.wheelchair ?? 'Non'}, ${r.unaccompanied_minor ?? 'Non'}) RETURNING *`
      return row(b)
    },
    async getBooking(id) {
      await init()
      if (!/^[0-9a-f-]{36}$/.test(id)) return null
      const [b] = await sql`SELECT * FROM bookings WHERE id = ${id}`
      return row(b)
    },
    async listBookings({ status, from, to } = {}) {
      await init()
      const rows = await sql`SELECT * FROM bookings
        WHERE (${status ?? null}::text IS NULL OR status = ${status ?? null})
          AND (${from ?? null}::timestamptz IS NULL OR ride_at >= ${from ?? null})
          AND (${to ?? null}::timestamptz IS NULL OR ride_at < ${to ?? null})
        ORDER BY ride_at LIMIT 1000`
      return rows.map(row)
    },
    async updateBooking(id, patch) {
      await init()
      const cols = Object.keys(patch).filter(k => UPDATABLE.includes(k))
      if (!cols.length) return this.getBooking(id)
      const sets = cols.map((c, i) => `${c} = $${i + 2}`).join(', ')
      const rows = await sql.query(`UPDATE bookings SET ${sets}, updated_at = now() WHERE id = $1 RETURNING *`, [id, ...cols.map(c => patch[c])])
      return row(rows[0])
    },
    async deleteBooking(id) {
      await init()
      const rows = await sql`DELETE FROM bookings WHERE id = ${id} RETURNING id`
      return rows.length > 0
    },
    async addEvent(kind, key) { await init(); await sql`INSERT INTO events (kind, key) VALUES (${kind}, ${key})` },
    async countEvents(kind, key, since) {
      await init()
      const [r] = await sql`SELECT count(*)::int AS n FROM events WHERE kind = ${kind} AND key = ${key} AND at >= ${since}`
      return r.n
    },
    async clearEvents(kind, key) { await init(); await sql`DELETE FROM events WHERE kind = ${kind} AND key = ${key}` },
    async createSession(idHash, csrf, expiresAt, version) {
      await init()
      await sql`DELETE FROM sessions WHERE expires_at < now()`
      await sql`INSERT INTO sessions (id_hash, csrf, expires_at, version) VALUES (${idHash}, ${csrf}, ${expiresAt}, ${version})`
    },
    async getSession(idHash) {
      await init()
      const [s] = await sql`SELECT s.* FROM sessions s JOIN admin_account a ON a.version = s.version
        WHERE s.id_hash = ${idHash} AND s.expires_at > now()`
      return row(s)
    },
    async deleteSession(idHash) { await init(); await sql`DELETE FROM sessions WHERE id_hash = ${idHash}` },
    async getAccount() { await init(); const [a] = await sql`SELECT password_hash, version FROM admin_account WHERE id = 1`; return a ?? null },
    // Remplace le lien précédent, qui n'est donc plus valable
    async saveAdminLink(tokenHash, kind, expiresAt) {
      await init()
      await sql`INSERT INTO admin_link (id, token_hash, kind, expires_at) VALUES (1, ${tokenHash}, ${kind}, ${expiresAt})
        ON CONFLICT (id) DO UPDATE SET token_hash = EXCLUDED.token_hash, kind = EXCLUDED.kind, expires_at = EXCLUDED.expires_at`
    },
    async hasAdminLink(tokenHash) {
      await init()
      return (await sql`SELECT 1 FROM admin_link WHERE token_hash = ${tokenHash} AND expires_at > now()`).length > 0
    },
    // Une seule requête (atomique) : consomme le lien, enregistre le mot de
    // passe et ferme les sessions. Un lien « setup » ne remplace jamais un
    // mot de passe existant. Faux si le lien n'est plus valable.
    async useAdminLink(tokenHash, passwordHash) {
      await init()
      const rows = await sql`WITH l AS (
          DELETE FROM admin_link WHERE token_hash = ${tokenHash} AND expires_at > now() RETURNING kind),
        a AS (
          INSERT INTO admin_account (id, password_hash) SELECT 1, ${passwordHash}::text FROM l
          ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, version = admin_account.version + 1, updated_at = now()
          WHERE (SELECT kind FROM l) = 'reset' RETURNING version),
        s AS (DELETE FROM sessions WHERE EXISTS (SELECT 1 FROM a))
        SELECT version FROM a`
      return rows.length > 0
    },
    async getSettings() {
      await init()
      const [s] = await sql`SELECT data FROM settings WHERE id = 1`
      return s?.data ?? structuredClone(DEFAULTS)
    },
    async saveSettings(next, previous) {
      await init()
      await sql`INSERT INTO settings (id, data, updated_at) VALUES (1, ${JSON.stringify(next)}::jsonb, now())
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`
      await sql`INSERT INTO settings_history (before, after) VALUES (${JSON.stringify(previous)}::jsonb, ${JSON.stringify(next)}::jsonb)`
    },
    async listHistory() {
      await init()
      return (await sql`SELECT at, before, after FROM settings_history ORDER BY at DESC LIMIT 50`).map(row)
    },
    async insertPayment(p) {
      await init()
      await sql`INSERT INTO payments (session_id, booking_id, kind, amount_cents, url) VALUES (${p.session_id}, ${p.booking_id}, ${p.kind}, ${p.amount_cents}, ${p.url})`
    },
    async getPayment(sessionId) { await init(); const [p] = await sql`SELECT * FROM payments WHERE session_id = ${sessionId}`; return row(p) },
    async listPayments(bookingId) {
      await init()
      return (await sql`SELECT * FROM payments WHERE booking_id = ${bookingId} ORDER BY created_at`).map(row)
    },
    // Paiement Stripe : une seule requête (donc atomique) marque la session
    // payée ET crédite la course ; null si la session était déjà payée.
    async recordPayment(sessionId, amount) {
      await init()
      const [b] = await sql`WITH p AS (
          UPDATE payments SET status = 'paid', paid_at = now(), amount_cents = ${amount}::int
          WHERE session_id = ${sessionId} AND status <> 'paid' RETURNING booking_id, amount_cents)
        UPDATE bookings b SET paid_cents = b.paid_cents + p.amount_cents, updated_at = now(),
          status = CASE WHEN b.status IN ('new', 'confirmed') THEN 'deposit_paid' ELSE b.status END
        FROM p WHERE b.id = p.booking_id RETURNING b.*`
      return row(b)
    },
    async expirePayment(sessionId) {
      await init()
      await sql`UPDATE payments SET status = 'expired' WHERE session_id = ${sessionId} AND status = 'open'`
    },
    // Total reçu hors Stripe : remplace la saisie précédente sans toucher
    // aux paiements Stripe déjà crédités
    async setManualPaid(id, cents) {
      await init()
      const [b] = await sql`UPDATE bookings SET paid_cents = paid_cents - manual_cents + ${cents}::int, manual_cents = ${cents}::int, updated_at = now()
        WHERE id = ${id} RETURNING *`
      return row(b)
    },
    async purge({ pendingBefore, rideBefore }) {
      await init()
      const rows = await sql`DELETE FROM bookings WHERE (created_at < ${pendingBefore} AND ride_at < now()
        AND (status = 'new' OR (status = 'cancelled' AND paid_cents = 0))) OR ride_at < ${rideBefore} RETURNING id`
      await sql`DELETE FROM events WHERE at < now() - interval '1 day'`
      await sql`DELETE FROM sessions WHERE expires_at < now()`
      await sql`DELETE FROM admin_link WHERE expires_at < now()`
      return rows.length
    },
  }
}
