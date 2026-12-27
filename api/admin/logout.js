// ── POST /api/admin/logout — déconnexion (session supprimée en base) ─
import { json, methodNotAllowed, guard } from '../_lib/http.js'
import { requireAdmin, logout, clearCookie } from '../_lib/auth.js'

export const POST = guard(async (request) => {
  const auth = await requireAdmin(request, { write: true })
  if (auth.response && auth.response.status !== 401) return auth.response
  await logout(request)
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() })
})

export const GET = methodNotAllowed
