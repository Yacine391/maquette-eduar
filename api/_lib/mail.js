// ── E-mails automatiques (Resend, depuis le serveur) ─────────────────
// E-mails aux clients : RESEND_API_KEY, MAIL_FROM (adresse d'un domaine vérifié par DNS,
// ex. « CDG TRANSFERT VTC <reservations@cdgtransfertvtc.fr> »).
// Langue : français pour une demande faite en français, anglais sinon.
// E-mails à l'administrateur (lien de connexion, alerte) : ADMIN_MAIL_FROM,
// toujours envoyés à ADMIN_EMAIL, indépendants des e-mails aux clients.
// Modèles : lien de paiement, remerciement + avis Google (course terminée),
// confirmation d'annulation (sans demande d'avis).
// ────────────────────────────────────────────────────────────────────
import { BUSINESS } from '../../src/constants/business.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const euros = (cents) => (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
const dateFr = (b) => `${b.ride_date.split('-').reverse().join('/')} à ${b.ride_time.replace(':', ' h ')}`
const dateEn = (b) => `${b.ride_date} at ${b.ride_time}`

const T = {
  fr: {
    hello: (b) => `Bonjour ${b.name},`,
    trip: (b) => `Course du ${dateFr(b)} : ${b.pickup} → ${b.dropoff}.`,
    payment: {
      subject: (k) => (k === 'deposit' ? 'Votre lien d’acompte — CDG TRANSFERT VTC' : 'Votre lien de paiement — CDG TRANSFERT VTC'),
      body: (k, amount) => (k === 'deposit'
        ? `Pour confirmer votre réservation, merci de régler l’acompte de ${amount} par ce lien de paiement sécurisé (Stripe). Votre réservation est confirmée dès le paiement de l’acompte ; le solde se règle à bord en espèces ou par carte.`
        : `Vous pouvez régler ${amount} par ce lien de paiement sécurisé (Stripe).`),
      button: 'Payer en ligne',
      note: 'Annulation gratuite jusqu’à 24 h avant la prise en charge, avec remboursement de l’acompte. Le lien expire au bout de 23 heures.',
    },
    review: {
      subject: 'Merci pour votre confiance — CDG TRANSFERT VTC',
      body: 'Merci d’avoir voyagé avec CDG TRANSFERT VTC. Si vous avez un instant, votre avis sur Google nous aide beaucoup.',
      button: 'Laisser un avis Google',
    },
    cancelled: {
      subject: 'Annulation de votre course — CDG TRANSFERT VTC',
      body: 'Nous vous confirmons l’annulation de votre course.',
      refund: 'L’acompte versé vous sera remboursé, conformément à nos conditions générales de vente (annulation gratuite jusqu’à 24 h avant la prise en charge).',
    },
    sign: `L’équipe CDG TRANSFERT VTC — ${BUSINESS.phoneDisplay}`,
  },
  en: {
    hello: (b) => `Hello ${b.name},`,
    trip: (b) => `Ride on ${dateEn(b)}: ${b.pickup} → ${b.dropoff}.`,
    payment: {
      subject: (k) => (k === 'deposit' ? 'Your deposit link — CDG TRANSFERT VTC' : 'Your payment link — CDG TRANSFERT VTC'),
      body: (k, amount) => (k === 'deposit'
        ? `To confirm your booking, please pay the ${amount} deposit through this secure payment link (Stripe). Your booking is confirmed once the deposit is paid; the balance is paid on board in cash or by card.`
        : `You can pay ${amount} through this secure payment link (Stripe).`),
      button: 'Pay online',
      note: 'Free cancellation up to 24 hours before pick-up, with the deposit refunded. The link expires after 23 hours.',
    },
    review: {
      subject: 'Thank you — CDG TRANSFERT VTC',
      body: 'Thank you for travelling with CDG TRANSFERT VTC. If you have a moment, a Google review helps us a lot.',
      button: 'Leave a Google review',
    },
    cancelled: {
      subject: 'Your ride has been cancelled — CDG TRANSFERT VTC',
      body: 'We confirm that your ride has been cancelled.',
      refund: 'The deposit you paid will be refunded, in line with our terms and conditions (free cancellation up to 24 hours before pick-up).',
    },
    sign: `The CDG TRANSFERT VTC team — ${BUSINESS.phoneDisplay}`,
  },
}

const html = (paras, button) => `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1a1a1a;line-height:1.5">
${paras.map(p => `<p>${esc(p)}</p>`).join('\n')}
${button ? `<p><a href="${esc(button.url)}" style="display:inline-block;background:#C5A059;color:#0A0A0C;padding:10px 18px;text-decoration:none;border-radius:4px">${esc(button.label)}</a></p><p style="font-size:12px;color:#555">${esc(button.url)}</p>` : ''}
</body></html>`

// Contenu d'un e-mail (sujet, texte, HTML) — testé sans envoi
export function buildMail(type, booking, opts = {}) {
  const t = T[booking.lang === 'fr' ? 'fr' : 'en']
  if (type === 'payment') {
    const amount = euros(opts.amountCents)
    const paras = [t.hello(booking), t.trip(booking), t.payment.body(opts.kind, amount), t.payment.note, t.sign]
    return { subject: t.payment.subject(opts.kind), text: [...paras.slice(0, 3), opts.url, ...paras.slice(3)].join('\n\n'), html: html(paras, { url: opts.url, label: t.payment.button }) }
  }
  if (type === 'review') {
    const paras = [t.hello(booking), t.review.body, t.sign]
    return { subject: t.review.subject, text: [...paras.slice(0, 2), BUSINESS.googleReview, paras[2]].join('\n\n'), html: html(paras, { url: BUSINESS.googleReview, label: t.review.button }) }
  }
  if (type === 'cancelled') {
    const paras = [t.hello(booking), t.trip(booking), t.cancelled.body, ...(opts.refund ? [t.cancelled.refund] : []), t.sign]
    return { subject: t.cancelled.subject, text: paras.join('\n\n'), html: html(paras) }
  }
  throw new Error(`Modèle d’e-mail inconnu : ${type}`)
}

// Envoi par Resend ; { sent: false, reason } si désactivé ou en échec
export async function sendMail(to, mail, env = process.env, fetchImpl = fetch) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return { sent: false, reason: 'E-mails non configurés (RESEND_API_KEY / MAIL_FROM)' }
  if (!to) return { sent: false, reason: 'Pas d’adresse e-mail' }
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], reply_to: BUSINESS.email, subject: mail.subject, text: mail.text, html: mail.html }),
    })
    return res.ok ? { sent: true } : { sent: false, reason: `Resend : erreur ${res.status}` }
  } catch (err) {
    return { sent: false, reason: `Resend : ${err.message}` }
  }
}

// ── E-mails à l'administrateur ───────────────────────────────────────
export function buildAdminMail(type, opts = {}) {
  const mail = (subject, paras, button) => ({ subject: `${subject} — administration ${BUSINESS.name}`,
    text: (button ? [paras[0], button.url, ...paras.slice(1)] : paras).join('\n\n'), html: html(paras, button) })
  if (type === 'changed') {
    const at = opts.at.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' })
    return mail('Mot de passe modifié', [
      `Le mot de passe de l’espace d’administration a été enregistré ou modifié le ${at} (heure de Paris). Toutes les sessions ouvertes ont été fermées.`,
      'Si vous n’êtes pas à l’origine de ce changement : changez tout de suite le mot de passe de votre messagerie, puis utilisez « Mot de passe oublié » sur la page d’administration.',
    ])
  }
  const setup = type === 'setup'
  return mail(setup ? 'Première connexion' : 'Nouveau mot de passe', [
    `Ouvrez ce lien pour ${setup ? 'créer votre' : 'choisir un nouveau'} mot de passe. Il est valable ${opts.minutes} minutes et ne sert qu’une fois ; une nouvelle demande l’annule.`,
    'Si vous n’avez rien demandé, ignorez cet e-mail : rien ne change. Ne transférez ce lien à personne.',
  ], { url: opts.url, label: setup ? 'Créer mon mot de passe' : 'Choisir un mot de passe' })
}

// Vrai si envoyé. Le détail d'un échec reste dans les journaux Vercel.
export async function sendAdminMail(mail, env = process.env, fetchImpl = fetch) {
  const res = await sendMail(env.ADMIN_EMAIL.trim(), mail, { RESEND_API_KEY: env.RESEND_API_KEY, MAIL_FROM: env.ADMIN_MAIL_FROM }, fetchImpl)
  if (!res.sent) console.error(`E-mail administrateur non envoyé : ${res.reason}`)
  return res.sent
}
