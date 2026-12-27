// ── Appels à l'API d'administration ──────────────────────────────────
// Cookie de session HttpOnly (envoyé automatiquement, jamais lisible en
// JS) + jeton CSRF gardé en mémoire et envoyé dans X-CSRF-Token.
// Aucune clé secrète ici : tout passe par /api.
let csrf = ''
export const setCsrf = (v) => { csrf = v || '' }

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `Erreur ${res.status}`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}
