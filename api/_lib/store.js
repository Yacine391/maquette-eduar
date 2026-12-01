// ── Accès au stockage ────────────────────────────────────────────────
// Postgres si DATABASE_URL est défini, stockage de test si un test l'a
// installé, sinon null : les routes répondent alors « désactivé ».
// ────────────────────────────────────────────────────────────────────
let cached = null

export async function getStore(env = process.env) {
  if (globalThis.__CDGTV_TEST_STORE__) return globalThis.__CDGTV_TEST_STORE__
  if (!env.DATABASE_URL) return null
  if (!cached) {
    const { createPgStore } = await import('./pg-store.js')
    cached = createPgStore(env.DATABASE_URL)
  }
  return cached
}
