// ── Compte unique : lien par e-mail et choix du mot de passe ─────────
// • destinataire : toujours ADMIN_EMAIL (variable Vercel), jamais une
//   adresse reçue dans la requête ; aucune inscription possible ;
// • jeton aléatoire de 256 bits, seule son empreinte SHA-256 est en base,
//   30 min, usage unique ; une seule ligne en base : un nouveau lien
//   annule l'ancien ;
// • jeton placé après # : il n'est transmis à aucun serveur par la simple
//   ouverture du lien, ni écrit dans les journaux ;
// • limitation : 3 demandes par IP et 5 au total par heure.
// ────────────────────────────────────────────────────────────────────
import { randomBytes } from 'node:crypto'
import { ipHash, siteBase } from './http.js'
import { getStore } from './store.js'
import { features } from './features.js'
import { hashPassword, sha } from './auth.js'
import { PASSWORD_MIN, PASSWORD_MAX, passwordError } from './password-rules.js'
import { buildAdminMail, sendAdminMail } from './mail.js'

export { PASSWORD_MIN, PASSWORD_MAX }
export const LINK_MINUTES = 30
export const LINK_LIMIT = { perIp: 3, global: 5, windowMs: 60 * 60 * 1000 }
const OFF = { status: 503, error: 'Espace d’administration non configuré' }
const MAIL_FAILED = { status: 502, error: 'L’e-mail n’a pas pu être envoyé. Réessayez dans quelques minutes.' }
const BAD_LINK = { status: 400, error: 'Ce lien n’est plus valable (expiré, déjà utilisé ou remplacé). Demandez un nouveau lien.' }

// Tentative notée AVANT le comptage : des demandes simultanées ne peuvent
// pas dépasser la limite. Une IP bloquée n'use pas la limite totale.
async function allowed(store, request) {
  const since = new Date(Date.now() - LINK_LIMIT.windowMs).toISOString()
  for (const [key, max] of [[ipHash(request), LINK_LIMIT.perIp], ['*', LINK_LIMIT.global]]) {
    await store.addEvent('admin_link', key)
    if (await store.countEvents('admin_link', key, since) > max) return false
  }
  return true
}

export async function requestLink(request, env = process.env) {
  const f = features(env)
  if (!f.admin) return OFF
  if (!f.adminMail) return { status: 503, error: 'L’envoi d’e-mails de l’administration n’est pas encore configuré.' }
  const store = await getStore(env)
  if (!(await allowed(store, request))) return {}   // même réponse qu'un envoi
  const kind = (await store.getAccount()) ? 'reset' : 'setup'
  const token = randomBytes(32).toString('base64url')
  await store.saveAdminLink(sha(token), kind, new Date(Date.now() + LINK_MINUTES * 60e3).toISOString())
  const mail = buildAdminMail(kind, { url: `${siteBase(env)}/admin#lien=${token}`, minutes: LINK_MINUTES })
  return (await sendAdminMail(mail, env)) ? {} : MAIL_FAILED
}

export async function setPassword(request, { token, password, confirm }, env = process.env) {
  if (!features(env).admin) return OFF
  const invalid = passwordError(password, confirm)
  if (invalid) return { status: 400, error: invalid }
  const store = await getStore(env)
  const link = typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token) ? sha(token) : null
  // Lien vérifié avant le hachage (coûteux), puis consommé de façon atomique
  if (!link || !(await store.hasAdminLink(link))) return BAD_LINK
  if (!(await store.useAdminLink(link, hashPassword(password)))) return BAD_LINK
  // Titulaire de l'adresse vérifié : les échecs de connexion précédents sont oubliés
  await store.clearEvents('login_fail', ipHash(request))
  await store.clearEvents('login_fail', '*')
  return { alertSent: await sendAdminMail(buildAdminMail('changed', { at: new Date() }), env) }
}
