// ── Règles métier des courses (fonctions pures, testées) ─────────────
// Statuts, transitions autorisées, prix depuis les tarifs en base,
// montants Stripe (acompte ou solde), date de la course (heure de Paris),
// e-mails à envoyer après un changement de statut, purge RGPD.
// ────────────────────────────────────────────────────────────────────
import { checkBooking, cleanText, LIMITS, animalSummary, wheelchairSummary, minorSummary } from '../../src/utils/bookingGuard.js'
import { detectZone } from '../../src/utils/priceZone.js'

export const STATUSES = ['new', 'confirmed', 'deposit_paid', 'completed', 'cancelled']
export const STATUS_LABEL = {
  new: 'Nouvelle', confirmed: 'Confirmée (acompte demandé)', deposit_paid: 'Acompte payé',
  completed: 'Terminée', cancelled: 'Annulée',
}
// Nouvelle → Confirmée → Acompte payé → Terminée ; annulation possible avant la fin
const NEXT = {
  new: ['confirmed', 'deposit_paid', 'cancelled'],   // acompte reçu directement (virement)
  confirmed: ['deposit_paid', 'cancelled'],
  deposit_paid: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}
export const canTransition = (from, to) => (NEXT[from] ?? []).includes(to)
export const nextStatuses = (from) => NEXT[from] ?? []

export const VEHICLES = ['business', 'luxe', 'van', 'eco']
export const LANGS = ['fr', 'en', 'ru', 'ro']
// Zone tarifaire du formulaire → ligne des tarifs en base
const RATE_ROW = { city: 'city', cdg: 'airport', orly: 'airport', beauvais: 'beauvais' }

// Prix (centimes) d'une course selon les tarifs en base ; null = sur devis
export function tablePriceCents(rates, zone, vehicleId) {
  const row = RATE_ROW[zone]
  const euros = row ? rates?.[row]?.[vehicleId] : null
  return Number.isInteger(euros) && euros > 0 ? euros * 100 : null
}

// Prix annoncé au client (centimes). Le site affiche les tarifs de son dernier
// déploiement, parfois différents de ceux de la base : le prix vu par le
// client (euros) est retenu s'il correspond à un tarif réel, actuel ou
// passé ; sinon (valeur inventée), tarif actuel. null = sur devis.
export function announcedPriceCents(seen, currentRates, pastRates, zone, vehicleId) {
  const current = tablePriceCents(currentRates, zone, vehicleId)
  const cents = Number.isInteger(seen) ? seen * 100 : null
  return current !== null && cents !== null && pastRates.some(r => tablePriceCents(r, zone, vehicleId) === cents) ? cents : current
}

// Solde encore à recevoir (0 si le prix n'est pas défini ou déjà atteint)
export const remainingCents = (b) => Math.max(0, (b.price_cents ?? 0) - (b.paid_cents ?? 0))

// Montant d'un lien de paiement (centimes), calculé côté serveur uniquement
export function paymentAmountCents(priceCents, paidCents, kind, depositPct) {
  if (!Number.isInteger(priceCents) || priceCents <= 0) return { error: 'Prix de la course non défini' }
  const paid = Number.isInteger(paidCents) && paidCents > 0 ? paidCents : 0
  const rest = priceCents - paid
  if (rest <= 0) return { error: 'Course déjà payée' }
  if (kind === 'full') return { amount: rest }
  if (kind !== 'deposit') return { error: 'Type de paiement inconnu' }
  if (paid > 0) return { error: 'Acompte déjà payé' }
  if (!Number.isInteger(depositPct) || depositPct < 1 || depositPct > 100) return { error: 'Pourcentage d’acompte invalide' }
  return { amount: Math.min(rest, Math.round(priceCents * depositPct / 100)) }
}

// Date et heure de Paris → instant UTC (ISO)
export function parisToUtc(date, time) {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  const offset = (t) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date(t)).map(p => [p.type, p.value]))
    return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute) - t
  }
  let t = guess - offset(guess)
  t = guess - offset(t)
  return new Date(t).toISOString()
}

// Demande publique → enregistrement (mêmes règles que le formulaire)
// now : heure du serveur ; la date saisie est l'heure de Paris.
export function parseBookingRequest(body, now = new Date()) {
  const form = {
    name: body.name, email: body.email, phone: body.phone, date: body.date, time: body.time,
    pickup: body.pickup, dropoff: body.dropoff, flightNumber: body.flightNumber ?? '',
    vehicleId: body.vehicleId, childSeats: String(body.childSeats ?? '0'),
    passengers: String(body.passengers ?? '1'), luggage: String(body.luggage ?? '0'),
    // Besoins particuliers (facultatifs, Non par défaut)
    pet: body.pet ?? 'no', petAssist: body.petAssist ?? 'no', petType: body.petType ?? '', petCarrier: body.petCarrier ?? '',
    wheelchair: body.wheelchair ?? 'no', minor: body.minor ?? 'no', minorAge: body.minorAge ?? '',
  }
  // checkBooking compare la date à l'heure locale : marge de 14 h pour le
  // décalage entre le serveur (UTC) et les fuseaux des visiteurs
  const errs = checkBooking(form, new Date(now.getTime() - 14 * 3600e3))
  if (errs.length) return { errors: errs }
  const rideAt = parisToUtc(form.date, form.time)
  if (new Date(rideAt) < new Date(now.getTime() - 3600e3)) return { errors: ['errDate'] }
  const lang = LANGS.includes(body.lang) ? body.lang : 'fr'
  return {
    record: {
      lang,
      name: cleanText(form.name, LIMITS.name),
      email: cleanText(form.email, LIMITS.email).toLowerCase() || null,
      phone: cleanText(form.phone, LIMITS.phone),
      ride_date: form.date, ride_time: form.time, ride_at: rideAt,
      pickup: cleanText(form.pickup, LIMITS.address),
      dropoff: cleanText(form.dropoff, LIMITS.address),
      flight: cleanText(form.flightNumber, LIMITS.flight) || null,
      vehicle: form.vehicleId,
      passengers: Number(form.passengers), luggage: Number(form.luggage), child_seats: Number(form.childSeats),
      zone: detectZone(form.pickup, form.dropoff),
      // Mêmes textes que les paramètres EmailJS (animal, wheelchair, unaccompanied_minor)
      animal: animalSummary(form), wheelchair: wheelchairSummary(form), unaccompanied_minor: minorSummary(form),
    },
  }
}

// E-mails déclenchés par un changement de statut
//   Terminée → remerciement + lien d'avis Google (une seule fois)
//   Annulée  → confirmation d'annulation, sans demande d'avis ; remboursement
//              de l'acompte mentionné si l'annulation a lieu plus de 24 h avant
export function mailsForTransition(booking, to, now = new Date()) {
  if (!booking.email) return []
  if (to === 'completed' && !booking.review_mail_sent_at) return [{ type: 'review' }]
  if (to === 'cancelled' && !booking.cancel_mail_sent_at) {
    const early = new Date(booking.ride_at) - now > 24 * 3600e3
    return [{ type: 'cancelled', refund: early && (booking.paid_cents ?? 0) > 0 }]
  }
  return []
}

// Purge RGPD : demandes non suivies d'une course (Nouvelle, ou annulée sans
// paiement) après 1 an — jamais avant la date de la course, qui peut être
// réservée 18 mois à l'avance —, courses 3 ans après leur date
export const RETENTION = { pendingDays: 365, rideDays: 3 * 365 }
export function purgeCutoffs(now = new Date()) {
  return {
    pendingBefore: new Date(now.getTime() - RETENTION.pendingDays * 864e5).toISOString(),
    rideBefore: new Date(now.getTime() - RETENTION.rideDays * 864e5).toISOString(),
  }
}
export function shouldPurge(b, now = new Date()) {
  return isExpired(b, purgeCutoffs(now), now)
}
export function isExpired(b, { pendingBefore, rideBefore }, now = new Date()) {
  const unfollowed = b.status === 'new' || (b.status === 'cancelled' && !b.paid_cents)
  return (unfollowed && b.created_at < pendingBefore && b.ride_at < now.toISOString()) || b.ride_at < rideBefore
}

// Mise à jour des tarifs : entiers de 1 à 10 000 € par zone et catégorie
export const RATE_ROWS = ['airport', 'city', 'beauvais', 'hourly']
export function validateRates(input) {
  const out = {}
  for (const row of RATE_ROWS) {
    out[row] = {}
    for (const v of VEHICLES) {
      const n = Number(input?.[row]?.[v])
      if (!Number.isInteger(n) || n < 1 || n > 10000) return { error: `Tarif invalide : ${row} / ${v}` }
      out[row][v] = n
    }
  }
  return { rates: out }
}
export function validatePolicy(input) {
  const p = { depositPct: Number(input?.depositPct), airportWaitMin: Number(input?.airportWaitMin), otherWaitMin: Number(input?.otherWaitMin) }
  if (!Number.isInteger(p.depositPct) || p.depositPct < 1 || p.depositPct > 100) return { error: 'Acompte invalide (1 à 100 %)' }
  for (const k of ['airportWaitMin', 'otherWaitMin'])
    if (!Number.isInteger(p[k]) || p[k] < 0 || p[k] > 600) return { error: 'Attente incluse invalide (0 à 600 min)' }
  return { policy: p }
}
