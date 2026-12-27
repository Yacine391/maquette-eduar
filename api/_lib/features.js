// ── Fonctions activées selon les variables d'environnement ───────────
// Chaque fonction dépendant d'une clé absente est désactivée proprement :
// l'API répond « désactivé » (503) et le site public continue de marcher.
// ────────────────────────────────────────────────────────────────────
export const isStripeTestKey = (key) => /^\s*(sk|rk)_test_/.test(key ?? '')

export function features(env = process.env) {
  const db = !!env.DATABASE_URL || !!globalThis.__CDGTV_TEST_STORE__
  return {
    database: db,
    admin:    db && !!env.ADMIN_EMAIL && !!env.ADMIN_PASSWORD_HASH,
    stripe:   db && !!env.STRIPE_SECRET_KEY && !!env.STRIPE_WEBHOOK_SECRET,
    // Clé de test (secrète ou restreinte) : bandeau « MODE TEST » dans l'admin
    stripeTest: db && isStripeTestKey(env.STRIPE_SECRET_KEY) && !!env.STRIPE_WEBHOOK_SECRET,
    mail:     !!env.RESEND_API_KEY && !!env.MAIL_FROM,
    deploy:   !!env.VERCEL_DEPLOY_HOOK_URL,
    cron:     db && !!env.CRON_SECRET,
  }
}
