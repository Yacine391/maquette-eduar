// ── /api/admin/password — mot de passe du compte unique ──────────────
//   POST : envoie un lien à ADMIN_EMAIL (première connexion ou mot de
//          passe oublié). Aucune adresse n'est acceptée dans la requête ;
//          même réponse que la demande soit envoyée ou limitée.
//   PUT  : { token, password, confirm } → enregistre le mot de passe
//          (lien à usage unique) et ferme toutes les sessions.
import { json, fail, readJson, sameOrigin, guard } from '../_lib/http.js'
import { requestLink, setPassword } from '../_lib/account.js'

export const POST = guard(async (request) => {
  if (!sameOrigin(request)) return fail(403, 'Origine refusée')
  const res = await requestLink(request)
  return res.error ? fail(res.status, res.error) : json({ ok: true })
})

export const PUT = guard(async (request) => {
  if (!sameOrigin(request)) return fail(403, 'Origine refusée')
  const body = await readJson(request, 4096)
  if (!body) return fail(400, 'Requête invalide')
  const res = await setPassword(request, body)
  return res.error ? fail(res.status, res.error) : json({ ok: true, alertSent: res.alertSent })
})
