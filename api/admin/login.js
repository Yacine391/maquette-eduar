// ── POST /api/admin/login — connexion (e-mail + mot de passe) ────────
import { json, fail, readJson, sameOrigin, methodNotAllowed, guard } from '../_lib/http.js'
import { login, sessionCookie } from '../_lib/auth.js'

export const POST = guard(async (request) => {
  if (!sameOrigin(request)) return fail(403, 'Origine refusée')
  const body = await readJson(request, 4096)
  if (!body) return fail(400, 'Requête invalide')
  const res = await login(request, { email: body.email, password: body.password })
  if (res.error) return fail(res.status, res.error)
  return json({ ok: true, csrf: res.csrf }, 200, { 'Set-Cookie': sessionCookie(res.token) })
})

export const GET = methodNotAllowed
