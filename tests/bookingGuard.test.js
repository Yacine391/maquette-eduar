// ── Tests du formulaire de réservation : validation, anti-spam, nettoyage
// Lancer : npm test
// ────────────────────────────────────────────────────────────────────
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkBooking, cleanText, cleanParams, tooFast, rateLimited, recordSend, RATE, LIMITS } from '../src/utils/bookingGuard.js'

const NOW = new Date('2026-11-24T10:00:00')
const OK = {
  name: 'Jean-Pierre D’Arc', email: 'jean@example.com', phone: '+33 6 12 34 56 78',
  date: '2026-11-25', time: '08:30', pickup: 'Paris 75008', dropoff: 'Aéroport CDG Terminal 2',
  vehicleId: 'business', childSeats: '0',
}
const errs = (patch) => checkBooking({ ...OK, ...patch }, NOW)

test('validation : une demande correcte passe (noms accentués, cyrillique)', () => {
  assert.deepEqual(errs({}), [])
  assert.deepEqual(errs({ name: 'Ионела Попеску' }), [])
  assert.deepEqual(errs({ name: 'Ștefan Ionescu' }), [])
})

test('validation : chaque champ est contrôlé', () => {
  assert.deepEqual(errs({ name: 'A' }), ['errName'])
  assert.deepEqual(errs({ name: '<script>alert(1)</script>' }), ['errName'])
  assert.deepEqual(errs({ name: 'x'.repeat(LIMITS.name + 1) }), ['errName'])
  assert.deepEqual(errs({ email: '' }), [])                                  // e-mail facultatif
  assert.deepEqual(errs({ email: 'jean@example' }), ['errEmail'])
  assert.deepEqual(errs({ email: 'jean<x>@example.com' }), ['errEmail'])
  assert.deepEqual(errs({ phone: '12345' }), ['errPhone'])
  assert.deepEqual(errs({ phone: '06 12 34 56 78 <b>' }), ['errPhone'])
  assert.deepEqual(errs({ date: '2026-11-24', time: '09:59' }), ['errDate'])   // passé de quelques minutes
  assert.deepEqual(errs({ date: '2026-11-24', time: '10:30' }), [])            // aujourd'hui, plus tard
  assert.deepEqual(errs({ date: '2026-13-40' }), ['errDate'])
  assert.deepEqual(errs({ date: '2029-01-01' }), ['errDateFar'])
  assert.deepEqual(errs({ pickup: 'ab' }), ['errAddr'])
  assert.deepEqual(errs({ dropoff: 'x'.repeat(201) }), ['errAddr'])
  assert.deepEqual(errs({ childSeats: '9' }), ['errInvalid'])
  assert.deepEqual(errs({ vehicleId: 'jet' }), ['errInvalid'])
})

test('nettoyage : texte brut, sans HTML ni caractères de contrôle, longueur limitée', () => {
  assert.equal(cleanText('<b>Jean</b>\n\tDupont\u202E', 80), 'bJean/b Dupont')
  assert.equal(cleanText('{{client_email}}', 80), 'client_email')
  assert.equal(cleanText('x'.repeat(500), LIMITS.address).length, LIMITS.address)
  const p = cleanParams({ client_name: '<img src=x onerror=alert(1)>', pickup: 'Paris\r\n75008', child_seats: '2' })
  assert.doesNotMatch(Object.values(p).join(''), /[<>{}\r\n]/)
  assert.equal(p.pickup, 'Paris 75008')
})

test('anti-spam : délai minimal de 3 s et 3 envois maximum en 10 min', () => {
  assert.equal(tooFast(1000, 2500), true)
  assert.equal(tooFast(1000, 4100), false)
  assert.equal(tooFast(0, 99999), true)
  const mem = new Map()
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  const t0 = 1_000_000
  for (let i = 0; i < RATE.max; i++) { assert.equal(rateLimited(t0 + i, storage), false); recordSend(t0 + i, storage) }
  assert.equal(rateLimited(t0 + 10, storage), true)
  assert.equal(rateLimited(t0 + RATE.windowMs + 10, storage), false)   // fenêtre écoulée
  assert.equal(rateLimited(t0, null), false)                           // sans stockage : pas de blocage
})

test('formulaire : champ piège, valeurs nettoyées, navigateurs automatisés refusés', () => {
  const form = readFileSync(new URL('../src/components/BookingModule/index.jsx', import.meta.url), 'utf8')
  assert.match(form, /className="hp-field" aria-hidden="true"/)
  assert.match(form, /tabIndex=\{-1\}/)
  assert.match(form, /if \(form\.website\)/)
  assert.match(form, /cleanParams\(\{/)
  assert.match(form, /blockHeadless: true/)
  for (const f of ['name', 'email', 'phone']) assert.match(form, new RegExp(`id="${f}"[^>]*maxLength=\\{LIMITS\\.${f}\\}`))
})

// ── Besoins particuliers : animal, fauteuil roulant, mineur sans ses parents
test('besoins particuliers : facultatifs (Non par défaut), validés si Oui', async () => {
  const { animalSummary, wheelchairSummary, minorSummary } = await import('../src/utils/bookingGuard.js')
  assert.deepEqual(errs({ pet: 'no', wheelchair: 'no', minor: 'no' }), [])
  // Animal : espèce + cage / panier obligatoires, sauf chien guide ou d'assistance
  assert.deepEqual(errs({ pet: 'yes' }), ['errPet'])
  assert.deepEqual(errs({ pet: 'yes', petType: 'chat' }), ['errPet'], 'cage / panier non précisé')
  assert.deepEqual(errs({ pet: 'yes', petType: 'chat', petCarrier: 'yes' }), [])
  assert.deepEqual(errs({ pet: 'yes', petType: '<b>', petCarrier: 'yes' }), ['errPet'])
  assert.deepEqual(errs({ pet: 'yes', petType: 'x'.repeat(LIMITS.petType + 1), petCarrier: 'no' }), ['errPet'])
  assert.deepEqual(errs({ pet: 'yes', petAssist: 'yes' }), [], 'chien guide ou d’assistance')
  assert.deepEqual(errs({ pet: 'peut-être' }), ['errInvalid'])
  // Mineur : 12 à 17 ans ; moins de 12 ans refusé (doit être accompagné)
  assert.deepEqual(errs({ minor: 'yes' }), ['errMinor'])
  assert.deepEqual(errs({ minor: 'yes', minorAge: '18' }), ['errMinor'])
  assert.deepEqual(errs({ minor: 'yes', minorAge: '11' }), ['errMinor'])
  assert.deepEqual(errs({ minor: 'yes', minorAge: 'under12' }), ['errMinorYoung'])
  assert.deepEqual(errs({ minor: 'yes', minorAge: '12' }), [])
  assert.deepEqual(errs({ minor: 'no', minorAge: 'under12' }), [], 'ignoré si Non')
  assert.deepEqual(errs({ minor: 'yes', minorAge: '15' }), [])
  assert.deepEqual(errs({ wheelchair: 'oui' }), ['errInvalid'])
  // Textes récapitulatifs (paramètres EmailJS animal / wheelchair / unaccompanied_minor)
  assert.equal(animalSummary({ pet: 'no' }), 'Non')
  assert.equal(animalSummary({}), 'Non')
  assert.equal(animalSummary({ pet: 'yes', petType: 'chat', petCarrier: 'yes' }), 'Oui – chat, en cage ou panier : oui')
  assert.equal(animalSummary({ pet: 'yes', petAssist: 'yes' }), 'Oui – chien guide ou d’assistance')
  assert.equal(wheelchairSummary({ wheelchair: 'yes' }), 'Oui')
  assert.equal(wheelchairSummary({}), 'Non')
  assert.equal(minorSummary({ minor: 'yes', minorAge: '15' }), 'Oui – 15 ans, autorisation parentale à fournir')
  assert.equal(minorSummary({ minor: 'no' }), 'Non')
  // Paramètres nettoyés et limités comme les autres
  const p = cleanParams({ animal: 'Oui – <chat>', wheelchair: 'Oui', unaccompanied_minor: 'Non' })
  assert.equal(p.animal, 'Oui – chat')
})

test('capacité : le fauteuil roulant pliant occupe le coffre', async () => {
  const { capacityAdvice } = await import('../src/constants/vehicles.js')
  assert.equal(capacityAdvice('business', 1, 0, true), null, 'berline, fauteuil seul')
  assert.equal(capacityAdvice('business', 1, 1, true), 'van', 'berline + valise → Classe V')
  assert.equal(capacityAdvice('eco', 2, 2, true), 'van')
  assert.equal(capacityAdvice('luxe', 2, 1, true), 'van')
  assert.equal(capacityAdvice('van', 3, 5, true), null, 'van : fauteuil = 1 valise')
  assert.equal(capacityAdvice('van', 3, 6, true), 'several')
  assert.equal(capacityAdvice('business', 2, 5, true), 'van', 'berline → Classe V (5 valises + fauteuil)')
  assert.equal(capacityAdvice('business', 2, 6, true), 'several')
  assert.equal(capacityAdvice('business', 2, 3, false), null, 'sans fauteuil : inchangé')
})

test('formulaire : champs et paramètres EmailJS animal / wheelchair / unaccompanied_minor', () => {
  const form = readFileSync(new URL('../src/components/BookingModule/index.jsx', import.meta.url), 'utf8')
  for (const p of ['animal:       animalSummary(form)', 'wheelchair:   wheelchairSummary(form)', 'unaccompanied_minor: minorSummary(form)'])
    assert.ok(form.includes(p), p)
  for (const id of ['id="pet"', 'id="petAssist"', 'id="petType"', 'id="petCarrier"', 'id="wheelchair"', 'id="minor"', 'id="minorAge"'])
    assert.ok(form.includes(id), id)
  // Valeurs par défaut : Non
  assert.match(form, /pet: 'no', petAssist: 'no', petType: '', petCarrier: '',\n\s+wheelchair: 'no',\n\s+minor: 'no', minorAge: ''/)
  // Message WhatsApp de secours
  for (const w of ['• Animal : ', '• Fauteuil roulant pliant : Oui', '• Mineur sans ses parents : ']) assert.ok(form.includes(w), w)
  assert.ok(form.includes('capacityAdvice(form.vehicleId, form.passengers, form.luggage, form.wheelchair === \'yes\')'))
})

test('mineur seul : à partir de 12 ans uniquement, refus expliqué en dessous (4 langues)', async () => {
  const { MINOR_AGES, MINOR_MIN_AGE } = await import('../src/utils/bookingGuard.js')
  assert.equal(MINOR_MIN_AGE, 12)
  assert.deepEqual(MINOR_AGES, ['12', '13', '14', '15', '16', '17'])
  const form = readFileSync(new URL('../src/components/BookingModule/index.jsx', import.meta.url), 'utf8')
  assert.match(form, /<option value=\{MINOR_UNDER\}>\{lbl\('under12'\)\}<\/option>/)
  assert.match(form, /errMinorYoung:\{ fr: 'Un enfant de moins de 12 ans ne peut pas voyager sans ses parents/)
  const { CONDITIONS } = await import('../src/content/conditions.js')
  for (const l of ['fr', 'en', 'ru', 'ro']) assert.match(CONDITIONS[l].minors, /12/, l)
})

test('fauteuil roulant : 1 valise dans la Classe V, dans les textes officiels', async () => {
  const { WHEELCHAIR_LUGGAGE } = await import('../src/constants/vehicles.js')
  assert.equal(WHEELCHAIR_LUGGAGE, 1)
  const { readFileSync } = await import('node:fs')
  const cond = readFileSync(new URL('../src/content/conditions.js', import.meta.url), 'utf8')
  const cgv = readFileSync(new URL('../src/content/legal/pages/cgv.js', import.meta.url), 'utf8')
  assert.ok(cond.includes('dans la Classe V, il prend la place d’une valise'))
  assert.ok(cgv.includes('dans la Mercedes Classe V, il prend la place d’une valise'))
  assert.ok(!/place de 2 valises|space of 2 suitcases/.test(cond + cgv))
})
