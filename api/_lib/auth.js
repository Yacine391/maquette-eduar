// ── Authentification de l'espace d'administration ────────────────────
// • un seul compte : adresse ADMIN_EMAIL, mot de passe choisi par un lien
//   reçu par e-mail (account.js), haché en base (scrypt) ;
// • session : jeton aléatoire dans un cookie __Host- HttpOnly, Secure,
//   SameSite=Strict (8 h) ; seule son empreinte SHA-256 est en base ;
//   valable pour la version du mot de passe qui l'a ouverte, donc fermée
//   par tout changement de mot de passe ;
// • CSRF : en-tête X-CSRF-Token (jeton propre à la session) + origine du
//   site obligatoires pour toute requête qui modifie des données ;
// • limitation : 5 échecs par IP et 20 échecs au total en 15 min.
// ────────────────────────────────────────────────────────────────────
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import { fail, sameOrigin, ipHash } from './http.js'
import { getStore } from './store.js'
import { features } from './features.js'

export const COOKIE = '__Host-cdgtv_admin'
export const SESSION_HOURS = 8
export const LOGIN_LIMIT = { perIp: 5, global: 20, windowMs: 15 * 60 * 1000 }
const SCRYPT = { N: 16384, r: 8, p: 5, keylen: 64 }   // recommandation OWASP

// Format : scrypt$N$r$p$sel(base64)$clé(base64)
export function hashPassword(password, salt = randomBytes(16)) {
  const key = scryptSync(String(password).normalize('NFC'), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p })
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$')
}

export function verifyPassword(password, stored) {
  const parts = String(stored ?? '').split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, N, r, p, salt, key] = parts
  const expected = Buffer.from(key, 'base64')
  let actual
  try {
    actual = scryptSync(String(password).normalize('NFC'), Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 })
  } catch { return false }
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export const sha = (v) => createHash('sha256').update(v).digest('hex')
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

export function readCookie(request, name = COOKIE) {
  const header = request.headers.get('cookie') || ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return v.join('=')
  }
  return null
}

export const sessionCookie = (token, maxAge = SESSION_HOURS * 3600) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`

// Connexion : renvoie { token, csrf } ou { error, status }
export async function login(request, { email, password }, env = process.env) {
  if (!features(env).admin) return { status: 503, error: 'Espace d’administration non configuré' }
  const store = await getStore(env)
  const ip = ipHash(request)
  const since = new Date(Date.now() - LOGIN_LIMIT.windowMs).toISOString()
  if (await store.countEvents('login_fail', ip, since) >= LOGIN_LIMIT.perIp
    || await store.countEvents('login_fail', '*', since) >= LOGIN_LIMIT.global)
    return { status: 429, error: 'Trop de tentatives : réessayez dans 15 minutes' }

  const okEmail = safeEqual(String(email ?? '').trim().toLowerCase(), env.ADMIN_EMAIL.trim().toLowerCase())
  const account = await store.getAccount()
  const okPassword = verifyPassword(password ?? '', account?.password_hash)   // toujours vérifié, même si l'e-mail est faux
  if (!okEmail || !okPassword) {
    await store.addEvent('login_fail', ip)
    await store.addEvent('login_fail', '*')
    return { status: 401, error: 'Identifiants incorrects' }
  }
  await store.clearEvents('login_fail', ip)
  const token = randomBytes(32).toString('base64url')
  const csrf = randomBytes(24).toString('base64url')
  await store.createSession(sha(token), csrf, new Date(Date.now() + SESSION_HOURS * 3600e3).toISOString(), account.version)
  return { token, csrf }
}

export async function logout(request, env = process.env) {
  const token = readCookie(request)
  const store = await getStore(env)
  if (token && store) await store.deleteSession(sha(token))
}

// Session valide ? { session, store } ou { response } (refus)
// write = true : requête qui modifie des données → origine + jeton CSRF exigés
export async function requireAdmin(request, { write = false } = {}, env = process.env) {
  if (!features(env).admin) return { response: fail(503, 'Espace d’administration non configuré') }
  const store = await getStore(env)
  const token = readCookie(request)
  const session = token ? await store.getSession(sha(token)) : null
  if (!session) return { response: fail(401, 'Session expirée : reconnectez-vous') }
  if (write) {
    if (!sameOrigin(request, env)) return { response: fail(403, 'Origine refusée') }
    if (!safeEqual(request.headers.get('x-csrf-token') ?? '', session.csrf)) return { response: fail(403, 'Jeton CSRF invalide') }
  }
  return { session, store }
}
