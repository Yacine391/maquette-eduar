// ── GET /api/admin/session — session en cours, jeton CSRF, fonctions ─
// actives (Stripe, e-mails, redéploiement) pour adapter l'interface.
import { json, guard } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { features } from '../_lib/features.js'

export const GET = guard(async (request) => {
  const f = features()
  if (!f.admin) return json({ configured: false, features: f }, 503)
  const auth = await requireAdmin(request)
  if (auth.response) return json({ configured: true, authenticated: false }, 401)
  return json({ configured: true, authenticated: true, csrf: auth.session.csrf, features: f })
})
