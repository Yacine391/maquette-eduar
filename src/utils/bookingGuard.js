// ── Formulaire de réservation : validation, anti-spam, nettoyage ──────
// Fonctions pures (sans React), utilisées par BookingModule et les tests
// (tests/bookingGuard.test.js).
//   • checkBooking : validation stricte de chaque champ → clés d'erreur
//     (libellés dans BookingModule, 4 langues)
//   • tooFast : envoi moins de 3 s après l'affichage du formulaire (robot)
//   • rateLimited / recordSend : 3 demandes maximum par navigateur en 10 min
//     (localStorage ; sans stockage disponible, pas de limite côté client)
//   • numéro de vol / train facultatif, passagers 1–8, bagages 0–10
//   • animal, fauteuil roulant pliant, mineur sans ses parents : facultatifs
//     (Non par défaut) ; textes récapitulatifs pour EmailJS / WhatsApp / API
//   • cleanText / cleanParams : texte brut uniquement avant l'envoi à
//     EmailJS — caractères de contrôle, < > { } et caractères de direction
//     retirés, espaces réduits, longueur limitée.
// ────────────────────────────────────────────────────────────────────

export const LIMITS = { name: 80, email: 254, phone: 20, address: 200, flight: 20, petType: 40 }
export const MIN_DELAY_MS = 3000
export const RATE = { max: 3, windowMs: 10 * 60 * 1000, key: 'cdgtv-booking-sends' }
const MAX_AHEAD_MS = 548 * 24 * 3600 * 1000   // 18 mois

const NAME_RE  = /^[\p{L}\p{M}][\p{L}\p{M}'’. -]*$/u
const EMAIL_RE = /^[^\s@<>"'(),;:\\[\]]+@[^\s@<>"'(),;:\\[\]]+\.[^\s@<>"'(),;:\\[\]]{2,}$/
const PHONE_RE = /^\+?[\d\s().-]+$/
const VEHICLES = ['business', 'luxe', 'van', 'eco']
const SEATS    = ['0', '1', '2', '3', '4']
// Passagers 1 à 8, bagages 0 à 10 (au-delà : demande par téléphone / WhatsApp)
export const PASSENGERS = ['1', '2', '3', '4', '5', '6', '7', '8']
export const LUGGAGE    = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
// Numéro de vol ou de train (facultatif) : lettres, chiffres, espace, tiret
const FLIGHT_RE = /^[A-Za-z0-9][A-Za-z0-9 .\/-]*$/
// Oui / Non, espèce de l'animal (lettres, espaces, tirets), âge d'un mineur
export const YES_NO = ['no', 'yes']
const PET_RE = /^[\p{L}\p{M}][\p{L}\p{M}'’ ,-]*$/u
// Mineur sans ses parents : à partir de 12 ans uniquement (autorisation écrite
// des parents) ; en dessous de 12 ans (« under12 ») la demande est refusée
export const MINOR_MIN_AGE = 12
export const MINOR_AGES = ['12', '13', '14', '15', '16', '17']
export const MINOR_UNDER = 'under12'

// Textes récapitulatifs (en français : lus par le chauffeur), paramètres
// EmailJS animal / wheelchair / unaccompanied_minor
export function animalSummary(form) {
  if ((form.pet ?? 'no') !== 'yes') return 'Non'
  if (form.petAssist === 'yes') return 'Oui – chien guide ou d’assistance'
  return `Oui – ${cleanText(form.petType, LIMITS.petType)}, en cage ou panier : ${form.petCarrier === 'yes' ? 'oui' : 'non'}`
}
export const wheelchairSummary = (form) => ((form.wheelchair ?? 'no') === 'yes' ? 'Oui' : 'Non')
export const minorSummary = (form) =>
  ((form.minor ?? 'no') === 'yes' ? `Oui – ${form.minorAge} ans, autorisation parentale à fournir` : 'Non')

// Texte brut, une ligne, longueur limitée
export function cleanText(value, max) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069\uFEFF]/g, ' ')
    .replace(/[<>{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

// Paramètres envoyés à EmailJS : chaque valeur nettoyée selon son champ
const PARAM_MAX = {
  client_name: LIMITS.name, client_email: LIMITS.email, client_phone: LIMITS.phone,
  booking_date: 10, booking_time: 5, pickup: LIMITS.address, dropoff: LIMITS.address,
  vehicle: 60, child_seats: 1, price: 20,
  flight_number: LIMITS.flight, passengers: 1, luggage: 2,
  animal: 80, wheelchair: 3, unaccompanied_minor: 60,
}
export function cleanParams(params) {
  return Object.fromEntries(Object.entries(params).map(([k, v]) => [k, cleanText(v, PARAM_MAX[k] ?? 200)]))
}

// Validation : liste de clés d'erreur (vide si tout est correct)
export function checkBooking(form, now = new Date()) {
  const errs = []
  const name = cleanText(form.name, 200)
  if (name.length < 2 || name.length > LIMITS.name || !NAME_RE.test(name)) errs.push('errName')

  // E-mail facultatif : vérifié seulement s'il est renseigné
  const email = String(form.email ?? '').trim()
  if (email && (email.length > LIMITS.email || !EMAIL_RE.test(email))) errs.push('errEmail')

  const phone = String(form.phone ?? '').trim()
  const digits = phone.replace(/\D/g, '').length
  if (phone.length > LIMITS.phone || !PHONE_RE.test(phone) || digits < 9 || digits > 15) errs.push('errPhone')

  const okFormat = /^\d{4}-\d{2}-\d{2}$/.test(form.date ?? '') && /^\d{2}:\d{2}$/.test(form.time ?? '')
  const when = okFormat ? new Date(`${form.date}T${form.time}`) : null   // heure locale du visiteur
  if (!when || Number.isNaN(when.getTime()) || when <= now) errs.push('errDate')
  else if (when - now > MAX_AHEAD_MS) errs.push('errDateFar')

  for (const a of [form.pickup, form.dropoff]) {
    const t = cleanText(a, 400)
    if (t.length < 3 || t.length > LIMITS.address) { errs.push('errAddr'); break }
  }

  // Numéro de vol / train facultatif : vérifié seulement s'il est renseigné
  const flight = String(form.flightNumber ?? '').trim()
  if (flight && (flight.length > LIMITS.flight || !FLIGHT_RE.test(flight))) errs.push('errFlight')

  // Animal : espèce (2 à 40 caractères) et cage / panier obligatoires si Oui,
  // sauf chien guide ou d'assistance (toujours accepté)
  const pet = form.pet ?? 'no'
  if (!YES_NO.includes(pet)) errs.push('errInvalid')
  else if (pet === 'yes' && form.petAssist !== 'yes') {
    const kind = cleanText(form.petType, 200)
    if (kind.length < 2 || kind.length > LIMITS.petType || !PET_RE.test(kind) || !YES_NO.includes(form.petCarrier)) errs.push('errPet')
  }
  // Mineur sans ses parents : 12 à 17 ans ; moins de 12 ans → refus expliqué
  const minor = form.minor ?? 'no'
  if (!YES_NO.includes(minor)) errs.push('errInvalid')
  else if (minor === 'yes' && String(form.minorAge ?? '') === MINOR_UNDER) errs.push('errMinorYoung')
  else if (minor === 'yes' && !MINOR_AGES.includes(String(form.minorAge ?? ''))) errs.push('errMinor')
  if (!YES_NO.includes(form.wheelchair ?? 'no')) errs.push('errInvalid')

  if (!VEHICLES.includes(form.vehicleId) || !SEATS.includes(form.childSeats)
    || !PASSENGERS.includes(form.passengers ?? '1') || !LUGGAGE.includes(form.luggage ?? '0')) errs.push('errInvalid')
  return errs
}

// Envoi trop rapide après l'affichage du formulaire
export const tooFast = (shownAt, now) => !shownAt || now - shownAt < MIN_DELAY_MS

// Limite d'envois par navigateur
function readSends(now, storage) {
  try {
    const list = JSON.parse(storage.getItem(RATE.key) ?? '[]')
    return Array.isArray(list) ? list.filter(t => typeof t === 'number' && now - t < RATE.windowMs) : []
  } catch { return [] }
}
const store = () => { try { return globalThis.localStorage ?? null } catch { return null } }

export function rateLimited(now, storage = store()) {
  if (!storage) return false
  return readSends(now, storage).length >= RATE.max
}

export function recordSend(now, storage = store()) {
  if (!storage) return
  try { storage.setItem(RATE.key, JSON.stringify([...readSends(now, storage), now])) } catch { /* stockage indisponible */ }
}
