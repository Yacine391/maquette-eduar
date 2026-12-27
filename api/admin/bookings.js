// ── GET /api/admin/bookings — liste filtrée (statut, période) ────────
import { json, fail, guard } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { STATUSES } from '../_lib/booking-rules.js'

const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(v) && !Number.isNaN(Date.parse(v))

export const GET = guard(async (request) => {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const q = new URL(request.url).searchParams
  const status = q.get('status') || undefined
  const from = q.get('from') || undefined
  const to = q.get('to') || undefined
  if (status && !STATUSES.includes(status)) return fail(400, 'Statut inconnu')
  if ((from && !isDate(from)) || (to && !isDate(to))) return fail(400, 'Date invalide')
  const bookings = await auth.store.listBookings({ status, from: from && new Date(from).toISOString(), to: to && new Date(to).toISOString() })
  return json({ bookings })
})
